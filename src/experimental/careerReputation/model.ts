import { rarityPoolModel,raritySeriesProgress,nextRaritySeries } from '../bplus/rarityPool';
import { claimedMasteryCopies } from '../bplus/manualMerge';
import type { DeltaArenaEvent, DeltaState } from '../w19/deltaEngine';
import { ARCHIVE_MODELS, archiveFamilyId, archiveTier, type ArchiveFamilyId, type ModelId } from '../bplus/archive';
import { masteryLevel } from '../bplus/equipmentMastery';
import { PARTNERS_CATALOG } from '../../content/catalogs/gameCatalog';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import type { RankedCupTier, RankedCupV1 } from '../longTerm/rankedCup';

/**
 * Career Reputation TEST. One isolated, optional block inside the incremental home state (`inc.career`).
 *
 * - Deeds are facts the career already persists (rival and pair records, titles, Arena, tours, collection, home,
 *   clips, funded club projects, won ranked cups). Each deed is logged once with the set it happened in: that log is both the
 *   athlete history and the only source of renown.
 * - Renown ranks open one permanent choice of two career habits.
 * - Every effect is off court: home drill credit, bank hours, clip fans, match fans, audience income. Nothing here
 *   changes the match engine, opponents, development caps, PP, SP, prices or case odds.
 */
export type Pair = readonly [en: string, ru: string];
export type CareerBlock = { v: 1; log: [id: string, seq: number][]; perks: string[]; projects: number };
/** Only what the model reads, so the home state can own the block without a type cycle. */
export type CareerHost = Readonly<{ tier: number; contentDone: number; legacyWings?: number; reputation?: { repeatTitles: number }; career?: CareerBlock }>;
export const freshCareerBlock = (): CareerBlock => ({ v: 1, log: [], perks: [], projects: 0 });

export type DeedFamily = 'clubs' | 'rivals' | 'partners' | 'defence' | 'arena' | 'tours' | 'collection' | 'home' | 'clips' | 'projects' | 'cups';
export type Deed = Readonly<{
  id: string; family: DeedFamily; points: number; need: number; title: Pair;
  /** Rival pair or partner this deed belongs to. */
  who?: string; event?: DeltaArenaEvent; cup?: RankedCupTier;
}>;
/** Titles won per ranked cup, and the cups the player may enter now. The saved cup book is the only source. */
export type CupTitles = Readonly<Partial<Record<RankedCupTier, number>>>;
export type CupProgress = Readonly<{ titles: CupTitles; open: readonly RankedCupTier[]; /** The ranked cups still wait for a League win. */ league?: true;
  /** Career World, the road after the Crown: a ranked set is won; sets won for the Crown; the stage of the World League. */ begun?: boolean; defended?: number; /** Only the isolated continuous-rating law: historical earned qualification peak, never a new rating. */ ratingJourney?: true; ratingGate?: Readonly<{ tier: RankedCupTier; have: number; need: number; current: number; earned: boolean }>; /** The next cup still waits for sets won for the Crown. */ gate?: Readonly<{ tier: RankedCupTier; need: number }>; division?: Readonly<{ div: 0 | 1 | 2 | 3; have: number; need: number; open: boolean }> }>;
/** A title is a finished cup with both its matches won, the same rule the next cup uses for admission. */
export function cupTitles(book: Pick<RankedCupV1, 'completed'> | undefined): CupTitles {
  const titles: Partial<Record<RankedCupTier, number>> = {};
  for (const e of book?.completed ?? []) if (e.legs.length === 2 && e.legs.every(l => l.won)) titles[e.tier ?? 'open'] = (titles[e.tier ?? 'open'] ?? 0) + 1;
  return titles;
}

