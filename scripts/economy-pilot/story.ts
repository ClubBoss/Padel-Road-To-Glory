/**
 * How the story, its steps and the awards are spread over a career: npm run career:story [careers] [sets] [off]; off = without sponsor contracts and things for the home.
 * The bot never takes a lesson, a second partner or a ranked cup, so its quiet stretches are the longest a player can meet.
 * Reads the same views the screens use, so a chapter that never turns or a dry stretch shows up here first.
 */
import { DEEDS } from '../../src/experimental/careerReputation/model';
import { achievements, tally } from '../../src/experimental/careerWorld/achievements';
import { careerGoals } from '../../src/experimental/careerWorld/ambition';
import { playFeats } from '../../src/experimental/careerWorld/feats';
import { chapterQuests, type Chapter } from '../../src/experimental/careerWorld/quests';
import { peopleOf } from '../../src/experimental/careerWorld/storyline';
import type { IncSave } from '../../src/experimental/incrementalV02/extension';
import { playCareer } from './playable';
import { BASE_SEED } from './trace';

const careers = Number(process.argv[2] ?? 3), sets = Number(process.argv[3] ?? 400);
const longest = (at: readonly number[]) => { const s = [...new Set([0, ...at, sets])].sort((a, b) => a - b); const gap = s.slice(1).map((n, i) => [n - s[i]!, `${s[i]}-${n}`] as const).sort((a, b) => b[0] - a[0])[0]!; return `${gap[0]} (${gap[1]})`; };
async function main() {
  for (let i = 0; i < careers; i++) {
    const chapters: Record<number, number> = {}, lost: string[] = [], deeds: number[] = [], feats: number[] = [], life: number[] = [], said: Record<string, number> = {}, scenes: number[] = [], steps: number[] = [];
    let before: Chapter | undefined, done = new Set<string>(), open = 0, had = 0, last: IncSave | undefined, empty = 0, off = 0;
    await playCareer(BASE_SEED + i, 'returning', 'rpg3', sets, 'mixed', (s, n) => {
      const inc = s.inc!, world = inc.world!, goals = careerGoals(s.delta, s.rpg, inc, undefined, true), c = chapterQuests({ ...goals.sources!, goals: goals.goals })!;
      chapters[c.id + 1] ??= n;
      const still = new Set([...c.quests, ...c.left].map(q => q.id.replace(/-\d+$/, '')));
      if (before && before.id !== c.id) lost.push(...before.quests.filter(q => !q.done && !q.main && q.kind !== 'medal' && !still.has(q.id.replace(/-\d+$/, ''))).map(q => q.id));
      if (!c.now) empty++;
      const now = new Set(c.quests.filter(q => q.done).map(q => `${c.id}:${q.id}`)); if ([...now].some(id => !done.has(id))) steps.push(n); done = new Set([...done, ...now]);
      const earned = playFeats(s.delta, world).filter(f => f.have >= f.need).length; if (earned > had) feats.push(n); had = earned;
      const seen = peopleOf(s.delta, world).reduce((k, p) => k + p.open, 0); if (seen > open) scenes.push(n); open = seen;
      const lived = Object.values(world.deals?.kept ?? {}).reduce((a, b) => a + b, 0) + (world.things?.own.length ?? 0); if (lived > off) life.push(n); off = lived;
      if (world.said?.[0] === n) said[world.said[1]] = (said[world.said[1]] ?? 0) + 1;
      before = c; last = s;
    }, Array.from({ length: sets }, (_, k) => k + 1), .9, 'collector', undefined, false, 2, true, false, { reputation: true, projects: true, clips: true, world: true, unified: true, life: process.argv[4] !== 'off' });
    deeds.push(...last!.inc!.career!.log.map(r => r[1]));
    const shelves = achievements(last!.delta, last!.inc!, undefined), total = tally(shelves);
    console.log(JSON.stringify({ career: i + 1, chapters, stepsLost: lost, setsWithoutAStep: empty, peopleScenes: open, awards: `${total.done}/${total.total}`, playAwards: had, shelvesWithAWayIn: shelves.filter(x => x.next.some(f => f.goal)).length,
      longestQuiet: { deedsOnly: longest(deeds), withPlayAwards: longest([...deeds, ...feats]), withStoryAndSteps: longest([...deeds, ...feats, ...scenes, ...steps, ...Object.values(chapters)]), withContractsAndHome: longest([...deeds, ...feats, ...scenes, ...steps, ...Object.values(chapters), ...life]) }, voices: said, setsWithAVoice: Object.values(said).reduce((a, b) => a + b, 0), deeds: `${deeds.length}/${DEEDS.length}` }));
  }
}
void main();
