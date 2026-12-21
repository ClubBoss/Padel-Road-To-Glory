import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { allocate, availableSp, creditSet, freshRpg, learnAngle, learnNetRush, type RpgState } from '../../lib/legacies/progression';
import { MemoryAuthority } from '../liveSettlement/authority';
import { CandidateCareer } from '../liveSettlement/candidateCareer';
import { CANDIDATE_SLOT, encodeCandidate, wrapCandidate } from '../liveSettlement/candidateSave';
import { preparedLiveSetup } from '../liveSettlement/deltaAdapter';
import { incExtension } from '../incrementalV02/extension';
import { createArchiveCareer } from '../v10g/sportFirst';
import { canPlayChampion, lockDeltaTactic, prepareDeltaMatch, settleDeltaMatch } from '../w19/deltaEngine';
import { LiveTechniqueChoice, liveTechniqueOption } from './LiveTechniqueChoice';
import { pointAllocationPreview } from '../waveX2/PointAllocationReview';
import { freshTalentBuildV1 } from './planner';
import { TalentWorkbench } from './TalentWorkbench';

const state = createArchiveCareer(1000, 'sport-stable');
const learned: RpgState = {...freshRpg(), xp: 70, sets: 6,
  ranks: {power: 0, agility: 1, control: 3, endurance: 0},
  learnedAngle: true, learnedNetRush: true};
const initialPlan = freshTalentBuildV1();
const markup = (rpg = learned, options: {careerMastery?: boolean; staminaCareer?: boolean; draft?: boolean; ru?: boolean; disabled?: boolean; train?: boolean; postCapWaterTraining?: boolean} = {}) =>
  renderToStaticMarkup(<TalentWorkbench rpg={rpg} delta={options.draft ? prepareDeltaMatch(state, false, 'balanced') : state}
    ru={options.ru ?? false} disabled={options.disabled ?? false} integratedRpg staminaCareer={options.staminaCareer} careerMastery={options.careerMastery}
    initialPlan={initialPlan} act={() => {}} onTrainAxis={options.train ? () => {} : undefined}
    postCapWaterTraining={options.postCapWaterTraining}/>);

