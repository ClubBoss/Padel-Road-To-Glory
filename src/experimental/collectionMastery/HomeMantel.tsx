import { mantelSeenKey } from '../careerWorld/arenaWinTourTest';
import { Medal } from 'lucide-react';
import { useEffect, useState, type CSSProperties } from 'react';
import { DELTA_ARENA_EVENTS, type DeltaState } from '../w19/deltaEngine';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { venueName } from '../waveX2/waveX2Model';
import { visualWorldClubTrophy } from '../visualWorld/visualWorldAssets';
import { DUET_CUP_MEDALS } from '../duetVisualExcellence/careerArt';
import { careerPhase, PHASE_COPY } from '../waveX2/careerLegacy';
import { mobileRoomThumbnail } from '../waveX2/mobileRoomThumbnail';
import { homeEvolution, homePlateFinish } from '../waveX2/HomeEvolution';
import { CUP_TIERS, useCollectionMastery, type CupTier } from './context';
import type { RpgState } from '../../lib/legacies/progression';

type T = (en: string, ru: string) => string;
const CUP_NAME: Record<CupTier, [string, string]> = { open: ['Open', 'Открытый'], regional: ['Regional', 'Региональный'], national: ['National', 'Национальный'], world: ['World', 'Мировой'] };
const CUP_TINT: Record<CupTier, string> = { open: '#c9a46a', regional: '#9fc2d4', national: '#e0c060', world: '#f4dc8a' };

/** What the mantel shows, from persisted records only. */
export function homeMantel(state: DeltaState, cups: Record<CupTier, number> | undefined, inc?: { tier: number; tiers: number }) {
  const titles = FRONTIERS.map((frontier, i) => ({ id: frontier.id, index: i, won: i < state.cleared, next: i === state.cleared }));
  const medals = DELTA_ARENA_EVENTS.map(event => ({ event, won: Boolean(state.arenaMedals?.includes(event)) }));
  const cupTitles = CUP_TIERS.filter(tier => (cups?.[tier] ?? 0) > 0).map(tier => ({ tier, count: cups![tier] }));
  const nextHome = inc && inc.tier + 1 < inc.tiers ? inc.tier + 1 : undefined;
  return { titles, medals, cupTitles, nextHome, earned: titles.filter(x => x.won).length + medals.filter(x => x.won).length + cupTitles.length };
}

type Seen = Readonly<{ titles: number; medals: string[]; home: number }>;
/** What arrived since the mantel was last seen: a title, an Arena medal or a home. The first visit only records. */
export function mantelArrivals(seen: Seen | undefined, now: Seen) {
  if (!seen) return { titles: [] as number[], medals: [] as string[], home: false };
  return {
    titles: Array.from({ length: Math.max(0, now.titles - seen.titles) }, (_, i) => seen.titles + i),
    medals: now.medals.filter(m => !seen.medals.includes(m)),
    home: now.home > seen.home,
  };
}
function readSeen(key: string): Seen | undefined {
  try { const v = JSON.parse(localStorage.getItem(key) ?? 'null'); return v && Number.isInteger(v.titles) && Array.isArray(v.medals) && Number.isInteger(v.home) ? v : undefined; } catch { return undefined; }
}

/**
 * Premium Home mantel: the career's real silverware standing in the room, under the room art, with the next
 * earned home framed beside it. Display and navigation only: the cabinet and the move stay where they are.
 */
