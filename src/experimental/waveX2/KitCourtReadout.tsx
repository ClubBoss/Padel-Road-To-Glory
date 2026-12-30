import { Footprints, Target, Zap } from 'lucide-react';
import type { ArchiveLoadout } from '../bplus/archive';
import { courtDuel, formOf, ordinaryAthlete, type CourtForm } from '../careerWorld/courtNumbers';
import { courtValue } from '../careerWorld/CourtEffect';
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

function versusSummary(row: typeof ROWS[number], mine: number, theirs: number, rival: string) {
  const diff = row.lowerBetter ? (theirs - mine) * 100 : mine - theirs;
  const threshold = row.row === 'spread' ? 0.8 : 0.08;
  const rivalVal = courtValue(row.row, theirs, false, mine);
  const unit = row.unit;
  if (Math.abs(diff) <= threshold) return `Even vs ${rival} (${rivalVal} ${unit})`;
  if (diff > 0) {
    return row.lowerBetter
      ? `Tighter than ${rival} (${rivalVal} ${unit})`
      : `Ahead of ${rival} (${rivalVal} ${unit})`;
  }
  return row.lowerBetter
    ? `Wider than ${rival} (${rivalVal} ${unit})`
    : `Behind ${rival} (${rivalVal} ${unit})`;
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
                    {changed ? <><small>{a}</small> <span aria-hidden="true">→</span> <b>{b}</b></> : <b>{a}</b>}
                    <small> {r.unit}</small>
                  </span>
                </div>
                <div className="cn-cr-bar" aria-hidden="true">
                  <span className="cn-cr-fill" style={{ width: `${Math.min(pBefore, pAfter)}%` }} />
                  {changed && (
                    <span
                      className={`cn-cr-delta ${better ? 'is-up' : 'is-down'}`}
                      style={{ left: `${Math.min(pBefore, pAfter)}%`, width: `${Math.max(3, Math.abs(pAfter - pBefore))}%` }}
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
        <strong>{nextRival ? `You vs ${nextRival}` : 'You on court'}</strong>
        {nextRival && <small>{isTitle ? 'Title pair' : 'Next club pair'}</small>}
      </div>
      <div className="cn-cr-rows">
        {ROWS.map(r => {
          const mine = me[r.row];
          const base = bare[r.row];
          const val = courtValue(r.row, mine, false, base);
          const baseVal = courtValue(r.row, base, false, mine);
          const gearAdded = val !== baseVal;
          const pMine = pct(r, mine, base, them?.[r.row] ?? mine);
          const pBase = pct(r, base, mine, them?.[r.row] ?? mine);
          const pRival = them ? pct(r, them[r.row], mine, base) : undefined;
          const vsText = them && nextRival ? versusSummary(r, mine, them[r.row], nextRival) : r.plain;
          const betterThanRival = them
            ? (r.lowerBetter ? them[r.row] - mine > 0.008 : mine - them[r.row] > 0.08)
            : undefined;
          const behindRival = them
            ? (r.lowerBetter ? mine - them[r.row] > 0.008 : them[r.row] - mine > 0.08)
            : undefined;
          return (
            <div key={r.row} className="cn-cr-row cn-kit-glance-bar" data-axis={r.axis} data-vs={betterThanRival ? 'ahead' : behindRival ? 'behind' : 'even'}>
              <div className="cn-cr-top">
                <span className="cn-cr-label"><RowIcon axis={r.axis} />{r.label}</span>
                <span className="cn-cr-val x2-num"><b>{val}</b><small> {r.unit}</small></span>
              </div>
              <div className="cn-cr-bar" aria-hidden="true">
                <span className="cn-cr-fill" style={{ width: `${Math.min(pBase, pMine)}%` }} />
                {gearAdded && (
                  <span className="cn-cr-delta is-up" style={{ left: `${Math.min(pBase, pMine)}%`, width: `${Math.max(3, Math.abs(pMine - pBase))}%` }} />
                )}
                {pRival !== undefined && <i className="cn-cr-rival-mark" style={{ left: `${pRival}%` }} />}
              </div>
              <p className="cn-cr-note">
                <span>{vsText}</span>
                {gearAdded && <em className="cn-cr-gear-chip">from gear</em>}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
