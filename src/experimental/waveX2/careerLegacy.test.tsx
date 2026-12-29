import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ARCHIVE_MODELS, type ArchiveCase, type ArchiveLoadout } from '../bplus/archive';
import { activeAlphaOutfitStyle } from '../bplus/alphaOutfits';
import { masteryChest,masteryCopies,masteryLevel } from '../bplus/equipmentMastery';
import { freshRpg, LONG_ATHLETE_THRESHOLDS, type RpgState } from '../../lib/legacies/progression';
import { freshInc, INC_VERSION_V2, type IncState } from '../incrementalV02/state';
import { createArchiveCareer } from '../v10g/sportFirst';
import { deltaFrontier, switchDeltaPartner, type DeltaState } from '../w19/deltaEngine';
import { matchIntent } from './waveX2Model';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { CareerHorizonCard } from './CareerHorizonCard';
import { careerHorizon } from './careerHorizonPlan';
import { ATHLETE_RANKS, athleteRank, careerPhase, careerStory, eliteCasesLeft, gearAspiration, legacyRecords, nextPartnerToDevelop, partnerStep } from './careerLegacy';
import { readReturnSnapshot, returnLines, returnSnapshot, returnSnapshotKey } from './returnSummary';
import { getPartnerGrowth } from '../../core/progression/partnerGrowth';
import { ELITE_CASE_CAP } from '../v10d/career';
import { TrophyShelf } from './TrophyShelf';

const t = (en: string) => en;
const rpgAt = (level: number, extra: Partial<RpgState> = {}): RpgState =>
  ({ ...freshRpg(), xp: level ? LONG_ATHLETE_THRESHOLDS[level - 1]! : 0, athleteDevelopmentV1: 3, ...extra });
const pairs = FRONTIERS.flatMap(frontier => [...frontier.ordinaryRivals, frontier.champion].map(rival => rival.name));

/**
 * Synthetic careers for evidence only: the shape a save has after N sets. They are never written to a
 * save; they show what the horizon offers at each stage.
 */
function career(sets: number, opts: { cleared: number; medals?: number; mastery?: number; tours?: number; elite?: number;
  owned?: number; tier?: number; defences?: number; rivalWins?: (name: string, i: number) => [number, number] }) {
  const base = createArchiveCareer(1000, 'sport-stable');
  const rivals = Object.fromEntries(pairs.slice(0, Math.min(pairs.length, (opts.cleared + 1) * 3)).map((name, i) => {
    const [played, won] = opts.rivalWins?.(name, i) ?? (sets === 0 ? [0, 0] : [Math.max(1, Math.round(sets / 12)), Math.max(1, Math.round(sets / 20))]);
    return [name, { played, won }];
  }));
  const events = ['glass', 'overhead', 'precision'] as const;
  const state: DeltaState = {
    ...base, matchSeq: sets, wins: Math.round(sets * .6), cleared: opts.cleared, titles: opts.cleared,
    arenaMedals: events.slice(0, opts.medals ?? 0), arenaMastery: events.slice(0, opts.mastery ?? 0),
    tour: opts.tours !== undefined ? { completed: { styles: opts.tours, mastery: 0 }, eliteCompleted: { styles: opts.elite ?? 0, mastery: 0 } } : undefined,
    world: { ...base.world!, version: 1, importedSets: 0, series: { won: 0, lost: 0 }, rivals },
    archive: base.archive && { ...base.archive, owned: ARCHIVE_MODELS.slice(0, opts.owned ?? 2).map(model => model.id) },
    athlete: { ...base.athlete, story: { ...base.athlete.story, pairHistory: { [base.athlete.selectedPartnerId]: { played: sets, wins: Math.round(sets * .6), sessions: 0 } } } },
  };
  const inc: IncState = { ...freshInc(state, 'phase2-200', undefined, INC_VERSION_V2), tier: opts.tier ?? 0,
    ...(opts.defences ? { reputation: { repeatTitles: opts.defences } } : {}) };
  return { state, inc };
}

