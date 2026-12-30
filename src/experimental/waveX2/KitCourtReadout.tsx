import { Footprints, Target, Zap } from 'lucide-react';
import type { ArchiveLoadout } from '../bplus/archive';
import { courtDuel, formOf, ordinaryAthlete, type CourtForm } from '../careerWorld/courtNumbers';
import './kitClarity.css';
import { courtValue, duelBarValues } from '../careerWorld/CourtEffect';
import { canPlayChampion, deltaRival, type DeltaState } from '../w19/deltaEngine';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import type { RpgState } from '../../lib/legacies/progression';

type RowKey = 'shot' | 'run' | 'spread';
const ROWS: readonly {
  readonly row: RowKey;
  readonly axis: 'power' | 'agility' | 'control';
  readonly label: string;
  readonly unit: string;
  readonly min: number;
  readonly max: number;
  readonly lowerBetter?: boolean;
  readonly plain: string;
}[] = [
  { row: 'shot', axis: 'power', label: 'Drive', unit: 'm/s', min: 23, max: 35, plain: 'Ball speed on hard drives' },
  { row: 'run', axis: 'agility', label: 'Movement', unit: 'm/s', min: 4.8, max: 7.4, plain: 'Court speed and reach' },
  { row: 'spread', axis: 'control', label: 'Accuracy', unit: 'cm', min: 55, max: 18, lowerBetter: true, plain: 'Tighter placement on angled shots' },
];

/** Share of the bar. The scale grows with the strongest value shown, so late careers still see who is ahead. */
function pct(row: typeof ROWS[number], val: number, ...others: number[]) {
  const quality = (v: number) => row.lowerBetter ? row.min - v * 100 : v - row.min;
  const top = Math.max(Math.abs(row.max - row.min), ...[val, ...others].map(quality));
  return Math.max(6, Math.min(100, Math.round(quality(val) / top * 100)));
}

function RowIcon({ axis }: { axis: 'power' | 'agility' | 'control' }) {
  if (axis === 'power') return <Zap size={14} aria-hidden="true" />;
  if (axis === 'agility') return <Footprints size={14} aria-hidden="true" />;
  return <Target size={14} aria-hidden="true" />;
}

/**
 * Clean Court Noir court-effect readout for S28 Compare and S36 Court stats.
 * Uses only the authoritative read-only courtNumbers functions and canonical
 * Drive / Movement / Accuracy vocabulary & icons.
 */
