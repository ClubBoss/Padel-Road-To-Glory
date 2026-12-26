import './ground.css';
import { BOUNCE, type Ground } from '../livePractice/ground';
import { visualWorldClubStage } from '../visualWorld/visualWorldAssets';
import type { RivalMemory } from './model';

export const GROUNDS: readonly Ground[] = [0, 1, 2, 3];
export const GROUND_NAME: Readonly<Record<Ground, string>> = { 0: 'Municipal Club', 1: 'Clay Circuit', 2: 'Coastal Masters', 3: 'Champions Arena' };
/** What was measured on each court, docs/ground-1.md. It says how the ball behaves and never which plan to take. */
export const GROUND_PLAY: Readonly<Record<Ground, string>> = { 0: 'Low bounce, more errors', 1: 'High bounce, long rallies', 2: 'Lively glass, quick points', 3: 'Even bounce' };

/** The flight drawn from the same numbers the court uses: one bounce on the turf and one off the glass. */
export function BounceMark({ ground }: { ground: Ground }) {
  const { lift, glass } = BOUNCE[ground], up = 17 * lift ** 3, back = 13 * glass ** 4, wall = 34 - up * .75;
  return <svg className="cw-bounce" viewBox="0 0 64 40" width="60" height="38" aria-hidden="true" data-ground={ground}>
    <path className="cw-bounce-court" d="M3 36.5H60.5V5" /><path className="cw-bounce-ball" d={`M5 8Q17 11 23 34Q40 ${(34 - 2 * up).toFixed(1)} 58 ${wall.toFixed(1)}Q${(58 - back).toFixed(1)} ${(wall - 1).toFixed(1)} ${(58 - back * 1.5).toFixed(1)} 34`} />
    <circle cx={(58 - back * 1.5).toFixed(1)} cy="33" r="3.4" /></svg>;
}
/** The four clubs, lit where this pair has been beaten. */
export function ClubsWon({ rival, memory, here }: { rival: string; memory?: RivalMemory; here?: Ground }) {
  const won = GROUNDS.filter(g => memory?.at?.[g]);
  return <span className="cw-ground-won" data-testid="cw-ground-won" role="img" aria-label={won.length ? `${rival} beaten at: ${won.map(g => GROUND_NAME[g]).join(', ')}` : `${rival} not beaten at a club yet`}>
    {GROUNDS.map(g => <i key={g} data-won={won.includes(g) || undefined} data-here={g === here || undefined} style={{ backgroundImage: `url("${visualWorldClubStage(g)}")` }} />)}</span>;
}
/** Where the next set is played, how the ball behaves there and at which clubs the pair has been beaten. */
export function GroundStrip({ ground, rival, memory }: { ground: Ground; rival: string; memory?: RivalMemory }) {
  return <section className="cw-ground" data-testid="cw-ground" data-ground={ground} aria-label={`${GROUND_NAME[ground]}. ${GROUND_PLAY[ground]}`}
    style={{ backgroundImage: `linear-gradient(90deg, rgba(8, 18, 30, .9) 40%, rgba(8, 18, 30, .25)), url("${visualWorldClubStage(ground)}")` }}>
    <BounceMark ground={ground} /><span className="cw-ground-text"><strong>{GROUND_NAME[ground]}</strong><small>{GROUND_PLAY[ground]}</small></span><ClubsWon rival={rival} memory={memory} here={ground} /></section>;
}
