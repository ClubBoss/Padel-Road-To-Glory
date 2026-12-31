import { pairsOf } from '../liveSettlement/threePairRoster';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import type { DeltaState } from '../w19/deltaEngine';
import { venueName } from '../waveX2/waveX2Model';
import { PARTNERS_CATALOG } from '../../content/catalogs/gameCatalog';
import type { Page, PageSet } from './albumPage';
import { GROUND_NAME } from './GroundStrip';
import type { RivalMemory, SetScore, WorldBlock } from './model';
import { rivalShown } from './rivalIdentity';
import type { Pair } from './lessons';
import { PLAN_NAME, setLabel, titleName } from './view';

/**
 * What one pair and one club already are to this career. Every word is read from records the save writes anyway: the rivals' memory,
 * the titles with their score and partner, and the days sets were played on. Nothing here is stored, paid or unlocked.
 */
const memoryOf = (world: WorldBlock, key: string): RivalMemory | undefined => Object.hasOwn(world.rivals, key) ? world.rivals[key] : undefined;
const partnerName = (id: string | undefined) => id !== undefined && Object.hasOwn(PARTNERS_CATALOG, id) ? PARTNERS_CATALOG[id as keyof typeof PARTNERS_CATALOG].name.split(' ')[0] : undefined;
const same = (s: string): Pair => [s, s];
const score = (s: SetScore) => `${s[2]}:${s[3]}`;

/** The club this pair plays at. Undefined for Arena regulars and pairs of the world. */
export function pairClub(state: DeltaState, name: string): number | undefined {
  const at = FRONTIERS.findIndex(f => f.champion.name === name || pairsOf(state, f.index).some(r => r.name === name));
  return at < 0 ? undefined : at;
}

export type ClubChapter = Readonly<{ club: number; name: string; state: 'won' | 'now' | 'ahead'; /** What happened there, or who holds the title. */ line: string }>;
/** One club as a chapter of the career: the title set that won it, or the pair that still holds it. */
export function clubChapter(state: DeltaState, world: WorldBlock, club: number): ClubChapter {
  const f = FRONTIERS[club]!, name = venueName(f.name, false);
  if (club >= state.cleared) return { club, name, state: club === state.cleared ? 'now' : 'ahead', line: `${f.champion.name} hold the title` };
  const title = world.titles.find(t => t[0] === `club-${club}`), mate = partnerName(world.mates?.[`club-${club}`]);
  return { club, name, state: 'won', line: title ? `Your title · ${title[3]}:${title[4]} against ${rivalShown(title[2])}${mate ? ` with ${mate}` : ''}` : 'Your title' };
}

/**
 * The story of one pair: the sets that mattered, in the order they were played, and what came of them. A set that was several things at
 * once is one row. Undefined when the career holds no set with them.
 */
export function rivalHistory(name: string, world: WorldBlock): Pick<Page, 'sets' | 'notes' | 'seq'> | undefined {
  const m = memoryOf(world, name);
  if (!m) return undefined;
  const rows = new Map<number, { set: SetScore; labels: string[] }>();
  const add = (label: string, set: SetScore | undefined) => {
    if (!set) return;
    const row = rows.get(set[0]);
    if (row) row.labels.push(label);
    else rows.set(set[0], { set, labels: [label] });
  };
  add('First meeting', m.first);
  add('Hardest loss', m.worst);
  add('Best win', m.best);
  add('Closest loss of this run', m.run < 0 ? m.near : undefined);
  add('Last set', m.last);
  // With one set on record every label would be the same set said four times.
  const only = rows.size === 1 && m.first[0] === m.last[0];
  const sets: PageSet[] = [...rows.values()].sort((a, b) => a.set[0] - b.set[0]).map(({ set, labels }) =>
    { const caption = only ? 'Only meeting so far' : labels.join(' · '), when = setLabel(world, set[0], false); return { label: same(`${caption} · ${when}`), moment: { caption, when }, rival: rivalShown(name), score: score(set), won: set[1] === 1 }; });
  const notes: Pair[] = [];
  if (m.broke) notes.push(same(`You ended ${m.broke[1]} losses in a row (${setLabel(world, m.broke[0], false)})`));
  if (m.run <= -2) notes.push(same(`They have won the last ${-m.run}`));
  else if (m.run >= 2) notes.push(same(`You have won the last ${m.run}`));
  for (const t of world.titles.filter(t => t[2] === name)) notes.push(same(`You took the ${titleName(t[0])[0].replace(': club title', ' title')} from them ${t[3]}:${t[4]}`));
  const plan = Object.entries(m.plans).sort((a, b) => b[1][0] - a[1][0])[0];
  if (plan && plan[1][0]) notes.push(same(`Most wins with ${PLAN_NAME[plan[0] as keyof typeof PLAN_NAME][0]}: ${plan[1][0]} won, ${plan[1][1]} lost`));
  const courts = Object.keys(m.at ?? {}).map(g => GROUND_NAME[Number(g) as keyof typeof GROUND_NAME]).filter(Boolean);
  if (courts.length) notes.push(same(`Beaten on the court of ${courts.join(', ')}`));
  return { sets, ...(notes.length ? { notes } : {}), seq: m.last[0] };
}
