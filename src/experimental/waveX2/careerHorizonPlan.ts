import { arenaPair } from '../careerWorld/alphaArenaLabels';
import { nextRaritySeries,RARITY_POOL_PRICE,rarityPoolMisses } from '../bplus/rarityPool';
import { nextClubRevisit, type ClubRevisitProgress } from '../road8/clubRevisit';
import { nextCollectionAccomplishment, type TierPlan } from '../bplus/collectionPlan';
import type { ArchiveSlot, ArchiveTier } from '../bplus/archive';
import { archiveFamilyId, ARCHIVE_MODELS, archiveTier, commissionOptions, commissionPrice, LEGENDARY_GUARANTEE, legendaryDryCases } from '../bplus/archive';
import { activeAlphaOutfitStyle, describeAlphaOutfitStyles } from '../bplus/alphaOutfits';
import { famePermille, globalOrdinal, movePrice, price, tierCap, tierStart } from '../incrementalV02/economy';
import { HOME_NAMES, mult } from '../incrementalV02/IncHomePanel';
import { audienceCentsH, collectable, configOf, sponsorCentsH, uniqueMilestones, wingQuote, type IncState } from '../incrementalV02/state';
import {
  athleteLevel, availableSp, earnedSp, hasLongAthlete, LONG_ATHLETE_POINT_LEVELS, LONG_ATHLETE_THRESHOLDS, nextAthletePointXp, thresholds, type RpgState,
} from '../../lib/legacies/progression';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { DELTA_ARENA_EVENTS, nextIncomeRate, type DeltaState } from '../w19/deltaEngine';
import { ARENA_NAMES, livingArenaAvailable, titleProgress, venueName, type MatchChoice } from './waveX2Model';
import { legacyRecords, selectable } from './careerLegacy';
import { AXES, DEVELOPMENT_CAP } from '../v10c/development';
import { PEAK_HOME_TIERS, PEAK_ROMAN, PEAK_TIER_EFFORT, peakMastery } from '../peakMastery/peakMastery';
const PEAK_TIER_EFFORT_FROM = (tier: number) => PEAK_TIER_EFFORT[tier - 1] ?? 0;
import { AXIS } from './waveX2Model';
const GRADE_LABEL = { common: ['Common', 'обычных'], rare: ['Rare', 'редких'], epic: ['Epic', 'эпических'] } as const;

/** Isolated economy profiles only: every athletic axis is at the development cap, so trainer drills no longer
 * add rank and trainer levels only count toward the next home. Read from the persisted athlete; grants nothing. */
export const athleteAtPeak = (state: DeltaState) =>
  state.archive?.economyPilotV1 === 1 && AXES.every(axis => state.athlete.axes[axis] >= DEVELOPMENT_CAP);

/** Where a goal is advanced: an existing screen, never a new action. */
export type HorizonRoute = 'match' | 'athlete' | 'home' | 'gear' | 'career' | 'partner' | 'cup';
export type HorizonTerm = 'season' | 'career' | 'legacy';
export type HorizonGoal = Readonly<{
  id: string; term: HorizonTerm; route: HorizonRoute;
  have: number; need: number;
  /** Where the progress bar starts, such as the XP of the last point level. */
  from?: number;
  title: readonly [en: string, ru: string];
  /** What reaching it brings, computed from the same rules settlement and the home use. */
  brings?: readonly [en: string, ru: string];
  /** A selectable sporting goal: the exact Matchday choice to preselect. Selecting never starts a match. */
  choice?: MatchChoice;
  veteran?: {club:number; rival:string};
  /** Who is across the net when the choice itself does not name them, such as the next pair of the list. */ pair?: string;
  /** Career World TEST: the exact Home card the step is done in, and whether the player chose this goal. */
  panel?: 'drill' | 'spend'; mine?: true;
  /** Presentation-only route to an existing Arena selector or exact owned-kit comparison. */
  arena?: 'choose' | 'resume'; gearSlot?: ArchiveSlot; earnedCase?: true;
  /** Career World TEST: the exact ranked event a cup goal is about. */ tier?: 'league' | 'open' | 'regional' | 'national' | 'world';
}>;