const CUP_PAIRS: readonly (readonly [string, DeltaArenaEvent])[] = [['Yara & Noa', 'glass'], ['Jules & Ren', 'overhead'], ['Aya & Emil', 'precision']];
const CUP_NAME: Record<DeltaArenaEvent, Pair> = { glass: ['Glass Cup', 'Стеклянный кубок'], overhead: ['Overhead Cup', 'Кубок смэша'], precision: ['Precision Cup', 'Кубок точности'] };
const RANKED_CUPS: readonly Readonly<{ tier: RankedCupTier; name: Pair; first: string; steps: readonly (readonly [number, number])[] }>[] = [
  { tier: 'open', name: ['Open Cup', 'Открытый кубок'], first: 'Победа в Открытом кубке', steps: [[1, 2], [3, 2], [10, 3]] },
  { tier: 'regional', name: ['Regional Cup', 'Региональный кубок'], first: 'Победа в Региональном кубке', steps: [[1, 2], [3, 2], [8, 3]] },
  { tier: 'national', name: ['National Cup', 'Национальный кубок'], first: 'Победа в Национальном кубке', steps: [[1, 3], [3, 3], [8, 3]] },
  { tier: 'world', name: ['World Cup', 'Кубок мира'], first: 'Победа в Кубке мира', steps: [[1, 4], [3, 4], [8, 4]] },
];
const PARTNERS = ['partner_mateo', 'partner_sofia', 'partner_lucas'] as const;
const partnerName = (id: string) => PARTNERS_CATALOG[id]?.name.split(' ')[0] ?? id;

const steps = (family: DeedFamily, key: string, list: readonly (readonly [need: number, points: number])[], title: (need: number) => Pair, extra: Partial<Deed> = {}): Deed[] =>
  list.map(([need, points]) => ({ id: `${key}-${need}`, family, need, points, title: title(need), ...extra }));

const rivalTitle = (name: string) => (need: number): Pair => need === 1 ? [`First win over ${name}`, `Первая победа над ${name}`]
  : [`${need} set wins over ${name}`, `Побед над ${name}: ${need}`];
const slug = (name: string) => name.toLowerCase().replace(/[^a-z]+/g, '-');

// A series is six slot families; Drive and Precision are separate owned models of the same racket family.
const SERIES = [...new Set(ARCHIVE_MODELS.map(m => `${m.tier}:${m.grade}`))].map(key => {
  const models = ARCHIVE_MODELS.filter(m => `${m.tier}:${m.grade}` === key);
  return { key, ids: models.map(m => archiveFamilyId(m.id)) };
}).filter(series => series.ids.length === 6);

export const PROJECTS: readonly Readonly<{ cents: number; club: number; title: Pair }>[] = [
  { cents: 150_000, club: 1, title: ['New floodlights for Municipal Club', 'Новое освещение в Муниципальном клубе'] },
  { cents: 400_000, club: 2, title: ['Junior rackets for the Clay Circuit', 'Ракетки для юниоров Регионального грунта'] },
  { cents: 1_000_000, club: 3, title: ['A wind wall for Coastal Masters', 'Защита от ветра на Прибрежных мастерах'] },
  { cents: 2_500_000, club: 4, title: ['A youth stand at Champions Arena', 'Молодёжная трибуна на Арене чемпионов'] },
  { cents: 6_000_000, club: 4, title: ['A scholarship in your name', 'Стипендия вашего имени'] },
  { cents: 15_000_000, club: 4, title: ['A roof over the hometown courts', 'Крыша над кортами родного города'] },
  { cents: 30_000_000, club: 4, title: ['An academy that carries your name', 'Академия вашего имени'] },
];