export function HomeMantel({ state, rpg, inc, t, ru, readOnly = false }: { state: DeltaState; rpg?: RpgState; inc?: { tier: number; tiers: number }; t: T; ru: boolean; readOnly?: boolean }) {
  const cm = useCollectionMastery();
  const now: Seen = { titles: Math.min(state.cleared, FRONTIERS.length), medals: [...(state.arenaMedals ?? [])], home: inc?.tier ?? 0 };
  const key = `${now.titles}|${now.medals.join(',')}|${now.home}`;
  const seenKey = cm?.variant === 2 && cm.identity ? mantelSeenKey(cm.identity) : undefined;
  const [arrivals, setArrivals] = useState<ReturnType<typeof mantelArrivals>>();
  useEffect(() => {
    if (!seenKey) { setArrivals(undefined); return; }
    const a = mantelArrivals(readSeen(seenKey), now);
    setArrivals(a);
    // Recorded once the mantel has been on screen for a moment, so a quick remount still shows the arrival.
    const timer = window.setTimeout(() => { try { localStorage.setItem(seenKey, JSON.stringify(now)); } catch { /* display only */ } }, 4000);
    return () => window.clearTimeout(timer);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seenKey, key]);
  if (cm?.variant !== 2) return null;
  const m = homeMantel(state, cm.record.cups, inc);
  const newTitle = arrivals?.titles.at(-1);
  const arrivalLine = newTitle !== undefined && FRONTIERS[newTitle] ? t(`New trophy · ${venueName(FRONTIERS[newTitle]!.name, false)}`, `Новый трофей · ${venueName(FRONTIERS[newTitle]!.name, true)}`)
    : arrivals?.medals.length ? t('New Arena medal', 'Новая медаль Арены')
    : arrivals?.home && inc ? t(`Moved in · ${homeEvolution(inc.tier, inc.tiers, false)?.name ?? ''}`, `Новоселье · ${homeEvolution(inc.tier, inc.tiers, true)?.name ?? ''}`) : undefined;
  const phase = PHASE_COPY[careerPhase(state, rpg)];
  const l = (pair: readonly [string, string]) => ru ? pair[1] : pair[0];
  const next = m.nextHome !== undefined ? homeEvolution(m.nextHome, inc!.tiers, ru) : undefined;
  const openCabinet = (keyboard: boolean) => {
    const cabinet = document.querySelector<HTMLButtonElement>('[data-testid="mw2-trophy-cabinet-open"]');
    if (cabinet) { cabinet.click(); return; }
    const shelf = document.querySelector<HTMLElement>('[data-testid="trophy-shelf"]');
    shelf?.scrollIntoView({ block: 'start', behavior: keyboard || window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };
  const openMove = () => {
    const row = document.querySelector<HTMLElement>('[data-testid="inc2-move-row"]');
    if (!row) return;
    for (let parent = row.parentElement; parent; parent = parent.parentElement) {
      if (parent instanceof HTMLDetailsElement) parent.open = true;
    }
    row.scrollIntoView({ block: 'center', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    const target = row.querySelector<HTMLElement>('button:not(:disabled)') ?? row;
    if (target === row) row.tabIndex = -1;
    target.focus({ preventScroll: true });
  };
  const trophy = (won: boolean, ghost: boolean): CSSProperties => ({
    width: 40, height: 40, imageRendering: 'pixelated', filter: won ? 'drop-shadow(0 2px 3px rgba(0,0,0,.6))' : 'grayscale(1) brightness(.32)',
    opacity: won ? 1 : ghost ? .85 : .45, transform: won ? undefined : 'scale(.9)',
  });
  return <div className="cm-mantel" data-testid="cm-home-mantel" data-earned={m.earned} data-arrival={arrivalLine ? 'yes' : undefined}
    style={{ display: 'grid', gridTemplateColumns: next ? 'minmax(0,1fr) 84px' : 'minmax(0,1fr)', gap: 8, margin: '0 0 10px', alignItems: 'stretch' }}>
    <style>{`@keyframes cm-mantel-new{0%{transform:translateY(-14px) scale(1.25);filter:drop-shadow(0 0 0 #ffd77a)}60%{transform:translateY(0) scale(1.08);filter:drop-shadow(0 0 10px #ffd77a)}100%{transform:none;filter:drop-shadow(0 0 6px rgba(255,215,122,.8))}}
      .cm-mantel-new{animation:cm-mantel-new 1.4s ease-out both}
      @media (prefers-reduced-motion: reduce){.cm-mantel-new{animation:none;filter:drop-shadow(0 0 6px rgba(255,215,122,.8))!important}}`}</style>
    <button type="button" className="cm-mantel-shelf" data-testid="cm-mantel-shelf" onClick={e => openCabinet(e.detail === 0)}
      aria-label={t(`${l(phase.name)} · ${m.earned} trophies and medals on the shelf`, `${l(phase.name)} · трофеев и медалей на полке: ${m.earned}`)}
      style={{ position: 'relative', display: 'grid', gap: 2, padding: '6px 8px 0', minWidth: 0, textAlign: 'left', cursor: 'pointer', color: 'inherit', font: 'inherit',
        borderRadius: 12, border: '1px solid rgba(214,177,120,.35)', background: 'linear-gradient(180deg, rgba(60,40,26,.92), rgba(34,23,16,.96))' }}>
      <span style={{ display: 'flex', justifyContent: 'space-between', gap: 4, flexWrap: 'wrap', fontSize: 11, letterSpacing: '.06em', textTransform: 'uppercase', color: '#e9cf9c' }}>
        {arrivalLine ? <strong data-testid="cm-mantel-arrival" style={{ color: '#ffe2a0', overflowWrap: 'anywhere' }}>{arrivalLine}</strong> : <>
          <strong data-testid="cm-mantel-phase" style={{ overflowWrap: 'anywhere' }}>{l(phase.name)}</strong>
          <span style={{ opacity: .75, overflowWrap: 'anywhere' }}>{m.earned === 0 ? t('First trophy goes here', 'Здесь встанет первый трофей') : t(`${m.earned} earned`, `Заработано: ${m.earned}`)}</span>
        </>}
      </span>
      <span style={{ display: 'flex', alignItems: 'flex-end', gap: 2, minHeight: 44, flexWrap: 'wrap' }}>
        {m.titles.map(x => {
          const src = visualWorldClubTrophy(x.index);
          return src ? <span key={x.id} data-testid={`cm-mantel-title-${x.index}`} data-won={x.won || undefined} data-next={x.next || undefined} title={venueName(FRONTIERS[x.index]!.name, ru)}
            style={{ display: 'grid', placeItems: 'center', borderRadius: 8, outline: x.next ? '1px dashed rgba(233,207,156,.55)' : undefined, outlineOffset: -2 }}>
            <img src={src} alt="" width={40} height={40} draggable={false} className={arrivals?.titles.includes(x.index) ? 'cm-mantel-new' : undefined} style={trophy(x.won, x.next)} />
          </span> : null;
        })}
        <span aria-hidden="true" style={{ width: 1, alignSelf: 'stretch', margin: '6px 3px', background: 'rgba(233,207,156,.25)' }} />
        {m.medals.filter(x => x.won).map(x => <img key={x.event} src={DUET_CUP_MEDALS[x.event]} alt="" title={x.event} width={28} height={28} draggable={false} data-testid={`cm-mantel-medal-${x.event}`}
          data-won={x.won || undefined} className={arrivals?.medals.includes(x.event) ? 'cm-mantel-new' : undefined} style={{ ...trophy(x.won, false), width: 28, height: 28, marginBottom: 4 }} />)}
        {m.cupTitles.map(x => <span key={x.tier} data-testid={`cm-mantel-cup-${x.tier}`} title={l(CUP_NAME[x.tier])}
          style={{ display: 'grid', justifyItems: 'center', marginLeft: 2, marginBottom: 4, color: CUP_TINT[x.tier], fontSize: 10, fontWeight: 700, lineHeight: 1 }}>
          <Medal size={20} aria-hidden="true" />{x.count > 1 ? `×${x.count}` : ''}
        </span>)}
      </span>
      {/* The shelf board itself. */}
      <span aria-hidden="true" style={{ display: 'block', height: 7, margin: '0 -8px', borderRadius: '0 0 11px 11px',
        background: 'linear-gradient(180deg, #8a5f3a, #5b3b22 60%, #3a2414)', boxShadow: 'inset 0 1px 0 rgba(255,226,170,.35)' }} />
    </button>
    {next && <button type="button" className="cm-mantel-home" data-testid="cm-mantel-next-home" data-next-home={next.appearance} disabled={readOnly} onClick={openMove}
      aria-label={t(`Next home: ${next.name}`, `Следующий дом: ${next.name}`)}
      style={{ position: 'relative', minHeight: 90, overflow: 'hidden', padding: 0, borderRadius: 12, cursor: 'pointer', color: '#fff', font: 'inherit', textAlign: 'left',
        border: '3px solid #a07a4c', boxShadow: 'inset 0 0 0 1px rgba(255,230,180,.4)', background: '#1b1512' }}>
      <img src={mobileRoomThumbnail(next.plate.src)} width={256} height={256} loading="lazy" decoding="async" fetchPriority="low" alt="" draggable={false} style={{ position: 'absolute', inset: '-18% -30% -6%', width: '160%', height: '124%', objectFit: 'cover', filter: homePlateFinish(next.tier) }} />
      <span style={{ position: 'absolute', inset: 'auto 0 0 0', padding: '14px 6px 4px', display: 'grid', lineHeight: 1.1, background: 'linear-gradient(transparent, rgba(0,0,0,.82))' }}>
        <small style={{ fontSize: 9, textTransform: 'uppercase', letterSpacing: '.06em', opacity: .8 }}>{t('Next home', 'Следующий дом')}</small>
        <strong style={{ fontSize: 11 }}>{next.name}</strong>
      </span>
    </button>}
  </div>;
}