/** Average Athlete XP per set (a won set pays 12, a lost one 10): an estimate shown as "about", never a promise. */
const XP_PER_SET = 11;
const STYLE = { movement: ['Movement', 'Движение'], precision: ['Precision', 'Точность'] } as const;
const money = (cents: number) => `$${(cents / 100).toFixed(cents % 100 ? 2 : 0)}`;
/** Whole dollars with separators, for home costs that run into thousands. */
const dollars = (cents: number) => `$${Math.round(cents / 100).toLocaleString('en-US')}`;

/**
 * Short, medium and long objectives for the dedicated Unified career, read only from persisted records
 * (cleared clubs, wins, arena medals, the incremental home, the archive and athlete XP). Nothing here grants,
 * unlocks or schedules anything: every goal is advanced by an action that already exists, and every "brings"
 * line uses the existing sponsor, fame, home and Long Athlete rules.
 */
/** caseLed: the Long-Term RPG TEST, where Cash buys only the basic kit, so commissions are never suggested. */
export function careerHorizon(state: DeltaState, rpg: RpgState | undefined, inc: IncState | undefined, veteranProgress?: ClubRevisitProgress, caseLed = false): HorizonGoal[] {
  const goals: HorizonGoal[] = [];
  const veteran = nextClubRevisit(veteranProgress);
  if (veteran && veteranProgress) {
    const { completed, total } = veteranProgress;
    goals.push({ id: 'veteran-rivalry', term: 'season', route: 'match', have: completed, need: total,
      veteran: {club:veteran.club, rival:veteran.rival},
      title: [`Veteran rivalries won: ${completed}/${total} · ${veteran.rival}`, `Победы в ветеранских встречах: ${completed}/${total} · ${veteran.rival}`],
      brings: ['Optional Live · ordinary Arena rewards, no Cup qualification', 'Live по желанию · обычные награды Арены, без зачёта к отбору в кубки'] });
  }
  const legacy = legacyRecords(state,rpg,inc);
  const crowned = state.cleared >= FRONTIERS.length;
  const milestones = inc ? uniqueMilestones(state) : state.cleared;
  const c = inc ? configOf(inc) : undefined;
  const fameNow = c ? famePermille(c, milestones) : undefined;
  const fameNext = c ? famePermille(c, milestones + 1) : undefined;
  const sponsorNow = sponsorCentsH(state), sponsorNext = nextIncomeRate(state);
  /** The existing sponsor step and unique-milestone fame, plus an optional consequence line. */
  const sponsorLine = (fame: boolean, extra?: readonly [string, string]): readonly [string, string] | undefined => {
    const en: string[] = [], ru: string[] = [];
    if (sponsorNext !== null && sponsorNext > sponsorNow) {
      en.push(`sponsor ${money(sponsorNow)}/h → ${money(sponsorNext)}/h`);
      ru.push(`спонсор ${money(sponsorNow)}/ч → ${money(sponsorNext)}/ч`);
    }
    if (fame && fameNow !== undefined && fameNext !== undefined) {
      en.push(`fame ${mult(fameNow)} → ${mult(fameNext)}, wider clip reach`);
      ru.push(`известность ${mult(fameNow)} → ${mult(fameNext)}, шире охват клипов`);
    }
    if (extra) { en.push(extra[0]); ru.push(extra[1]); }
    return en.length ? [en.join(' · '), ru.join(' · ')] : undefined;
  };

  // This season: the next sporting milestone and what it truthfully changes.
  if (state.wins === 0) {
    goals.push({ id: 'first-win', term: 'season', route: 'match', have: 0, need: 1,
      title: ['Win your first set', 'Выиграть первый сет'], brings: sponsorLine(false) });
  } else if (!crowned) {
    const frontier = FRONTIERS[state.cleared]!, next = FRONTIERS[state.cleared + 1];
    const club = [venueName(frontier.name, false), venueName(frontier.name, true)] as const;
    const progress = titleProgress(state);
    const title: MatchChoice = { kind: 'title' };
    goals.push({ id: 'club-title', term: 'season', route: 'match',
      have: progress.ready ? progress.needed : progress.wins, need: progress.needed + 1,
      ...(progress.ready && selectable(state, title) ? { choice: title } : {}),
      title: progress.ready ? [`Win the ${club[0]} title set`, `Выиграть титульный сет: ${club[1]}`]
        : [`${club[0]}: ${progress.wins}/${progress.needed} wins to the title set`, `${club[1]}: ${progress.wins}/${progress.needed} побед до титульного сета`],
      brings: sponsorLine(true, next ? [`opens ${venueName(next.name, false)}`, `открывает ${venueName(next.name, true)}`]
        : ['completes the Crown', 'завершает Корону']) });
  } else {
    // After a title, settlement resets the existing ordinary-win counter.
    // Do not send a player to a cup they cannot yet enter. Open Matchday
    // without choosing a new pair, so their saved ordinary setup still applies.
    const medals = state.arenaMedals?.length ?? 0;
    const cupWithout = DELTA_ARENA_EVENTS.find(event => !state.arenaMedals?.includes(event));
    const cupUnmastered = DELTA_ARENA_EVENTS.find(event => !state.arenaMastery?.includes(event));
    const cup = (event: (typeof DELTA_ARENA_EVENTS)[number]): MatchChoice => ({ kind: 'cup', event });
    const entry = livingArenaAvailable(state) && !state.tour?.active;
    if ((cupWithout || cupUnmastered || legacy.some(record=>record.family==='tours')) && !state.draft && !state.tour?.active && !entry) {
      const progress = titleProgress(state);
      if (!progress.ready) goals.push({ id: 'arena-entry', term: 'season', route: 'match',
        have: progress.wins, need: progress.needed,
        title: [`Arena entry: ${progress.wins}/${progress.needed} ordinary set wins`,
          `Допуск к Арене: ${progress.wins}/${progress.needed} побед в обычных сетах`] });
    } else if (entry && cupWithout && selectable(state, cup(cupWithout))) {
      goals.push({ id: `arena-medal-${cupWithout}`, term: 'season', route: 'career',
        have: medals, need: DELTA_ARENA_EVENTS.length, choice: cup(cupWithout),
        title: [`Win the ${ARENA_NAMES.en[cupWithout]} (${medals}/3 Arena medals)`, `Выиграть: ${ARENA_NAMES.ru[cupWithout]} (медалей Арены ${medals}/3)`],
        brings: fameNow !== undefined && fameNext !== undefined
          ? [`first medal: fame ${mult(fameNow)} → ${mult(fameNext)}`, `первая медаль: известность ${mult(fameNow)} → ${mult(fameNext)}`] : undefined });
    } else if (entry && cupUnmastered && selectable(state, cup(cupUnmastered))) {
      const mastered = state.arenaMastery?.length ?? 0;
      goals.push({ id: `arena-mastery-${cupUnmastered}`, term: 'season', route: 'career',
        have: mastered, need: DELTA_ARENA_EVENTS.length, choice: cup(cupUnmastered),
        title: [`Master the ${ARENA_NAMES.en[cupUnmastered]}: meet its objective (${mastered}/3)`, `Мастерство: ${ARENA_NAMES.ru[cupUnmastered]} — выполнить цель кубка (${mastered}/3)`],
        brings: ['a mastery star on your trophy shelf', 'звезда мастерства на полке трофеев'] });
    }
  }

  // This season: the next home, gated by the existing trainer levels and move price. Progress counts every
  // trainer level bought here, and the cost line uses the same price ladder as the Buy buttons.
  if (inc && c && inc.tier + 1 < c.maxTiers) {
    const plan = nextHomePlan(state, inc);
    const peak = athleteAtPeak(state), pm = peakMastery(state, inc);
    // Same words and levels as the Home gym's move line: the level a full trainer shows here, and how many are there.
    const cap = tierCap(c, inc.tier), goalLv = tierStart(c, inc.tier) + cap + 1;
    const ready = TRAINERS.filter(track => inc.local[track] >= cap).length;
    // Peak Mastery only matters once an attribute is maxed; before that the move line stays about the home.
    const peakCap = pm && pm.axes.some(axis => axis.capped) ? pm.homeCap : null;
    goals.push({ id: 'next-home', term: 'season', route: 'home', have: plan.levels, need: plan.levelsNeeded,
      title: [`Move to ${HOME_NAMES.en[inc.tier + 1]}: all five trainers to Lv ${goalLv} (${ready}/5 ready)`,
        `Переезд: ${HOME_NAMES.ru[inc.tier + 1]} — все пять тренажёров до ур. ${goalLv} (готово ${ready}/5)`],
      brings: withPeak(peak, peakCap, plan.short > 0
        ? [`${dollars(plan.short)} more to finish trainers and move; you earn ${money(plan.rate)}/h at home plus set purses · trainers then grow to Lv ${(inc.tier + 2) * c.levelsPerTier}`,
          `ещё ${dollars(plan.short)} на тренажёры и переезд; дом приносит ${money(plan.rate)}/ч плюс призовые за сеты · затем тренажёры до ур. ${(inc.tier + 2) * c.levelsPerTier}`]
        : [`your Cash and home bank cover the rest; trainers then grow to Lv ${(inc.tier + 2) * c.levelsPerTier}`,
          `денег и банка дома хватает на остаток; затем тренажёры до ур. ${(inc.tier + 2) * c.levelsPerTier}`]) });
  }

  // Career (3.0 TEST): the Peak Mastery tier closest to reach on a maxed attribute. Recognition only.
  const pmGoal = inc ? peakMastery(state, inc) : null;
  if (pmGoal) {
    const open = pmGoal.axes.filter(x => x.capped && x.next !== null && !x.homeLimited && x.tier < pmGoal.homeCap)
      .sort((x, y) => (x.next! - x.effort) - (y.next! - y.effort))[0];
    if (open) {
      const [en, ru] = [AXIS.en[open.axis], AXIS.ru[open.axis]];
      const from = open.tier ? PEAK_TIER_EFFORT_FROM(open.tier) : 0;
      goals.push({ id: `peak-${open.axis}-${open.tier + 1}`, term: 'career', route: 'home', have: open.effort, need: open.next!, from,
        title: [`Peak Mastery: ${en} ${PEAK_ROMAN[open.tier]} (${open.effort}/${open.next})`, `Мастерство пика: ${ru} ${PEAK_ROMAN[open.tier]} (${open.effort}/${open.next})`],
        brings: [`Home drills on a maxed attribute; trainer effort counts, rank stays ${DEVELOPMENT_CAP}. Recognition only.`,
          `Занятия дома на максимальной характеристике; идут усилия тренажёров, ранг остаётся ${DEVELOPMENT_CAP}. Только признание.`] });
    }
  }

  // Legacy (3.0 TEST): the next Legacy Wing at the completed final home, an optional use for late Cash.
  const wing = inc ? wingQuote(inc) : null;
  if (inc && wing !== null) {
    const next = (inc.legacyWings ?? 0) + 1, cash = state.athlete.economy.cashCents + collectable(inc, state);
    goals.push({ id: `legacy-wing-${next}`, term: 'legacy', route: 'home', have: Math.min(cash, wing), need: wing,
      title: [`Build Legacy Wing ${next}: ${dollars(Math.min(cash, wing))}/${dollars(wing)}`, `Построить крыло наследия ${next}: ${dollars(Math.min(cash, wing))}/${dollars(wing)}`],
      brings: [`raises Peak Mastery to tier ${PEAK_ROMAN[PEAK_HOME_TIERS + next - 1]} · optional, recognition only`,
        `поднимает мастерство пика до уровня ${PEAK_ROMAN[PEAK_HOME_TIERS + next - 1]} · по желанию, только признание`] });
  }

  // Legacy (3.0 TEST): the next distinct collection accomplishment and the open case tier that serves it.
  const rarityV7=state.archive?.rarityPoolV1===7;
  const raritySeries=rarityV7&&crowned?nextRaritySeries(state.archive!.owned):undefined;
  const collectionGoal = !rarityV7&&state.archive?.incremental3V1 === 1 && crowned ? nextCollectionAccomplishment(state) : undefined;
  if(raritySeries){const rarity=raritySeries.rarity[0]!.toUpperCase()+raritySeries.rarity.slice(1),title=`Complete a ${rarity} six-piece series (${raritySeries.have}/6)`,detail=`Any Sport case can add a missing piece · ${RARITY_POOL_PRICE} PP`;goals.push({id:`rarity-series-${raritySeries.rarity}-${raritySeries.complete}`,term:'legacy',route:'gear',have:raritySeries.have,need:6,title:[title,title],brings:[detail,detail]});}
  if (collectionGoal) {
    const g = collectionGoal, p = g.plan;
    const grade = g.kind === 'series' ? GRADE_LABEL[g.grade] : undefined;
    goals.push({ id: `collection-${g.kind}-${g.tier}${g.kind === 'series' ? '-' + g.grade : ''}`, term: 'legacy', route: 'gear', have: g.have, need: g.need,
      title: g.kind === 'basic' ? [`Complete the tier ${g.tier} Basic collection (${g.have}/6)`, `Собрать базовую коллекцию уровня ${g.tier} (${g.have}/6)`]
        : [`Complete the tier ${g.tier} ${grade![0]} series (${g.have}/${g.need})`, `Собрать серию уровня ${g.tier}: ${grade![1]} (${g.have}/${g.need})`],
      brings: collectionBrings(state, g.tier, p, caseLed) });
  }

  // Legacy (3.0 TEST): the Legendary guarantee at the highest case tier. Cases are bought with earned PP only.
  const vault = state.archive;
  if(rarityV7&&vault&&state.cleared>=2){const dry=rarityPoolMisses(vault),title=`Legendary+ guarantee: ${dry}/30 cases`,detail='Legendary or Ultra by the 30th opening; every awarded case counts.';goals.push({id:'rarity-legendary-guarantee',term:'legacy',route:'gear',have:dry,need:30,title:[title,title],brings:[detail,detail]});}
  if (!rarityV7&&vault?.incremental3V1 === 1) {
    const tier = archiveTier(state.cleared);
    const legendaries = ARCHIVE_MODELS.filter(m => m.tier === tier && m.grade === 'legendary');
    const ownedLegendaries = legendaries.filter(m => vault.owned.some(id => archiveFamilyId(id) === m.id)).length;
    if (tier >= 3 && ownedLegendaries < legendaries.length) {
      const dry = legendaryDryCases(vault, tier);
      goals.push({ id: `legendary-${tier}-${ownedLegendaries}`, term: 'legacy', route: 'gear', have: dry, need: LEGENDARY_GUARANTEE,
        title: [`Legendary guarantee: ${dry}/${LEGENDARY_GUARANTEE} tier ${tier} cases without a Legendary`, `Гарантия легендарной вещи: ${dry}/${LEGENDARY_GUARANTEE} кейсов уровня ${tier} без легендарной вещи`],
        brings: [`After ${LEGENDARY_GUARANTEE - 1} dry sport cases, the next bought sport case guarantees a Legendary. The forced draw is unowned; any natural Legendary, including a duplicate, resets the count. · ${ownedLegendaries}/${legendaries.length} tier ${tier} Legendaries · earned PP only`,
          `После ${LEGENDARY_GUARANTEE - 1} спортивных кейсов без легендарной вещи следующий купленный спортивный кейс гарантирует легендарную вещь. При срабатывании гарантии выпадет новая вещь; любое обычное выпадение легендарной вещи, включая дубликат, сбрасывает счётчик. · легендарных уровня ${tier}: ${ownedLegendaries}/${legendaries.length} · только заработанные PP`] });
    }
  }

  // This season: the curated outfit closest to complete. Only a fully worn outfit adds its small Live bonus.
  const archive = state.archive;
  if (!rarityV7&&archive && archive.equipmentMastery === 1 && archive.outfitStyles === 1 && !activeAlphaOutfitStyle(archive)) {
    const style = describeAlphaOutfitStyles(archive)
      .sort((x, y) => Number(y.collected) - Number(x.collected) || y.ownedCount - x.ownedCount || x.tier - y.tier)[0];
    if (style) {
      const [en, ru] = STYLE[style.id];
      const axis = style.bonus.agility > 0 ? ['Agility', 'Ловкость'] : ['Control', 'Контроль'];
      const amount = style.bonus.agility || style.bonus.control;
      goals.push({ id: 'outfit', term: 'season', route: 'gear',
        have: style.collected ? style.wornCount : style.ownedCount, need: style.pieces.length,
        title: style.collected ? [`Wear the full ${en} outfit (${style.wornCount}/4 worn)`, `Надеть комплект «${ru}» целиком (${style.wornCount}/4)`]
          : [`Collect the ${en} outfit, tier ${style.tier} (${style.ownedCount}/4)`, `Собрать комплект «${ru}», уровень ${style.tier} (${style.ownedCount}/4)`],
        brings: [`all four worn: +${amount} ${axis[0]} in ordinary Live`, `все четыре надеты: +${amount} ${axis[1]} в обычном Live`] });
    }
  }

  // Long term: the athlete, the Crown, the last home and the whole collection.
  const pointXp = rpg ? nextAthletePointXp(rpg) : undefined;
  if (rpg && pointXp !== undefined) {
    const table = hasLongAthlete(rpg) ? LONG_ATHLETE_THRESHOLDS : thresholds;
    const pointLevel = table.indexOf(pointXp) + 1;
    const from = [...table].reverse().find(x => x <= rpg.xp && (table.indexOf(x) < 8 || LONG_ATHLETE_POINT_LEVELS.some(l => table[l - 1] === x))) ?? 0;
    const sets = Math.ceil((pointXp - rpg.xp) / XP_PER_SET);
    goals.push({ id: 'athlete-point', term: 'career', route: 'athlete', have: rpg.xp, need: pointXp, from,
      title: [`Athlete level ${pointLevel}: +1 skill point (Lv ${athleteLevel(rpg)} now)`, `Уровень атлета ${pointLevel}: +1 очко развития (сейчас ур. ${athleteLevel(rpg)})`],
      brings: [`about ${sets} more set${sets === 1 ? '' : 's'}; ${earnedSp(rpg)} points earned so far${availableSp(rpg) > 0 ? `, ${availableSp(rpg)} free now` : ''}`,
        `осталось сетов: около ${sets}; получено очков: ${earnedSp(rpg)}${availableSp(rpg) > 0 ? `, свободно: ${availableSp(rpg)}` : ''}`] });
  }
  if (!crowned) goals.push({ id: 'crown', term: 'career', route: 'career', have: state.cleared, need: FRONTIERS.length,
    title: arenaPair(['The Crown: win all four club titles', 'Корона: все четыре титула клубов']) });
  // Legacy: records that keep a long career going after these goals (recognition only).
  for (const record of legacy) {
    if ((collectionGoal||raritySeries) && record.family === 'collection' && record.id.startsWith('gear-')) continue;
    if (record.family === 'tours' && (!livingArenaAvailable(state) || state.tour?.active)) continue;
    if (record.family === 'rank' && pointXp !== undefined && record.need <= pointXp) continue;
    goals.push({ id: `legacy-${record.id}`, term: 'legacy', route: record.route, have: record.have, need: record.need, title: record.title,
      ...(record.choice ? { choice: record.choice } : {}), ...(record.brings ? { brings: record.brings } : {}) });
  }

  return goals.filter(goal => goal.have < goal.need);
}