export const DEEDS: readonly Deed[] = [
  ...steps('clubs', 'club', [[1, 1], [2, 1], [3, 1], [4, 2]], n => n === 4 ? ['The Crown: all four club titles', 'Корона: все четыре титула клубов'] : [`Club title ${n} of 4`, `Титул клуба ${n} из 4`]),
  ...FRONTIERS.flatMap(f => [...f.ordinaryRivals, f.champion].map(r => r.name)).flatMap(name =>
    steps('rivals', `rival-${slug(name)}`, [[1, 1], [10, 1], [40, 2], [100, 3]], rivalTitle(name), { who: name })),
  ...CUP_PAIRS.flatMap(([name, event]) => steps('rivals', `rival-${slug(name)}`, [[1, 1], [10, 1], [30, 2], [80, 3], [150, 3]], rivalTitle(name), { who: name, event })),
  ...PARTNERS.flatMap(id => steps('partners', id, [[10, 1], [50, 2], [150, 2], [350, 3], [550, 3], [800, 4]],
    n => [`${n} sets won side by side with ${partnerName(id)}`, `Побед в паре с партнёром ${partnerName(id)}: ${n}`], { who: id })),
  ...steps('defence', 'defence', [[1, 1], [5, 1], [20, 2], [50, 2], [100, 3], [150, 2], [200, 3], [280, 3], [400, 4]], n => n === 1 ? ['First title defence', 'Первая защита титула'] : [`${n} title defences`, `Защит титула: ${n}`]),
  ...(['glass', 'overhead', 'precision'] as const).flatMap(event => [
    { id: `medal-${event}`, family: 'arena' as const, need: 1, points: 1, event, title: [`${CUP_NAME[event][0]} medal`, `Медаль: ${CUP_NAME[event][1]}`] as Pair },
    { id: `mastery-${event}`, family: 'arena' as const, need: 1, points: 1, event, title: [`${CUP_NAME[event][0]} mastery`, `Мастерство: ${CUP_NAME[event][1]}`] as Pair }]),
  ...steps('tours', 'tour', [[1, 1], [4, 1], [10, 2], [20, 3], [40, 3], [70, 4]], n => n === 1 ? ['First Arena tour completed', 'Первый тур Арены пройден'] : [`${n} Arena tours completed`, `Туров Арены пройдено: ${n}`]),
  ...steps('collection', 'items', [[12, 1], [20, 1], [28, 2], [32, 1], [36, 2], [50, 3], [70, 3], [84, 4]], n => [`${n} different items collected`, `Разных вещей в коллекции: ${n}`]),
  ...steps('collection', 'series', [[1, 2], [2, 2], [4, 3], [8, 4]], n => n === 1 ? ['First complete six-piece series', 'Первая полная серия из шести вещей'] : [`${n} complete six-piece series`, `Полных серий из шести вещей: ${n}`]),
  ...steps('collection', 'merge', [[1, 1], [3, 2], [6, 3]], n => n === 1 ? ['First item merged to level V', 'Первая вещь слита до уровня V'] : [`${n} items merged to level V`, `Вещей слито до уровня V: ${n}`]),
  ...steps('home', 'home', [[3, 1], [4, 1], [5, 2], [6, 2], [7, 2], [8, 3]], n => [`Moved into home ${n} of 8`, `Переезд в дом ${n} из 8`]),
  ...steps('home', 'wing', [[1, 2], [2, 2]], n => [`Legacy Wing ${n} built`, `Построено Крыло наследия ${n}`]),
  ...steps('clips', 'clips', [[3, 1], [15, 1], [40, 2], [100, 3], [300, 2], [650, 3]], n => [`${n} clips published`, `Опубликовано клипов: ${n}`]),
  ...RANKED_CUPS.flatMap(({ tier, name, first, steps: list }) => steps('cups', `cup-${tier}`, list,
    n => n === 1 ? [`${name[0]} win`, first] : [`${name[0]} titles: ${n}`, `${name[1]}, титулов: ${n}`], { cup: tier })),
  ...PROJECTS.map((p, i): Deed => ({ id: `project-${i + 1}`, family: 'projects', need: i + 1, points: 3, title: p.title })),
];
const BY_ID = new Map(DEEDS.map(d => [d.id, d]));
export const deedById = (id: string) => BY_ID.get(id);

export type WantedSeries = Readonly<{ tier: number; grade: string; have: number; missing: readonly ArchiveFamilyId[] }>;
/** The unfinished six-piece series closest to complete among the case tiers the player may already open. */
export function wantedSeries(d: DeltaState): WantedSeries | undefined {
  if (!d.archive||d.archive.rarityPoolV1===7) return undefined;
  const has = new Set(d.archive.owned.map(archiveFamilyId)), open = archiveTier(d.cleared);
  return SERIES.map(({ key, ids }) => { const [tier, grade] = key.split(':') as [string, string], missing = ids.filter(id => !has.has(id)); return { tier: Number(tier), grade, have: ids.length - missing.length, missing }; })
    .filter(s => s.tier <= open && s.missing.length > 0).sort((a, b) => b.have - a.have || b.tier - a.tier || a.grade.localeCompare(b.grade))[0];
}
const seriesDone = (owned: readonly ModelId[]) => { if(owned.some(rarityPoolModel))return raritySeriesProgress(owned).reduce((n,s)=>n+s.complete,0); const has = new Set(owned.map(archiveFamilyId)); return SERIES.filter(s => s.ids.every(id => has.has(id))).length; };
const toursDone = (d: DeltaState) => { const t = d.tour; return t ? t.completed.styles + t.completed.mastery + (t.eliteCompleted?.styles ?? 0) + (t.eliteCompleted?.mastery ?? 0) : 0; };

