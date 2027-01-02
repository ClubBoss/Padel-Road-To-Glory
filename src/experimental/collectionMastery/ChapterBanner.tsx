import { arenaCopy } from '../careerWorld/alphaArenaLabels';
import { Crown, Trophy } from 'lucide-react';
import { alphaTest } from '../careerWorld/alphaTest';
import type { DeltaState } from '../w19/deltaEngine';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { unifiedAlphaVisualWorldEnabled, visualWorldClubStage } from '../visualWorld/visualWorldAssets';
import { venueName } from '../waveX2/waveX2Model';
import { useCollectionMastery } from './context';
import { resolveX3PairArt } from '../waveX3/waveX3Assets';
import { completePortraitsEnabled } from '../waveX2/completePortraits';

type T = (en: string, ru: string) => string;

/** The first career chapter read from the record: one chapter per club, the Crown after the fourth title. */
export function careerChapter(state: Pick<DeltaState, 'cleared'>) {
  const crowned = state.cleared >= FRONTIERS.length;
  const index = Math.min(state.cleared, FRONTIERS.length - 1);
  return { crowned, index, number: crowned ? FRONTIERS.length : state.cleared + 1, of: FRONTIERS.length, frontier: FRONTIERS[index]! };
}

/**
 * Premium Home chapter banner: the club the athlete is fighting for now, painted with that club's own stage, and
 * the pair that holds it. Display only; the match ticket below keeps every action.
 */
export function ChapterBanner({ state, t, ru }: { state: DeltaState; t: T; ru: boolean }) {
  const cm = useCollectionMastery();
  if (cm?.variant !== 2) return null;
  const c = careerChapter(state);
  const venue = venueName(c.frontier.name, ru);
  const flags = new URLSearchParams(window.location.search);
  const art = resolveX3PairArt(c.frontier.champion.name, completePortraitsEnabled(), flags.get('grand') === '1', flags.get('floors') === '1', unifiedAlphaVisualWorldEnabled());
  return <div data-testid="cm-chapter-banner" data-chapter={c.number} data-crowned={c.crowned || undefined}
    role="img" aria-label={c.crowned ? t(arenaCopy(`Crown won: all ${c.of} club titles`), `Корона: все ${c.of} клубных титула`) : t(`Chapter ${c.number} of ${c.of}: ${venue}`, `Глава ${c.number} из ${c.of}: ${venue}`)}
    style={{ position: 'relative', overflow: 'hidden', borderRadius: 14, minHeight: 78, marginBottom: 10, display: 'grid', alignContent: 'end', padding: '10px 12px',
      backgroundImage: `linear-gradient(180deg, rgba(8,14,24,.05) 20%, rgba(8,14,24,.88)), url(${visualWorldClubStage(c.index)})`,
      backgroundSize: 'cover', backgroundPosition: 'center 30%', imageRendering: 'pixelated', border: '1px solid rgba(233,207,156,.28)', color: '#fff' }}>
    <span style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 8 }}>
      <span style={{ display: 'grid', lineHeight: 1.15, minWidth: 0 }}>
        <small style={{ fontSize: 10, letterSpacing: '.08em', textTransform: 'uppercase', color: '#e9cf9c' }}>
          {c.crowned ? <>{alphaTest()?<Trophy size={11} aria-hidden="true"/>:<Crown size={11} aria-hidden="true"/>} {t(arenaCopy('The Crown is yours'), 'Корона ваша')}</> : t(`Chapter ${c.number} of ${c.of} · ${venue}`, `Глава ${c.number} из ${c.of} · ${venue}`)}
        </small>
        <strong style={{ fontSize: 17, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', textShadow: '0 1px 2px #000' }}>
          {c.crowned ? t('Champion of all four clubs', 'Чемпион всех четырёх клубов') : t(`${c.frontier.champion.name} hold this club`, `Клуб держат ${c.frontier.champion.name}`)}
        </strong>
      </span>
      {!c.crowned && art.kind === 'busts' && <span aria-hidden="true" data-testid="cm-chapter-champions" style={{ position: 'relative', width: 58, height: 48, flex: 'none' }}>
        <img src={art.thumbB} alt="" width={40} height={40} style={{ position: 'absolute', right: 0, bottom: 0, borderRadius: 10, objectFit: 'cover', border: '2px solid rgba(233,207,156,.6)', background: '#1b1512' }} />
        <img src={art.thumbA} alt="" width={40} height={40} style={{ position: 'absolute', left: 0, top: 0, borderRadius: 10, objectFit: 'cover', border: '2px solid rgba(233,207,156,.6)', background: '#1b1512' }} />
      </span>}
    </span>
  </div>;
}
