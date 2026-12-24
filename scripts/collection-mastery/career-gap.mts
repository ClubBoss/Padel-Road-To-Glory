/** Read-only pacing evidence: what a career actually earns, set by set, on the existing deterministic harness.
 * Run: npx tsx --import ./scripts/collection-mastery/ignore-assets.mjs scripts/collection-mastery/career-gap.mts <seedOffset> <habit> <horizon> <out.json> [base|train|profile|world|queue] */
import { writeFileSync } from 'node:fs';
import { playCareer } from '../economy-pilot/playable';
import { BASE_SEED } from '../economy-pilot/trace';
import { careerMilestones } from '../../src/experimental/waveX2/careerMilestones';
import { renown } from '../../src/experimental/careerReputation/model';
import { configOf } from '../../src/experimental/incrementalV02/state';
import { movePrice } from '../../src/experimental/incrementalV02/economy';
const [off = '0', habit = 'returning', horizon = '600', out, mode = 'base'] = process.argv.slice(2);
const marks = Array.from({ length: Math.floor(Number(horizon) / 10) }, (_, i) => (i + 1) * 10);
const seen = new Map<string, number>(); const rows: unknown[] = [];
await playCareer(BASE_SEED + Number(off), habit as 'returning', 'rpg3', Number(horizon), 'mixed', (s, n) => {
  if (!marks.includes(n)) return;
  for (const m of careerMilestones(s.delta, s.rpg, s.inc)) if (!seen.has(m.id)) seen.set(m.id, n);
  if (n % 50 === 0 || n === 70 || n === 80) rows.push({ n, wins: s.delta.wins, cleared: s.delta.cleared, axes: s.delta.athlete.axes, home: s.inc!.tier + 1, cash: Math.round(s.delta.athlete.economy.cashCents / 100),
    next: movePrice(configOf(s.inc!), s.inc!.tier), pp: s.delta.archive!.ppHalf / 2, owned: s.delta.archive!.owned.length, fans: s.inc!.fans, clips: s.inc!.contentDone, bonus: s.inc!.bonusEffort, renown: renown(s.inc!.career), lessons: s.inc!.world?.lessons.length, drills: s.inc!.world?.drills, perks: s.inc!.career?.perks.length ?? 0, projects: s.inc!.career?.projects ?? 0, log: s.inc!.career?.log, xp: s.rpg!.sets, pairs: s.delta.athlete.story.pairHistory });
}, marks, .6, 'top', undefined, false, 2, true, false,
  { clips: true, ...(mode === 'world' || mode === 'queue' ? { world: true, queue: mode === 'queue' } : {}), ...(mode === 'base' ? {} : { reputation: true, projects: true, pick: mode === 'profile' ? 1 as const : 0 as const }) });
const text = JSON.stringify({ off, habit, rows, milestones: [...seen] });
if (out) writeFileSync(out, text); else console.log(text);