/** Current progress of every deed counter, from persisted records only. All of them only ever grow. */
export function progress(d: DeltaState, inc: CareerHost, cups: CupTitles = {}) {
  const owned = d.archive?.owned ?? [];
  const merged = d.archive ? [...claimedMasteryCopies(d.archive).values()].filter(n => masteryLevel(n) >= 5).length : 0;
  const series = seriesDone(owned), tours = toursDone(d);
  return (deed: Deed): number => {
    switch (deed.family) {
      case 'clubs': return d.cleared;
      case 'rivals': { const rows = d.world?.rivals; return rows && Object.hasOwn(rows, deed.who!) ? rows[deed.who!]!.won : 0; }
      case 'partners': return d.athlete.story.pairHistory?.[deed.who!]?.wins ?? 0;
      case 'defence': return inc.reputation?.repeatTitles ?? 0;
      case 'arena': return Number((deed.id.startsWith('medal') ? d.arenaMedals : d.arenaMastery)?.includes(deed.event!) ?? false);
      case 'tours': return tours;
      case 'collection': return deed.id.startsWith('items') ? owned.length : deed.id.startsWith('series') ? series : merged;
      case 'home': return deed.id.startsWith('wing') ? inc.legacyWings ?? 0 : inc.tier + 1;
      case 'clips': return inc.contentDone;
      case 'projects': return inc.career?.projects ?? 0;
      case 'cups': return cups[deed.cup!] ?? 0;
    }
  };
}

/** Renown needed for each rank. Rank 1 lands around the Crown; the last ones belong to a very long career. */
export const RANKS: readonly Readonly<{ need: number; name: Pair }>[] = [
  { need: 26, name: ['Name of the season', 'Местная знаменитость'] },
  { need: 38, name: ['Crowd favourite', 'Любимец трибун'] },
  { need: 50, name: ['Feared rival', 'Грозный соперник'] },
  { need: 62, name: ['Tour figure', 'Фигура тура'] },
  { need: 78, name: ['Club benefactor', 'Опора клубов'] },
  { need: 98, name: ['National face', 'Лицо страны'] },
  { need: 122, name: ['Living legend', 'Живая легенда'] },
];
export const STARTING_RANK: Pair = ['Unknown name', 'Пока без имени'];
/** A champion is never an unknown name: before the first rank a career is known by its last club title. */
const TITLE_NAMES: readonly Pair[] = (['Club champion', 'Regional champion', 'Masters champion', 'Arena champion'] as const).map(n => [n, n]);
export const renown = (career: CareerBlock | undefined) => (career?.log ?? []).reduce((sum, [id]) => sum + (BY_ID.get(id)?.points ?? 0), 0);
export const rankFor = (points: number) => RANKS.filter(r => points >= r.need).length;

export type Effects = Readonly<{
  /** Added to the home drill yield, permille of the drill's base effort. */ drill: number;
  /** Extra hours the home bank keeps filling. */ hours: number;
  /** Percent added to clip fans, match fans and audience income. */ clips: number; crowd: number; audience: number;
}>;
export const NO_EFFECTS: Effects = Object.freeze({ drill: 0, hours: 0, clips: 0, crowd: 0, audience: 0 });
const effect = (e: Partial<Effects>): Effects => ({ ...NO_EFFECTS, ...e });
export type Perk = Readonly<{ id: string; name: Pair; effects: Effects }>;
/** One permanent choice of two per rank: train harder, or be seen and paid better. */
export const PERKS: readonly (readonly [Perk, Perk])[] = [
  [{ id: 'dawn-drills', name: ['Dawn drills', 'Утренние занятия'], effects: effect({ drill: 250 }) }, { id: 'club-channel', name: ['Club channel', 'Канал клуба'], effects: effect({ clips: 20 }) }],
  [{ id: 'open-practice', name: ['Open practice', 'Открытые тренировки'], effects: effect({ crowd: 20 }) }, { id: 'reliable-agent', name: ['Reliable agent', 'Надёжный агент'], effects: effect({ hours: 2 }) }],
  [{ id: 'video-coach', name: ['Video coach', 'Видеотренер'], effects: effect({ drill: 250 }) }, { id: 'radio-column', name: ['Radio column', 'Колонка на радио'], effects: effect({ audience: 5 }) }],
  [{ id: 'match-diary', name: ['Match-day diary', 'Дневник матчей'], effects: effect({ clips: 20 }) }, { id: 'autograph-hour', name: ['Autograph hour', 'Час автографов'], effects: effect({ crowd: 20 }) }],
  [{ id: 'sparring-circle', name: ['Sparring circle', 'Круг спаррингов'], effects: effect({ drill: 250 }) }, { id: 'club-treasurer', name: ['Club treasurer', 'Казначей клуба'], effects: effect({ hours: 2 }) }],
  [{ id: 'documentary', name: ['Documentary', 'Документальный фильм'], effects: effect({ audience: 5 }) }, { id: 'rally-library', name: ['Rally library', 'Архив розыгрышей'], effects: effect({ clips: 20 }) }],
  [{ id: 'packed-stands', name: ['Packed stands', 'Полные трибуны'], effects: effect({ crowd: 20 }) }, { id: 'legends-show', name: ['Legends show', 'Шоу легенд'], effects: effect({ audience: 5 }) }],
];
/** Benefits of homes 5–8. They stay with the athlete after the next move, so moving on never takes one away. */
export const HOME_BENEFITS: Readonly<Record<number, Effects>> = {
  4: effect({ drill: 250 }), 5: effect({ hours: 4 }), 6: effect({ clips: 25 }), 7: effect({ audience: 10 }),
};
const add = (a: Effects, b: Effects): Effects => ({ drill: a.drill + b.drill, hours: a.hours + b.hours, clips: a.clips + b.clips, crowd: a.crowd + b.crowd, audience: a.audience + b.audience });