export function KitCourtReadout({
  state,
  rpg,
  kit,
  mode,
  rival,
}: {
  state: DeltaState;
  rpg?: RpgState;
  kit?: ArchiveLoadout;
  mode: 'compare' | 'versus';
  /** The pair Matchday shows next. Without the club road (after the Crown) nobody is compared. */ rival?: string;
}) {
  const current = ordinaryAthlete(state, rpg);
  const now = formOf(current);

  if (mode === 'compare') {
    const proposed = formOf(ordinaryAthlete(state, rpg, kit ?? current.gear ? kit : undefined));
    return (
      <section className="cn-court-readout is-compare" data-testid="cw-kit-effect" aria-label="On court if equipped">
        <div className="cn-cr-rows">
          {ROWS.map(r => {
            const before = now[r.row];
            const after = proposed[r.row];
            const a = courtValue(r.row, before, false, after);
            const b = courtValue(r.row, after, false, before);
            const changed = a !== b;
            const better = r.lowerBetter ? after < before - 1e-9 : after > before + 1e-9;
            const pBefore = pct(r, before, after);
            const pAfter = pct(r, after, before);
            return (
              <div key={r.row} className="cn-cr-row" data-axis={r.axis} data-dir={!changed ? 'same' : better ? 'up' : 'down'}>
                <div className="cn-cr-top">
                  <span className="cn-cr-label"><RowIcon axis={r.axis} />{r.label}</span>
                  <span className="cn-cr-val x2-num">
                    {changed ? <><small>{a}</small> <span aria-hidden="true">→</span> <b>{b}{better ? <span className="cn-cr-arrow" aria-label="better"> ▲</span> : <span className="cn-cr-arrow" aria-label="worse"> ▼</span>}</b></> : <b>{a}</b>}
                    <small> {r.unit}</small>
                  </span>
                </div>
                <div className="cn-cr-bar" aria-hidden="true">
                  <span className="cn-cr-fill" style={{ width: `${Math.min(pBefore, pAfter)}%` }} />
                  {changed && (
                    <span
                      className={`cn-cr-delta ${better ? 'is-up' : 'is-down'}`}
                      style={{ left: `${Math.min(pBefore, pAfter)}%`, width: `${Math.abs(pAfter - pBefore)}%` }}
                    />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    );
  }

  // mode === 'versus' (S36 Court stats): show Drive, Movement, Accuracy vs the next rival pair.
  const bare = formOf({ ...current, gear: undefined });
  const onRoad = state.cleared < FRONTIERS.length;
  const champion = onRoad ? FRONTIERS[state.cleared]!.champion.name : undefined;
  const nextRival = onRoad ? rival ?? deltaRival(state, canPlayChampion(state), 'club').name : undefined;
  const isTitle = nextRival !== undefined && nextRival === champion;
  const duel = nextRival ? courtDuel(state, rpg, { rival: nextRival, plan: 'balanced', title: isTitle }) : undefined;
  const them: CourtForm | undefined = duel?.them;
  const me: CourtForm = duel?.me ?? now;

  return (
    <section className="cn-court-readout is-versus" data-testid="cw-kit-effect" aria-label="Court stats">
      <div className="cn-cr-head" data-testid="cn-kit-glance">
        <strong>{nextRival ? (isTitle ? 'Title pair' : 'Next club pair') : 'You on court'}</strong>
        {nextRival && <small>{nextRival}</small>}
      </div>
      {them ? <table className="cn-kit-duel" aria-label="Court reference comparison">
        <thead><tr><th scope="col">You</th><th scope="col">On court</th><th scope="col">Rivals</th></tr></thead>
        <tbody>{ROWS.map(r => {
          const [a,b] = duelBarValues(r.row,me,them);
          const diff = r.lowerBetter ? (them[r.row]-me[r.row])*100 : me[r.row]-them[r.row];
          const threshold = r.row==='spread' ? 0.8 : 0.08;
          const edge = Math.abs(diff)<=threshold?'even':diff>0?'ahead':'behind';
          const mine = courtValue(r.row,me[r.row],false,them[r.row]);
          const rivalValue = courtValue(r.row,them[r.row],false,me[r.row]);
          return <tr key={r.row} data-axis={r.axis} data-vs={edge}>
            <td data-side="you"><strong>{mine}</strong><i aria-hidden="true"><em style={{width:`${a*100}%`}}/></i></td>
            <th scope="row"><span><RowIcon axis={r.axis}/>{r.label}</span><small>{r.unit} · {edge==='ahead'?'Ahead':edge==='behind'?'Behind':'Even'}</small></th>
            <td data-side="them"><strong>{rivalValue}</strong><i aria-hidden="true"><em style={{width:`${b*100}%`}}/></i></td>
          </tr>;
        })}</tbody>
      </table> : <div className="cn-cr-rows">
        {ROWS.map(r=><div key={r.row} className="cn-cr-row" data-axis={r.axis}>
          <div className="cn-cr-top"><span className="cn-cr-label"><RowIcon axis={r.axis}/>{r.label}</span><span className="cn-cr-val x2-num"><b>{courtValue(r.row,me[r.row],false)}</b><small> {r.unit}</small></span></div>
          <div className="cn-cr-bar" aria-hidden="true"><span className="cn-cr-fill" style={{width:`${pct(r,me[r.row],bare[r.row])}%`}}/></div>
        </div>)}
      </div>}
      <details className="cn-library-more cn-kit-reference">
        <summary>Gear contribution &amp; stat guide</summary>
        <dl>{ROWS.map(r=><div key={r.row}><dt>{r.label} · {r.plain}</dt><dd>Without gear {courtValue(r.row,bare[r.row],false,now[r.row])} → worn {courtValue(r.row,now[r.row],false,bare[r.row])} {r.unit}</dd></div>)}</dl>
        <p>Longer bars mean stronger reference values. Smaller accuracy spread is better. These are not match odds.</p>
      </details>
    </section>
  );
}