const STAGES = {
  fresh: { sets: 0, rpg: rpgAt(0), ...career(0, { cleared: 0, owned: 0 }) },
  intermediate: { sets: 30, rpg: rpgAt(10), ...career(30, { cleared: 2, owned: 14 }) },
  crown: { sets: 80, rpg: rpgAt(40), ...career(80, { cleared: 4, medals: 1, owned: 40, tier: 2 }) },
  advanced: { sets: 250, rpg: rpgAt(82), ...career(250, { cleared: 4, medals: 3, mastery: 2, tours: 6, elite: 1, owned: 70, tier: 4, defences: 12 }) },
  thousand: { sets: 1000, rpg: rpgAt(100), ...career(1000, { cleared: 4, medals: 3, mastery: 3, tours: 40, elite: 18, owned: ARCHIVE_MODELS.length, tier: 7, defences: 60,
    rivalWins: (_name, i) => [80, i === 2 || i === 9 ? 30 : 50] }) },
};

describe('career phases and the long horizon (200–1000 sets)', () => {
  it('gives fresh, intermediate, Crown, advanced and 1000-set careers distinct phases and open goals', () => {
    const phases = Object.values(STAGES).map(stage => careerPhase(stage.state, stage.rpg));
    expect(phases).toEqual(['early', 'intermediate', 'champion', 'legendary', 'legendary']);
    for (const [name, stage] of Object.entries(STAGES)) {
      const goals = careerHorizon(stage.state, stage.rpg, stage.inc);
      expect(goals.length, name).toBeGreaterThan(0);
      expect(goals.every(goal => goal.have < goal.need), name).toBe(true);
    }
  });

  it('keeps meaningful goals after the last skill point and after level 100', () => {
    // After the last title (or Arena reset), the next playable goal is
    // qualification, not an event that is not selectable. Once qualified,
    // the same future mastery and tour goals must still be present.
    const blockedAdvanced = careerHorizon(STAGES.advanced.state, STAGES.advanced.rpg, STAGES.advanced.inc);
    expect(blockedAdvanced[0]).toMatchObject({ id: 'arena-entry', route: 'match', have: 0, need: 2 });
    const advanced = careerHorizon({ ...STAGES.advanced.state, localWins: 2 }, STAGES.advanced.rpg, STAGES.advanced.inc).map(goal => goal.id);
    expect(advanced).not.toContain('athlete-point');
    expect(advanced).toEqual(expect.arrayContaining(['legacy-rank-90', 'arena-mastery-precision', 'legacy-tour-mastery']));
    const blockedThousand = careerHorizon(STAGES.thousand.state, STAGES.thousand.rpg, STAGES.thousand.inc);
    expect(blockedThousand[0]).toMatchObject({ id: 'arena-entry', route: 'match', have: 0, need: 2 });
    const thousand = careerHorizon({ ...STAGES.thousand.state, localWins: 2 }, STAGES.thousand.rpg, STAGES.thousand.inc).map(goal => goal.id);
    expect(thousand.some(id => id.startsWith('legacy-rank'))).toBe(false);
    expect(thousand).toEqual(expect.arrayContaining(['legacy-turn-rivalry', 'legacy-tour-mastery']));
    // No counter-only goals remain: partner sets and title defences are story and reputation, not objectives.
    expect(thousand.some(id => /partner-\d|defences/.test(id))).toBe(false);
  });

  it('names ranks only from Athlete level, the single progression authority', () => {
    expect(athleteRank(rpgAt(44)).current?.name[0]).toBe('Tour professional');
    expect(athleteRank(rpgAt(45)).current?.name[0]).toBe('Established champion');
    expect(athleteRank(rpgAt(100))).toMatchObject({ level: 100, next: undefined });
    // Without Long Athlete the ranks stop with the legacy levels.
    expect(athleteRank({ ...freshRpg(), xp: 5000 })).toMatchObject({ level: 8, next: undefined });
    expect(ATHLETE_RANKS.map(rank => rank.level)).toEqual([1, 8, 12, 25, 45, 60, 75, 90, 100]);
  });

  it('turns each finished tour into the next named tour, then elite counts', () => {
    const at = (tour: NonNullable<DeltaState['tour']>) => legacyRecords({ ...career(300, { cleared: 4, medals: 3 }).state, tour }, rpgAt(60), undefined)
      .find(record => record.family === 'tours')?.id;
    const c = (styles: number, mastery: number, es = 0, em = 0) => ({ completed: { styles, mastery }, eliteCompleted: { styles: es, mastery: em } });
    expect([at(c(0, 0)), at(c(1, 0)), at(c(1, 0, 1)), at(c(1, 1, 1)), at(c(1, 1, 1, 1)), at(c(9, 9, 3, 1))])
      .toEqual(['tour-styles', 'elite-styles', 'tour-mastery', 'elite-mastery', 'elite-3', 'elite-10']);
    expect(at(c(9, 9, 30, 30))).toBeUndefined();
  });

  it('names a concrete gear aim and the next partner rank from the rules settlement uses', () => {
    const { state } = career(16, { cleared: 1, owned: 0 });
    const aim = legacyRecords(state, rpgAt(8), undefined).find(record => record.family === 'collection')!;
    expect(aim.title[0]).toMatch(/^Collection aim: (Common|Rare|Epic) (racket|shoes|jersey|shorts|overgrip|wristband), tier [12]$/);
    expect(aim.route).toBe('gear');
    const partner = legacyRecords(state, rpgAt(8), undefined).find(record => record.family === 'partners')!;
    expect(partner.title[0]).toMatch(/^Mateo: become a /);
    // The exact bonus getPartnerGrowth adds at that rank: Mateo's first rank is +1 Power.
    expect(partner.brings?.[0]).toBe('+1 Power for Mateo in every set together');
  });

  it('after a complete partnership, develops the next partner already played with, with their real bonus', () => {
    const { state } = career(40, { cleared: 2 });
    const mateo = state.athlete.selectedPartnerId;
    const done = { ...state, athlete: { ...state.athlete, partnerChemistry: { ...state.athlete.partnerChemistry, [mateo]: 100 } } };
    expect(getPartnerGrowth(done.athlete, mateo).rank).toBe(4);
    // Sofia was never played with, so the existing switch would refuse her: no goal.
    expect(legacyRecords(done, rpgAt(20), undefined).some(record => record.family === 'partners')).toBe(false);
    const sofia = { ...done, athlete: { ...done.athlete, partnerChemistry: { ...done.athlete.partnerChemistry, partner_sofia: 60 },
      story: { ...done.athlete.story, pairHistory: { ...done.athlete.story.pairHistory, partner_sofia: { played: 3, wins: 1, sessions: 0 } } } } };
    expect(nextPartnerToDevelop(sofia)).toBe('partner_sofia');
    expect(switchDeltaPartner(sofia, 'partner_sofia').athlete.selectedPartnerId).toBe('partner_sofia');
    const goal = legacyRecords(sofia, rpgAt(20), undefined).find(record => record.family === 'partners')!;
    expect(goal).toMatchObject({ id: 'partner-partner_sofia-2', route: 'partner' });
    expect(goal.title[0]).toBe('Develop Sofia too: Trusted Duo (chemistry 60/68, sets 3/5, wins 1/2)');
    expect(goal.brings?.[0]).toBe('Mateo is a complete partnership. Sofia adds +1 Power, +1 Control at this rank: a second strong pair to choose from');
    expect(partnerStep(sofia, 'partner_sofia')).toMatchObject({ rank: 2, need: 75, have: 64 });
  });

  it('says how many earned elite cases the existing cap still allows', () => {
    const { state } = career(300, { cleared: 4, medals: 3, tours: 5, elite: 5 });
    const tour = { completed: { styles: 5, mastery: 5 }, eliteCompleted: { styles: 5, mastery: 4 } };
    const cases = (n: number) => Array.from({ length: n }, (_, i) => ({ kind: 'earned' as const, milestone: `milestone:elite:styles:${i + 1}` }));
    const at = (n: number) => legacyRecords({ ...state, tour, archive: { ...state.archive!, cases: cases(n) as never } }, rpgAt(60), undefined)
      .find(record => record.family === 'tours')!;
    expect(eliteCasesLeft({ ...state, archive: { ...state.archive!, cases: cases(4) as never } })).toBe(ELITE_CASE_CAP - 4);
    expect(at(4).brings?.[0]).toBe(`each elite tour won opens an earned equipment case (${ELITE_CASE_CAP - 4} of ${ELITE_CASE_CAP} left)`);
    expect(at(ELITE_CASE_CAP).brings?.[0]).toBe(`all ${ELITE_CASE_CAP} elite cases earned: more elite tours add only to your record`);
  });

  it('shows a partner rank-up when you return, but never for older snapshots or a different partner', () => {
    const { state, inc } = career(8, { cleared: 1 });
    const before = returnSnapshot('c', 0, state, rpgAt(5), inc);
    const mateo = state.athlete.selectedPartnerId;
    const grown = { ...state, athlete: { ...state.athlete, partnerChemistry: { ...state.athlete.partnerChemistry, [mateo]: 100 },
      story: { ...state.athlete.story, pairHistory: { [mateo]: { played: 20, wins: 12, sessions: 0 } } } } };
    const after = returnSnapshot('c', 1, grown, rpgAt(5), inc);
    expect(after.partnerRank).toBe(4);
    expect(returnLines(before, after).find(line => line.id === 'partner')?.en).toBe('Mateo and you are now a Championship Pair: stronger together on court');
    const { partner: _p, partnerRank: _r, ...old } = before;
    expect(returnLines(old, after).some(line => line.id === 'partner')).toBe(false);
    expect(returnLines({ ...before, partner: 'partner_sofia' }, after).some(line => line.id === 'partner')).toBe(false);
    const store = new Map<string, string>([[returnSnapshotKey('c'), JSON.stringify(old)]]);
    expect(readReturnSnapshot({ getItem: k => store.get(k) ?? null }, 'c')).toEqual(old);
  });

  it('treats the missing rare piece as collection only even when the common worn piece is Merge V and completes a useful outfit',()=>{
    const {state}=career(16,{cleared:0,owned:0});
    const common='1:jersey:common' as const, rare='1:jersey:rare' as const;
    const equipped:ArchiveLoadout={jersey:common,shoes:'1:shoes:rare',shorts:'1:shorts:rare',wristband:'1:wristband:common'};
    // Disposable projection fixture, not granted progression: one missing piece
    // of the eligible series, while the currently worn common is fully upgraded.
    const cases:ArchiveCase[]=Array.from({length:10},(_,i)=>({tier:1,seq:i+1,kind:'sport',draws:[{id:common,duplicate:true}],
      ppHalf:-24,cashCents:25,masteryChest:masteryChest(1,false,99)}));
    const candidate={...state,archive:{...state.archive!,equipmentMastery:1 as const,outfitStyles:1 as const,
      owned:ARCHIVE_MODELS.filter(model=>model.tier===1 && model.id!==rare).map(model=>model.id),equipped,cases}};
    expect(masteryLevel(masteryCopies(candidate.archive.cases).get(common)!)).toBe(5);
    expect(activeAlphaOutfitStyle(candidate.archive)?.id).toBe('movement');
    const before=JSON.stringify(candidate);
    expect(gearAspiration(candidate)?.id).toBe(rare);
    const goal=legacyRecords(candidate,undefined,undefined).find(record=>record.family==='collection')!;
    expect(goal.title[0]).toBe('Collection aim: Rare jersey, tier 1');
    expect(goal.brings?.[0]).toContain('no need to replace your current equipment');
    expect(goal.brings?.[0]).toContain('item upgrade levels and outfit fit');
    expect(goal.route).toBe('gear');
    expect(JSON.stringify(candidate)).toBe(before);
    const completed={...candidate,archive:{...candidate.archive,owned:[...candidate.archive.owned,rare]}};
    expect(gearAspiration(completed)).toBeUndefined(); // later, unopened case tiers must not become a target.
  });

  it('uses only selectable current ordinary rivals for goals, but retains earlier rivalry stories', () => {
    const {state} = career(80, {cleared: 4, rivalWins: (_name, i) => i === 0 ? [20, 1] : i === 9 ? [12, 2] : i === 10 ? [8, 5] : [5, 3]});
    const [current, other] = deltaFrontier(state).ordinaryRivals;
    expect(matchIntent(state, {kind:'ordinary',name:pairs[0]}, true)).toBeNull();
    expect(matchIntent(state, {kind:'ordinary',name:current.name}, true)?.ordinaryName).toBe(current.name);
    const rivalry = legacyRecords(state, undefined, undefined).find(record => record.family === 'rivals');
    expect(rivalry).toMatchObject({id:'turn-rivalry', have:2, need:11, route:'match', choice:{kind:'ordinary', name:current.name}});
    expect(rivalry?.title[0]).toContain(current.name);
    expect(rivalry?.title[0]).not.toContain(pairs[0]);
    expect(careerStory(state).toughest?.name).toBe(pairs[0]);
    const unbeaten = {...state, world:{...state.world!, rivals:{...state.world!.rivals,[other.name]:{played:3,won:0}}}};
    expect(legacyRecords(unbeaten, undefined, undefined).find(record=>record.family==='rivals')).toMatchObject({id:`beat-${other.name}`,have:0,need:1,route:'match',choice:{kind:'ordinary',name:other.name}});
    const noLosingCurrent = {...state,world:{...state.world!,rivals:{...state.world!.rivals,[current.name]:{played:12,won:8}}}};
    expect(legacyRecords(noLosingCurrent,undefined,undefined).some(record=>record.family==='rivals')).toBe(false);
  });

  it('tells a story only from recorded rivalries and partner sets', () => {
    const { state } = career(60, { cleared: 1, rivalWins: (_n, i) => i === 0 ? [13, 1] : i === 1 ? [9, 8] : [0, 0] });
    const story = careerStory(state);
    expect(story.toughest).toMatchObject({ name: pairs[0], won: 1, played: 13 });
    expect(story.best).toMatchObject({ name: pairs[1], won: 8 });
    expect(story.partner?.played).toBe(60);
  });

  it('renders phase, rank, story and legacy goals for the Crown and 1000-set careers', () => {
    const shelf = renderToStaticMarkup(<TrophyShelf state={STAGES.thousand.state} rpg={STAGES.thousand.rpg} inc={STAGES.thousand.inc} t={t} ru={false} />);
    expect(shelf).toContain('data-phase="legendary"');
    expect(shelf).toContain('Padel legend');
    expect(shelf).toContain('Toughest rivalry');
    const card = renderToStaticMarkup(<CareerHorizonCard goals={careerHorizon(STAGES.crown.state, STAGES.crown.rpg, STAGES.crown.inc)} routes={{}} t={t} ru={false} />);
    expect(card).toContain('data-testid="career-horizon-legacy"');
    const ru = renderToStaticMarkup(<TrophyShelf state={STAGES.crown.state} rpg={STAGES.crown.rpg} inc={STAGES.crown.inc} t={(_e, r) => r} ru />);
    expect(ru).toContain('Чемпион Короны');
  });
});