/** Everything that depends on the home block alone. Zero outside the isolated profile. */
export function careerEffects(inc: CareerHost | undefined): Effects {
  if (!inc?.career) return NO_EFFECTS;
  let sum = effect({ crowd: inc.career.projects * 5 });
  for (const [tier, benefit] of Object.entries(HOME_BENEFITS)) if (inc.tier >= Number(tier)) sum = add(sum, benefit);
  inc.career.perks.forEach((id, i) => { const perk = PERKS[i]?.find(p => p.id === id); if (perk) sum = add(sum, perk.effects); });
  return sum;
}
/** Showcase: owned items draw a crowd even when a stronger one is worn: 1% per two items, 4% per complete series. */
export function showcaseCrowd(inc: CareerHost | undefined, owned: readonly ModelId[] | undefined): number {
  return inc?.career && owned ? Math.floor(owned.length / 2) + 4 * seriesDone(owned) : 0;
}
export const withPercent = (value: number, percent: number) => percent ? Math.floor(value * (100 + percent) / 100) : value;

/** Logs every deed that became true, stamped with the set just settled. Idempotent. */
export function settleCareer(d: DeltaState, inc: CareerHost, cups?: CupTitles): CareerBlock | undefined {
  const career = inc.career;
  if (!career) return undefined;
  const have = progress(d, inc, cups), known = new Set(career.log.map(([id]) => id));
  const fresh = DEEDS.filter(deed => !known.has(deed.id) && have(deed) >= deed.need);
  return fresh.length ? { ...career, log: [...career.log, ...fresh.map((deed): [string, number] => [deed.id, d.matchSeq])] } : career;
}

export function validCareer(raw: unknown, matchSeq = Number.MAX_SAFE_INTEGER): raw is CareerBlock {
  const c = raw as CareerBlock;
  if (!c || typeof c !== 'object' || c.v !== 1 || !Array.isArray(c.log) || !Array.isArray(c.perks) ||
      !Number.isSafeInteger(c.projects) || c.projects < 0 || c.projects > PROJECTS.length) return false;
  let last = 0; const ids = new Set<string>();
  for (const row of c.log) {
    if (!Array.isArray(row) || row.length !== 2 || !BY_ID.has(row[0]) || ids.has(row[0]) ||
        !Number.isSafeInteger(row[1]) || row[1] < last || row[1] > matchSeq) return false;
    ids.add(row[0]); last = row[1];
  }
  return c.perks.length <= rankFor(renown(c)) && c.perks.every((id, i) => PERKS[i]?.some(p => p.id === id));
}

/** The open choice, if a reached rank has not been used yet. */
export const openChoice = (career: CareerBlock | undefined) => career && career.perks.length < rankFor(renown(career)) ? PERKS[career.perks.length] : undefined;
export function choosePerk(career: CareerBlock, id: string): CareerBlock | null {
  return openChoice(career)?.some(p => p.id === id) ? { ...career, perks: [...career.perks, id] } : null;
}
export const nextProject = (d: DeltaState, career: CareerBlock | undefined) => {
  const project = career ? PROJECTS[career.projects] : undefined;
  return project ? { ...project, number: career!.projects + 1, open: d.cleared >= project.club } : undefined;
};

