/**
 * Unified Alpha TEST: what a player who is stuck can do about it (docs/unified-alpha-journey.md). Read-only: it reads the
 * rating ledger and the career, and names only actions the career already has. It starts, buys and changes nothing.
 */
import { buySkillRank } from '../skillWeb/careerPlan';
import { NODES } from '../skillWeb/manifest';
import { LIVING_AXES, LIVING_CAP, livingLevel, type LivingAxis } from '../livingHome/rules';
import { archiveModel, archivePurchaseAllowed, archiveTier, type ArchiveProgress } from '../bplus/archive';
import { manualMergeProgress } from '../bplus/manualMerge';
import { kitItems, kitPoints } from '../bplus/kitPoints';
import type { RpgState } from '../../lib/legacies/progression';
import type { DeltaState } from '../w19/deltaEngine';

/** Six lost sets of the last ten. A developing athlete of the measured careers never got there on the road to the Crown. */
export const STALL_SETS = 10, STALL_LOSSES = 6;
export function stalled(log: readonly Readonly<{ t: 'match' | 'forfeit'; won?: boolean }>[]): number | undefined {
  if (log.length < STALL_SETS) return undefined;
  const lost = log.slice(-STALL_SETS).filter(e => e.t === 'forfeit' || !e.won).length;
  return lost >= STALL_LOSSES ? lost : undefined;
}

export type HelpId = 'train' | 'wear' | 'upgrade' | 'case' | 'skills';
export type Help = Readonly<{ id: HelpId; title: string; why: string; button: string; to: 'training' | 'equipment' | 'talents' }>;

const NAME: Readonly<Record<LivingAxis, string>> = { power: 'Power', agility: 'Agility', control: 'Control', endurance: 'Endurance' };

/** Skill ranks the athlete can take right now with the points and the base attributes they have. */
export function openSkillRanks(state: DeltaState, rpg: RpgState | undefined): number {
  let web = rpg?.skillWebV1;
  if (!rpg || !web) return 0;
  const own = Object.fromEntries(LIVING_AXES.map(a => [a, livingLevel(state, a)])) as Parameters<typeof buySkillRank>[2];
  let ranks = 0;
  for (let bought = true; bought;) {
    bought = false;
    for (const rank of [1, 2, 3, 4, 5]) for (const node of NODES) {
      if ((web.ranks[node.id] ?? 0) !== rank - 1) continue;
      const next = buySkillRank(web, rpg.xp, own, node.id, rank);
      if (next) { web = next; ranks++; bought = true; }
    }
  }
  return ranks;
}

const points = (archive: ArchiveProgress, equipped = archive.equipped) => {
  const p = kitPoints(kitItems(archive, equipped));
  return p.power + p.agility + p.control;
};
/** Owned things that would make the worn kit stronger than it is now. */
function betterWorn(archive: ArchiveProgress): number {
  let kit = { ...archive.equipped }, best = points(archive, kit), changed = 0;
  for (const id of archive.owned) {
    const slot = archiveModel(id).slot, next = { ...kit, [slot]: id }, value = points(archive, next);
    if (value > best + 1e-9) { kit = next; best = value; changed++; }
  }
  return changed;
}

/**
 * What is waiting to be used, in the order it moved Auto's results for a stuck athlete (docs/unified-alpha-journey.md):
 * skills, then gear, then training. Skills also cannot be bought while a training runs.
 */
export function stallHelps(state: DeltaState, rpg: RpgState | undefined): Help[] {
  const out: Help[] = [], home = state.livingV1, archive = state.archive;
  const ranks = openSkillRanks(state, rpg);
  if (ranks) out.push({ id: 'skills', title: 'Spend your skill points', why: `${ranks} skill rank${ranks === 1 ? ' is' : 's are'} open to you.${home?.now ? ' Stop your training first.' : ''}`, button: 'Skills', to: 'talents' });
  if (archive) {
    if (betterWorn(archive)) out.push({ id: 'wear', title: 'Wear your stronger things', why: 'Something you own is stronger than what you wear.', button: 'Gear', to: 'equipment' });
    const ready = archive.manualMergeV1 ? Object.values(archive.equipped).filter(id => id && manualMergeProgress(archive, id).ready).length : 0;
    if (ready) out.push({ id: 'upgrade', title: 'Upgrade what you wear', why: `${ready === 1 ? 'One worn thing is' : `${ready} worn things are`} ready for the next level.`, button: 'Upgrade', to: 'equipment' });
  }
  if (home && !home.now && !home.tired) {
    const axis = LIVING_AXES.filter(a => livingLevel(state, a) < LIVING_CAP).sort((a, b) => livingLevel(state, a) - livingLevel(state, b))[0];
    if (axis) out.push({ id: 'train', title: `Start a ${NAME[axis]} training`, why: `${NAME[axis]} ${livingLevel(state, axis)} is your lowest. A set adds twice as much while you train.`, button: 'Train', to: 'training' });
  }
  if (archive && archivePurchaseAllowed(state, archiveTier(state.cleared), { kind: 'sport' }, archive.revision))
    out.push({ id: 'case', title: 'Open a sport case', why: 'You have the PP. Gear adds to your attributes.', button: 'Cases', to: 'equipment' });
  return out.slice(0, 3);
}