describe('two permanent-technique choices, one existing live budget', () => {
  it('only shows the actionable comparison in the full Stamina challenger, separate from preview', () => {
    expect(markup(learned, {staminaCareer:true})).not.toContain('career-mastery-live-techniques');
    expect(markup(learned, {careerMastery:true})).not.toContain('career-mastery-live-techniques');
    const html = markup(learned, {careerMastery:true, staminaCareer:true});
    expect(html).toContain('career-mastery-live-techniques');
    expect(html).toContain('Preview layout');
    expect(html).not.toContain('t3-live-soft-angle-btn'); // a single place to change Live loadout
    expect(html).toMatch(/data-testid="career-mastery-technique-angle" data-status="ready-to-equip" data-tier="2"/);
    expect(html).toMatch(/data-testid="career-mastery-technique-rush" data-status="ready-to-equip" data-tier="1"/);
    expect(html).toContain('Manual shot choices are not replaced');
    expect(markup(learned, {careerMastery:true, staminaCareer:true, ru:true})).toContain('Очки развития');
  });

  it('renders only the existing authoritative technique nodes with the dedicated Alpha tree', () => {
    const mode = {careerMastery:true, staminaCareer:true};
    expect(markup(learned, mode)).not.toContain('rx-talent-branch-header');
    try {
      vi.stubGlobal('window', {location:{pathname:'/playtest', hostname:'127.0.0.1', search:'?closedAlpha1=1&career8=1&world7=1'}});
      const active = {...learned, activeAngle:true};
      const alpha = markup(active, mode);
      expect(alpha).toContain('rx-talent-branch-header');
      expect(alpha.match(/data-talent-primitive="node"/g)).toHaveLength(2);
      expect(alpha).toMatch(/career-mastery-technique-angle" data-status="equipped" data-tier="2"/);
      expect(alpha).toContain('Soft Angle');
      expect(markup(active, {...mode,draft:true})).toMatch(/data-testid="career-mastery-technique-angle-action"[^>]*disabled=""/);
      expect(markup(active, {...mode,ru:true})).toContain('Воздух · Ловкость 1');
      const rookie = {...freshRpg(), xp:10, sets:1};
      expect(markup(rookie,mode)).toContain('career-mastery-technique-rush-review-agility');
    } finally { vi.unstubAllGlobals(); }
  });

  it('does not count gear, copy preview SP or allow edits to a frozen set', () => {
    const rookie = {...freshRpg(), xp:50, sets:1};
    expect(liveTechniqueOption(rookie, 'rush')).toMatchObject({status:'locked', rank:0, tier:0});
    expect(liveTechniqueOption({...rookie, ranks:{...rookie.ranks, agility:1}}, 'rush'))
      .toMatchObject({status:'ready-to-learn', action:{type:'learn-net-rush'}});
    const prepared = markup(learned, {careerMastery:true, staminaCareer:true, draft:true});
    expect(prepared).toMatch(/data-testid="career-mastery-technique-angle-action"[^>]*disabled=""/);
    expect(prepared).toMatch(/data-testid="career-mastery-technique-rush-action"[^>]*disabled=""/);
    expect(prepared).toContain('The prepared set keeps its original loadout');
    const explicitTour = renderToStaticMarkup(<LiveTechniqueChoice rpg={learned} frozen={false} disabled ru={false} act={() => {}}/>);
    expect(explicitTour).toMatch(/data-testid="career-mastery-technique-rush-action"[^>]*disabled=""/);
  });

  it('does not advise a capped build into a state where neither technique can be equipped', () => {
    const mode = { careerMastery: true, staminaCareer: true, train: true };
    const capped = {...freshRpg(), xp: 160, sets: 16, ranks: {...freshRpg().ranks, control: 7}, learnedAngle: true, activeAngle: true};
    const html = markup(capped, mode);
    expect(html).not.toContain('Unequip Soft Angle to free a point');
    expect(html).toContain('neither technique could be equipped');
    expect(markup(capped, {...mode, ru: true})).toContain('ни один приём нельзя будет оснастить');
  });

  it('routes the early Net Rush rank blocker to permanent Agility, not training', () => {
    const mode = { careerMastery: true, staminaCareer: true, train: true };
    const rookie = {...freshRpg(), xp: 10, sets: 1 };
    const html = markup(rookie, mode);
    expect(html).toContain('data-testid="career-mastery-technique-rush-review-agility"');
    expect(html).not.toContain('career-mastery-technique-rush-train-agility');
    expect(html).toContain('Review permanent Agility');
    expect(html).not.toContain('allocate-confirm');
    expect(html).not.toContain('data-testid="career-mastery-technique-angle-train-control"');
    expect(markup(rookie, {...mode, ru:true})).toContain('Вложение в Ловкость');
    const noSp = markup(allocate(rookie, 'power'), mode);
    expect(noSp).toContain('Earn a development point through career sets');
    expect(noSp).not.toContain('career-mastery-technique-rush-review-agility');
    expect(markup({...rookie,xp:160,ranks:{...rookie.ranks,power:8}}, mode)).toContain('has invested all its development points');
    expect(markup({...rookie,xp:20,ranks:{...rookie.ranks,control:1},learnedAngle:true,activeAngle:true}, mode))
      .toContain('Unequip Soft Angle to free a point');
    for (const h of [
      markup(freshRpg(), mode),
      markup(rookie, {...mode, draft:true}),
      markup(rookie, {...mode, disabled:true}),
      markup(rookie, {...mode, careerMastery:false}),
      markup(learned, mode),
      markup({...learned, xp: 50, ranks: {...learned.ranks, power: 1}}, mode),
    ]) expect(h).not.toMatch(/data-testid="career-mastery-technique-(?:angle-review|angle-train|rush-review)-/);
  });

  it('takes ordinary locked Soft Angle to permanent Control, not a base drill', () => {
    const mode = { careerMastery:true, staminaCareer:true, train:true, postCapWaterTraining:true };
    const rookie = { ...freshRpg(), xp:12, sets:1 };
    const contents = markup(rookie, mode);
    expect(contents).toContain('career-mastery-technique-angle-review-control');
    expect(contents).toContain('Review permanent Control');
    expect(contents).toContain('Home and Coach train your base Control, not the rank Soft Angle needs.');
    expect(contents).not.toMatch(/career-mastery-technique-angle-train-control|Water training can earn|allocate-confirm/);
    expect(markup(rookie, {...mode,ru:true})).toContain('Вложение в Контроль');
    const quote = pointAllocationPreview(rookie, state, 'control');
    expect(quote).toMatchObject({rankBefore:0,rankAfter:1,remaining:0,angleAfter:'learn-no-point'});
    expect(liveTechniqueOption(allocate(rookie,'control'),'angle').status).toBe('ready-to-learn');
    expect(liveTechniqueOption(learnAngle(allocate(rookie,'control')),'angle').status).toBe('needs-point');
  });

  it('explains empty budgets and the separate capped Water route without showing a false action', () => {
    const mode = { careerMastery:true, staminaCareer:true, train:true };
    const empty = allocate({...freshRpg(),xp:12,sets:1},'power');
    const noPoint = markup(empty, mode);
    expect(noPoint).toContain('Earn a development point through career sets to invest in Control.');
    expect(noPoint).not.toMatch(/career-mastery-technique-angle-review-control|career-mastery-technique-angle-train-control/);
    const capped = {...empty,xp:160,ranks:{...empty.ranks,power:8}};
    expect(markup(capped, mode)).toContain('The points in this build are already invested. You can still play without Soft Angle.');
    expect(markup(capped, mode)).not.toContain('Water training can earn');
    const optedIn = markup(capped, {...mode,postCapWaterTraining:true});
    expect(optedIn).toContain('Water training can earn permanent Control at the level cap');
    expect(optedIn).toContain('Equipping still needs a free point');
    expect(optedIn).not.toMatch(/career-mastery-technique-angle-review-control|career-mastery-technique-angle-train-control/);
  });

  it('passes real authority actions and freezes different authentic inputs without buying or spending twice', async () => {
    // Same deterministic engineering route as the base post-Crown Live contract:
    // all titles and XP credit earned through engine settlement, no personal save.
    const extension = incExtension('phase2-200', 2);
    const base = wrapCandidate(createArchiveCareer(1796800400000, 'sport-stable'));
    const start = extension.prepareInitial!(base).delta;
    let delta = {...start, athlete:{...start.athlete, axes:{power:23, agility:24, control:25}}};
    let rpg = freshRpg();
    for (let i = 0; i < 24 && delta.cleared < 4; i++) {
      const next = settleDeltaMatch(lockDeltaTactic(prepareDeltaMatch(delta, canPlayChampion(delta), 'balanced'), 'balanced'), 'balanced');
      rpg = creditSet(rpg, {id:'quick:' + next.matchSeq, won:next.wins > delta.wins});
      delta =next;
    }
    expect(delta.titles).toBe(4);
    for (const axis of ['control','control','control','agility'] as const) rpg = allocate(rpg, axis);
    while (availableSp(rpg) > 1) rpg = allocate(rpg, 'power');
    rpg = learnNetRush(learnAngle(rpg));
    expect(availableSp(rpg)).toBe(1);
    const baseSave = extension.reconcile({...wrapCandidate(delta), rpg});
    const game = async (save = baseSave) => {
      const authority = new MemoryAuthority();
      await authority.adopt(CANDIDATE_SLOT, encodeCandidate(save));
      return new CandidateCareer(authority, true, true, extension, true, false,
        {integratedRpgV1:true, integratedDepthPilot:true, staminaCareer:true});
    };
    const c = await game();
    const prepare = async (save: typeof baseSave) => {
      const disposable = await game(save);
      const open = await disposable.open();
      expect(await disposable.write(open,{type:'prepare',postCrownLive:true,courtSideV1:'left',
        args:[false,'patient_defense',undefined,false,'Bruno & Alba']})).toBe('applied');
      const draft = await disposable.open();
      return preparedLiveSetup(draft.save.delta,draft.save.rpg);
    };
    const initial = await c.open();
    const angle = liveTechniqueOption(initial.save.rpg!, 'angle').action!;
    expect(await c.write(initial, angle)).toBe('applied');
    const water = await c.open();
    expect(availableSp(water.save.rpg!)).toBe(0);
    expect(liveTechniqueOption(water.save.rpg!, 'rush').status).toBe('needs-point');
    expect(await prepare(water.save)).toMatchObject({staminaCareerV1:1, progression:{angle:true, mastery:{angle:2}}});
    expect(await c.write(water, liveTechniqueOption(water.save.rpg!, 'angle').action!)).toBe('applied');
    const released = await c.open();
    expect(released.save.rpg?.learnedAngle).toBe(true);
    expect(availableSp(released.save.rpg!)).toBe(1);
    expect(await c.write(released, liveTechniqueOption(released.save.rpg!, 'rush').action!)).toBe('applied');
    const air = await c.open();
    expect((await prepare(air.save))?.progression).toMatchObject({angle:false, tendency:'net_attacker'});
    expect(air.save.delta).toEqual(initial.save.delta);
    expect(availableSp(air.save.rpg!)).toBe(0);
  });
});


it('puts the named ordinary Live return next to the existing choices even while both techniques are unequipped', () => {
  const html = renderToStaticMarkup(<TalentWorkbench rpg={learned} delta={state} ru={false} disabled={false}
    integratedRpg staminaCareer careerMastery initialPlan={initialPlan} act={() => {}}
    ordinaryTechniqueReturn={{rival:'Mia & Leo',open:() => {}}}/>);
  expect(html).toContain('Back to Live preparation vs Mia &amp; Leo');
  expect(html.indexOf('wx-technique-return')).toBeLessThan(html.indexOf('career-mastery-live-techniques'));
  expect(markup(learned,{staminaCareer:true,careerMastery:true})).not.toContain('wx-technique-return');
});