/** At peak, say plainly why trainers still matter: the next home, not the athlete's rank. */
function withPeak(peak: boolean, peakCap: number | null, line: readonly [string, string]): readonly [string, string] {
  if (peakCap !== null && peakCap < 8) return [`Peak Mastery: this home reaches tier ${PEAK_ROMAN[peakCap - 1]}, the next reaches ${PEAK_ROMAN[peakCap]}; trainers speed up Peak drills · ${line[0]}`,
    `Мастерство пика: этот дом даёт уровень ${PEAK_ROMAN[peakCap - 1]}, следующий — ${PEAK_ROMAN[peakCap]}; тренажёры ускоряют занятия пика · ${line[1]}`];
  return peak ? [`Athlete at peak (${DEVELOPMENT_CAP}/${DEVELOPMENT_CAP}/${DEVELOPMENT_CAP}): trainer levels now build the home, not rank · ${line[0]}`,
    `Атлет на пике (${DEVELOPMENT_CAP}/${DEVELOPMENT_CAP}/${DEVELOPMENT_CAP}): уровни тренажёров растят дом, а не ранг · ${line[1]}`] : line;
}

const TRAINERS = ['power', 'agility', 'control', 'endurance', 'computer'] as const;
/**
 * The real remaining cost of the next home: every trainer level still to buy in this home at the existing
 * price ladder, plus the existing move price, less the Cash on hand. Read-only; nothing is bought.
 */
