import { Users } from 'lucide-react';
import { PARTNERS_CATALOG } from '../../content/catalogs/gameCatalog';
import type { DeltaState } from '../w19/deltaEngine';
import { X3PairArt } from '../waveX3/X3PairArt';
import { resolvePartnerPortrait } from '../waveX/waveXAssets';
import { useCollectionMastery } from './context';
import { rivalShown } from '../careerWorld/rivalIdentity';

type T = (en: string, ru: string) => string;
export type RivalryTone = 'bogey' | 'owned' | 'even' | 'first-win' | 'rivals';

/** One real relationship line per recorded opponent pair, strongest history first. */
export function rivalries(state: Pick<DeltaState, 'world'>, limit = 4) {
  return Object.entries(state.world?.rivals ?? {})
    .filter(([, r]) => r.played > 0)
    .map(([name, r]) => {
      const lost = r.played - r.won, diff = r.won - lost;
      const tone: RivalryTone = r.won === 0 && r.played >= 2 ? 'first-win' : diff <= -3 ? 'bogey' : diff >= 3 ? 'owned' : r.played >= 4 && Math.abs(diff) <= 1 ? 'even' : 'rivals';
      return { name: rivalShown(name), won: r.won, lost, played: r.played, tone };
    })
    .sort((a, b) => b.played - a.played || a.name.localeCompare(b.name))
    .slice(0, limit);
}

const TONE: Record<RivalryTone, [string, string, string]> = {
  bogey: ['Your bogey pair', 'Неудобная пара', '#e58b6b'],
  owned: ['You own this rivalry', 'Соперничество за вами', '#7fd3a1'],
  even: ['Dead even', 'На равных', '#e9cf9c'],
  'first-win': ['First win still ahead', 'Первая победа впереди', '#9fb7d4'],
  rivals: ['Rivals', 'Соперники', '#c8c2b6'],
};

/** Premium Career: the people of this career, from recorded sets only. Display only. */
export function RivalryWall({ state, t, ru }: { state: DeltaState; t: T; ru: boolean }) {
  const cm = useCollectionMastery();
  if (cm?.variant !== 2) return null;
  const list = rivalries(state);
  const partner = PARTNERS_CATALOG[state.athlete.selectedPartnerId];
  const shared = partner ? state.athlete.story.pairHistory?.[partner.id] : undefined;
  if (!list.length && !shared?.played) return null;
  return <section className="x2-card" data-testid="cm-rivalry-wall" style={{ display: 'grid', gap: 8 }}>
    <span className="x2-eyebrow"><Users size={14} aria-hidden="true" /> {t('Your people', 'Ваши люди')}</span>
    {partner && shared?.played ? <div data-testid="cm-partner-bond" style={{ display: 'grid', gridTemplateColumns: '44px 1fr', gap: 10, alignItems: 'center' }}>
      <img src={resolvePartnerPortrait(partner.id)} alt="" width={44} height={44} style={{ borderRadius: 12, objectFit: 'cover', border: '2px solid rgba(127,211,161,.6)' }} />
      <span style={{ display: 'grid', lineHeight: 1.25 }}>
        <strong>{partner.name.split(' ')[0]} · {t('your partner', 'ваш партнёр')}</strong>
        <small className="x2-muted" style={{ textTransform: 'none' }}>{t(`${shared.played} sets together · ${shared.wins} won side by side`, `Сетов вместе: ${shared.played} · побед плечом к плечу: ${shared.wins}`)}</small>
      </span>
    </div> : null}
    {list.map(r => {
      const [en, rus, color] = TONE[r.tone];
      return <div key={r.name} data-testid="cm-rivalry" data-tone={r.tone} style={{ display: 'grid', gridTemplateColumns: '44px 1fr auto', gap: 10, alignItems: 'center' }}>
        <span style={{ width: 44, height: 44, overflow: 'hidden', borderRadius: 12, display: 'grid', placeItems: 'center' }}><X3PairArt name={r.name} variant="chip" /></span>
        <span style={{ display: 'grid', gap: 3, minWidth: 0 }}>
          <strong style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{r.name}</strong>
          <span aria-hidden="true" style={{ display: 'flex', height: 5, borderRadius: 3, overflow: 'hidden', background: 'rgba(229,139,107,.55)' }}>
            <span style={{ width: `${(r.won / r.played) * 100}%`, background: '#7fd3a1' }} />
          </span>
          <small style={{ color, textTransform: 'none' }}>{ru ? rus : en}</small>
        </span>
        <strong className="x2-num" aria-label={t(`You ${r.won}, they ${r.lost}`, `Вы ${r.won}, они ${r.lost}`)} style={{ fontSize: 18 }}>{r.won}–{r.lost}</strong>
      </div>;
    })}
  </section>;
}
