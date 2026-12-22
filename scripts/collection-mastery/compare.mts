/** Collection Mastery TEST evidence: control (RPG3 today) vs upgrade target (same-rarity) vs upgrade target with the
 * bounded protection, on the existing deterministic harness. Read only.
 * Run: npx tsx scripts/collection-mastery/compare.mts <seedOffset> <habit> <variant 0|1|2> <horizon> <out.json> */
import { writeFileSync } from 'node:fs';
import { playCareer } from '../economy-pilot/playable';
import { BASE_SEED } from '../economy-pilot/trace';
import { archiveBonus, archiveModel, type ModelId } from '../../src/experimental/bplus/archive';
import { masteryCopies, masteryLevel, masteryLoadoutBonus } from '../../src/experimental/bplus/equipmentMastery';

const [off = '0', habit = 'returning', variant = '0', horizon = '1500', out] = process.argv.slice(2);
const marks = [100, 300, 500, 800, 1000, 1500, 2000].filter(n => n <= Number(horizon));
const firsts: Record<string, number> = {};
const rows: unknown[] = [];
const grade = (id: ModelId) => archiveModel(id).grade;
const sum = (a: { power: number; agility: number; control: number }) => a.power + a.agility + a.control;
await playCareer(BASE_SEED + Number(off), habit as 'returning', 'rpg3', Number(horizon), 'mixed', (save, n) => {
  const p = save.delta.archive!, copies = masteryCopies(p.cases);
  const worn = Object.values(p.equipped) as ModelId[];
  for (const id of worn) {
    const lv = masteryLevel(copies.get(id) ?? 0), g = grade(id);
    if ((g === 'epic' || g === 'legendary') && lv >= 2) firsts[`highII`] ??= n;
    if ((g === 'epic' || g === 'legendary') && lv >= 3) firsts[`highIII`] ??= n;
    if (g === 'legendary' && lv >= 2) firsts[`legendaryII`] ??= n;
    if (lv >= 2) firsts[`anyWornII`] ??= n;
    if (lv >= 3) firsts[`anyWornIII`] ??= n;
  }
  if (!marks.includes(n)) return;
  const base = archiveBonus(p.equipped), merge = masteryLoadoutBonus(p, p.equipped, id => archiveModel(id).bonus);
  rows.push({ variant: Number(variant), habit, seed: off, sets: n, cases: p.cases.length, owned: p.owned.length,
    legendaries: p.owned.filter(id => grade(id) === 'legendary').length, epics: p.owned.filter(id => grade(id) === 'epic').length,
    worn: worn.map(id => `${grade(id)[0]}${masteryLevel(copies.get(id) ?? 0)}`).join(' '),
    wornLevels: worn.reduce((a, id) => a + masteryLevel(copies.get(id) ?? 0) - 1, 0),
    benchLevels: [...copies.entries()].filter(([id]) => !worn.includes(id)).reduce((a, [, c]) => a + masteryLevel(c) - 1, 0),
    targeted: p.cases.filter(c => c.kind === 'sport' && c.upgradeTarget).length,
    redirected: p.cases.filter(c => c.draws.some(d => d.protection === 'target')).length,
    pity: p.cases.filter(c => c.draws.some(d => d.protection === 'target-pity')).length,
    basePower: sum(base), mergePower: sum(merge) / 100, firsts: { ...firsts } });
}, marks, .6, 'top', undefined, false, Number(variant) as 0 | 1 | 2);
const text = JSON.stringify(rows);
if (out) writeFileSync(out, text); else console.log(text);