export function nextHomePlan(state: DeltaState, inc: IncState) {
  const c = configOf(inc), cap = tierCap(c, inc.tier);
  let trainers = 0, levels = 0;
  for (const track of TRAINERS) {
    const local = Math.min(inc.local[track], cap);
    levels += local;
    for (let l = local; l < cap; l++) trainers += price(c, globalOrdinal(c, inc.tier, l));
  }
  const move = movePrice(c, inc.tier) ?? 0;
  return { levels, levelsNeeded: cap * TRAINERS.length, trainers, move,
    // Cash on hand plus the passive bank one Collect away.
    short: Math.max(0, trainers + move - state.athlete.economy.cashCents - collectable(inc, state)), rate: sponsorCentsH(state) + audienceCentsH(inc) };
}

/** How a collection goal can actually be reached. When a Sport case almost never adds a missing model here
 * (under 1%, typically the last Epics), the earned-Cash commission leads and the case is described honestly. */
function collectionBrings(state: DeltaState, tier: ArchiveTier, p: TierPlan, caseLed = false): readonly [string, string] {
  const options = caseLed ? [] : commissionOptions(state, tier);
  const from = options.length ? dollars(commissionPrice(options[0]!)) : undefined;
  if (p.newChanceUnderOne || p.newChance === 0) {
    const caseEn = `tier ${tier} Sport cases rarely add one (under 1% a model you don't own)`;
    const caseRu = `спортивные кейсы уровня ${tier} почти не помогают (новая модель реже 1%)`;
    return from ? [`commission a chosen eligible model from ${from} · ${caseEn}`, `заказать выбранную доступную модель от ${from} · ${caseRu}`]
      : [caseEn, caseRu];
  }
  return [`tier ${tier} Sport case, ${p.price} PP: at least ${p.newChance}% a model you don't own · earned PP only` +
      (from ? ` · or commission a chosen eligible model from ${from}` : ''),
    `спортивный кейс уровня ${tier}, ${p.price} PP: новая модель с шансом не меньше ${p.newChance}% · только заработанные PP` +
      (from ? ` · или заказать выбранную доступную модель от ${from}` : '')];
}
