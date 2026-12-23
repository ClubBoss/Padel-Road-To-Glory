import { FRONTIERS } from '../w181/idleBattlerEngine';
import { deltaRival, effectiveAxes, type DeltaState } from '../w19/deltaEngine';
import type { NextMatch } from '../waveX2/waveX2Model';
import type { RecentHomeSet } from '../waveX2/livingHomeModel';

type T = (en: string, ru: string) => string;
const AXES = [['power', 'Power', 'Сила'], ['agility', 'Agility', 'Ловкость'], ['control', 'Control', 'Контроль']] as const;
type Axis = typeof AXES[number][0];

/** A Classic career comparison, not the frozen Live court profile. A practical
 * hint is shown only against a legally available named opponent and only for a
 * title attempt or immediate rematch loss. Training is optional and not a win prediction. */
export function matchupEdge(state: DeltaState, next: NextMatch, last?: RecentHomeSet) {
  if (state.cleared >= FRONTIERS.length || state.draft || state.tour?.active || next.arenaEvent ||
      state.training || state.development?.coach || state.development?.home ||
      (!next.champion && (last?.won !== false || last.rival !== next.rivalName))) return;
  const rival = deltaRival(state, next.champion, 'club', undefined, false, next.ordinaryName);
  if (rival.name !== next.rivalName) return;
  const you = effectiveAxes(state);
  const lead = AXES.map(([axis,en,ru])=>({axis,en,ru,gap:rival.axes[axis]-you[axis]}))
    .filter(g=>g.gap >= 0.5 && state.athlete.axes[g.axis] < 30)
    .sort((a,b)=>b.gap-a.gap)[0];
  return lead ? {lead, rival:rival.name} : undefined;
}

export function MatchupEdge({ state,next,last,t,onReview }: { state:DeltaState;next:NextMatch;last?:RecentHomeSet;t:T;onReview:(axis:Axis,keyboard:boolean)=>void }) {
  const m=matchupEdge(state,next,last);
  if (!m) return null;
  const {lead,rival}=m;
  return <div data-testid="matchup-edge" style={{display:'grid',gap:4}}>
    <p className="x2-small" style={{margin:0}}>{t(`Classic career comparison: ${rival} lead in ${lead.en} by ${lead.gap.toFixed(1)}. Live positioning and technique also matter.`,
      `Сравнение карьеры Classic: ${rival} сильнее в атрибуте «${lead.ru}» на ${lead.gap.toFixed(1)}. В Live важны также позиция и техника.`)}</p>
    <button type="button" className="x2-btn is-small is-quiet" style={{minHeight:44}} data-testid="matchup-edge-training" onClick={e=>onReview(lead.axis,e.detail===0)}>
      {t(`Review ${lead.en} training`,`Тренировка: ${lead.ru}`)}
    </button>
  </div>;
}