export type DeedStep = Readonly<{ deed: Deed; have: number; cost: number }>;
/** A rough effort per family in sets. Used only to order suggestions; never shown as a promise. */
const EFFORT: Record<DeedFamily, number> = { clubs: 12, rivals: 3.5, partners: 1.3, defence: 3, arena: 5, tours: 9, collection: 19, home: 45, clips: 1, projects: 30, cups: 5 };
/** The nearest open deed in each family, best value first, limited to what the player can act on now. */
export function nextDeeds(d: DeltaState, inc: CareerHost, cups?: CupProgress): DeedStep[] {
  if (!inc.career) return [];
  const have = progress(d, inc, cups?.titles), done = new Set(inc.career.log.map(([id]) => id)), crowned = d.cleared >= FRONTIERS.length;
  const pairs: readonly string[] = (FRONTIERS[Math.min(d.cleared, FRONTIERS.length - 1)]?.ordinaryRivals ?? []).map(r => r.name);
  const best = new Map<DeedFamily, DeedStep>();
  for (const deed of DEEDS) {
    if (done.has(deed.id)) continue;
    if (deed.family === 'rivals' && !(deed.event ? crowned : pairs.includes(deed.who!))) continue;
    if ((deed.family === 'arena' || deed.family === 'tours' || deed.family === 'defence') && !crowned) continue;
    if (deed.family === 'partners' && deed.who !== d.athlete.selectedPartnerId && !(d.athlete.story.pairHistory?.[deed.who!]?.played)) continue;
    if (deed.family === 'projects' && !nextProject(d, inc.career)?.open) continue;
    if (deed.cup && !cups?.open.includes(deed.cup)) continue;
    if (deed.id.startsWith('wing') && inc.tier < 7) continue;
    const at = have(deed), counted = deed.family === 'home' || deed.family === 'projects' || deed.family === 'clubs';
    // A series is worth its missing pieces; each named piece is rarer than any new item, a level V Merge rarer still.
    const pieces = deed.id.startsWith('series') ? ((d.archive?.rarityPoolV1===7?nextRaritySeries(d.archive.owned):wantedSeries(d))?.missing.length ?? 6) * 1.6 + (deed.need - at - 1) * 6 : deed.id.startsWith('merge') ? (deed.need - at) * 3 : deed.need - at;
    const cost = (counted ? 1 : pieces) * EFFORT[deed.family] / deed.points, old = best.get(deed.family);
    if (!old || cost < old.cost) best.set(deed.family, { deed, have: Math.min(at, deed.need), cost });
  }
  return [...best.values()].sort((a, b) => a.cost - b.cost || a.deed.id.localeCompare(b.deed.id));
}

export function careerView(d: DeltaState, inc: CareerHost) {
  const career = inc.career;
  if (!career) return undefined;
  const points = renown(career), rank = rankFor(points), next = RANKS[rank];
  return { career, points, rank, name: rank ? RANKS[rank - 1]!.name : TITLE_NAMES[Math.min(d.cleared, TITLE_NAMES.length) - 1] ?? STARTING_RANK, next, from: rank ? RANKS[rank - 1]!.need : 0,
    choice: openChoice(career), fresh: d.matchSeq > 0 ? career.log.filter(([, seq]) => seq === d.matchSeq).map(([id]) => BY_ID.get(id)!) : [] };
}
/** The plain consequence of a set of effects, in words the home and the choice share. */
export function effectLines(e: Effects): Pair[] {
  const out: Pair[] = [];
  if (e.drill) out.push([`+${Math.floor(12 * e.drill / 1000)} effort per short home drill`, `+${Math.floor(12 * e.drill / 1000)} к усилию короткой домашней тренировки`]);
  if (e.hours) out.push([`home bank fills ${e.hours} h longer`, `домашний банк копит на ${e.hours} ч дольше`]);
  if (e.clips) out.push([`+${e.clips}% fans per clip`, `+${e.clips}% фанатов за клип`]);
  if (e.crowd) out.push([`+${e.crowd}% fans per set`, `+${e.crowd}% фанатов за сет`]);
  if (e.audience) out.push([`+${e.audience}% audience income`, `+${e.audience}% дохода от аудитории`]);
  return out;
}
/** The benefit a home adds, shown where the move is decided. */
export function homeBenefitText(tier: number, ru: boolean): string | undefined {
  const benefit = HOME_BENEFITS[tier];
  return benefit && effectLines(benefit).map(p => p[ru ? 1 : 0]).join(' · ');
}
