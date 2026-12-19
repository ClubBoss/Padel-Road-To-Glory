import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { incExtension } from '../incrementalV02/extension';
import { wrapCandidate } from '../liveSettlement/candidateSave';
import { developmentMatchMode } from './developmentMatchReturn';
import { developmentPreparationTarget, sameOrdinaryLivePreparation } from './rematchPreparation';
import { matchIntent } from './waveX2Model';
import { createArchiveCareer } from '../v10g/sportFirst';
import { canPlayChampion, lockDeltaTactic, prepareDeltaMatch, settleDeltaMatch } from '../w19/deltaEngine';
import { LegacyPier, earnedSchoolChapter, type TideActions } from './LegacyPier';

const noop = () => {};
const actions: TideActions = { onTrain: noop, onMatch: noop, canMatch: true, trainingActive: false,
  onSchoolTrain: noop, onSchoolMatch: noop, canSchoolMatch: () => true };
it('renders no entry or chapter beyond the current club until genuine title settlement', () => {
  let state = createArchiveCareer(1797000000000, 'sport-stable');
  const before = renderToStaticMarkup(<LegacyPier state={state} ru tideActions={actions}/>);
  expect(before).not.toContain('data-testid="school-match"');
  expect(before).not.toContain('data-testid="school-chapter"');
  for (let i=0;i<50 && state.cleared===0;i++) {
    const draft = prepareDeltaMatch(state, canPlayChampion(state), 'balanced');
    state = settleDeltaMatch(lockDeltaTactic(draft,'balanced'), 'balanced');
  }
  expect(state.cleared).toBe(1);
  const snapshot = JSON.stringify(state);
  const after = renderToStaticMarkup(<LegacyPier state={state} ru tideActions={actions}/>);
  expect(after).toContain('София');
  expect(after).toContain('Тренировать ловкость');
  expect(after).toContain('Lina &amp; Hugo');
  expect(after).not.toContain('data-testid="school-chapter"');
  const blocked = renderToStaticMarkup(<LegacyPier state={state} ru tideActions={{...actions, canSchoolMatch: () => false, onOpenMatchday: noop}}/>);
  expect(blocked).toMatch(/data-testid="school-match" disabled/);
  expect(blocked).toContain("Сет сейчас недоступен");
  expect(blocked).toContain('data-testid="school-open-matchday"');
  expect(after).not.toContain('data-testid="school-open-matchday"');
  expect(JSON.stringify(state)).toBe(snapshot);
});

it('keeps school progression and copy aligned across all four stages without granting earned content on preview', () => {
  // This is a presentation fixture, not a career traversal or title proof.
  const seed = createArchiveCareer(1797000000000, 'sport-stable');
  const stages = [
    ['Прилив','Тренировать контроль'],
    ['Поток','Тренировать ловкость'],
    ['Горн','Тренировать силу'],
    ['Опора','Развить выносливость'],
  ] as const;
  stages.forEach(([school, drill], cleared) => {
    const state = {...seed, cleared};
    const html = renderToStaticMarkup(<LegacyPier state={state} ru tideActions={actions}/>);
    expect(html).toContain(`data-school="${cleared}"`);
    expect(html).toContain(school);
    expect(html).toContain(drill);
    if (cleared) {
      expect(html).toContain('data-testid="school-match"');
      expect(html).not.toContain('data-testid="school-chapter"');
    }
    expect(html).not.toContain('data-testid="school-open-matchday"');
  });
});

it('offers no Tide payoff before its title and gives a safe route for a blocked Tide match', () => {
  const state = createArchiveCareer(1797000000000, 'sport-stable');
  const html = renderToStaticMarkup(<LegacyPier state={state} ru={false} premiumStory tideActions={{...actions,
    canMatch: false, onOpenMatchday: noop, onOpenChapter: noop}}/>);
  expect(html).toContain('This set isn’t available now.');
  expect(html).toContain('data-testid="school-open-matchday"');
  expect(html).not.toContain('data-testid="tide-journal-payoff"');
});

it('offers the retained-set route instead of inaccessible training at Tide and Slipstream', () => {
  let state = createArchiveCareer(1797000000000, 'sport-stable');
  for (const school of [0, 1]) {
    while (state.cleared < school && state.matchSeq < 50) {
      const draft = prepareDeltaMatch(state, canPlayChampion(state), 'balanced');
      state = settleDeltaMatch(lockDeltaTactic(draft, 'balanced'), 'balanced');
    }
    expect(state.cleared).toBe(school);
    const prepared = prepareDeltaMatch(state, false, 'balanced');
    expect(prepared.draft).not.toBeNull();
    const schoolActions = { ...actions, truthfulDraft: true, canMatch: false, canSchoolMatch: () => false, onOpenMatchday: noop };
    const train = school === 0 ? 'tide-train' : 'school-train';
    const match = school === 0 ? 'tide-match' : 'school-match';
    const open = renderToStaticMarkup(<LegacyPier state={state} ru={false} premiumStory tideActions={schoolActions} />);
    expect(open).toContain(`data-testid="${train}"`);
    expect(open).not.toContain('data-testid="school-retained-set"');
    for (const ru of [false, true]) {
      const retained = renderToStaticMarkup(<LegacyPier state={prepared} ru={ru} premiumStory tideActions={schoolActions} />);
      expect(retained).toContain(ru ? 'Заверши или отмени сет, чтобы тренироваться.' : 'Finish or cancel this set before training.');
      expect(retained.match(/data-testid="school-open-matchday"/g)).toHaveLength(1);
      expect(retained).not.toContain(`data-testid="${train}"`);
      expect(retained).not.toContain(`data-testid="${match}"`);
    }
    const legacy = renderToStaticMarkup(<LegacyPier state={prepared} ru={false} premiumStory tideActions={{ ...schoolActions, truthfulDraft: false }} />);
    expect(legacy).toContain(`data-testid="${train}"`);
    expect(legacy).not.toContain('data-testid="school-retained-set"');
  }
});

it('describes an active training visit instead of promising a new school exercise', () => {
  // Presentation state: active program details come from the career controller.
  const state = { ...createArchiveCareer(1797000000000, 'sport-stable'), cleared: 1 };
  for (const ru of [false, true]) {
    const html = renderToStaticMarkup(<LegacyPier state={state} ru={ru}
      tideActions={{ ...actions, trainingActive: true }} />);
    expect(html).toContain(ru ? 'К тренировке' : 'View training');
    expect(html).not.toContain(ru ? 'Тренировать ловкость' : 'Train Agility');
  }
});

it('uses the same restored earned chapter at the school as in the Living Career journal', () => {
  // Presentation fixture for an already-earned Regional title, not a playthrough.
  const state = { ...createArchiveCareer(1797000000000, 'sport-stable'), cleared: 2, wins: 6, matchSeq: 8 };
  expect(earnedSchoolChapter(state, 1, false, false)?.text).not.toContain('is her namesake');
  expect(earnedSchoolChapter(state, 1, false, true)?.text).toContain('is her namesake');
  expect(earnedSchoolChapter(state, 2, false, true)).toBeUndefined();
});

it('does not route Bedrock players to unrelated training when Endurance training is unavailable', () => {
  // Presentation fixture for eligible Bedrock, not earned career proof.
  const state = { ...createArchiveCareer(1797000000000, 'sport-stable'), cleared: 3 };
  for (const ru of [false, true]) {
    const html = renderToStaticMarkup(<LegacyPier state={state} ru={ru}
      tideActions={{ ...actions, enduranceTrainingAvailable: false }} />);
    expect(html).not.toContain('data-testid="school-train"');
    expect(html).toContain(ru ? 'Тренировка выносливости недоступна.' : 'Endurance training is unavailable.');
    expect(html).toContain('data-testid="school-match"');
    const active = renderToStaticMarkup(<LegacyPier state={state} ru={ru}
      tideActions={{ ...actions, enduranceTrainingAvailable: false, trainingActive: true }} />);
    expect(active).toContain(ru ? 'К тренировке' : 'View training');
    expect(active).toContain('data-testid="school-train"');
  }
});

it('keeps the optional Kiln bench scene behind the opt-in and the earned Regional title', () => {
  const seed = createArchiveCareer(1797000000000, 'sport-stable');
  const unlocked = { ...seed, wins: 6, matchSeq: 8, cleared: 2 }; // Presentation fixture, not an earned journey.
  const withJournal = { ...actions, onOpenChapter: noop };
  for (const ru of [false, true]) {
    const render = (state: typeof seed, careerNotes = true) => renderToStaticMarkup(
      <LegacyPier state={state} ru={ru} tideActions={withJournal} restoredCanon careerNotes={careerNotes}/>);
    expect(render(seed)).not.toContain('kiln-bench-note');
    expect(render(unlocked, false)).not.toContain('kiln-bench-note');
    const html = render(unlocked);
    expect(html).toContain('data-testid="kiln-bench-note"');
    expect(html).toContain(ru ? 'У скамейки с Лукасом' : 'At the bench with Lucas');
    expect(html).toContain('data-testid="kiln-notes-journal"');
    expect(html).toContain('data-testid="school-match"');
    expect(html.indexOf('data-testid="school-match"')).toBeLessThan(html.indexOf('data-testid="kiln-bench-note"'));
    expect(html).toContain('<details data-testid="kiln-bench-note">');
  }
});

it('continues the optional bench visit at Bedrock only after the Masters title, with a truthful current match handoff', () => {
  const seed = createArchiveCareer(1797000000000, 'sport-stable');
  const masters = { ...seed, wins: 8, matchSeq: 12, cleared: 3 };
  const permitted = { ...actions, onOpenChapter: noop };
  for (const ru of [false, true]) {
    const render = (state: typeof seed, tideActions = permitted, careerNotes = true) =>
      renderToStaticMarkup(<LegacyPier state={state} ru={ru} restoredCanon careerNotes={careerNotes} tideActions={tideActions} />);
    const kiln = render({ ...masters, cleared: 2 });
    expect(kiln).toContain('data-testid="kiln-notes-prep"');
    expect(kiln).not.toContain('data-testid="bedrock-bench-note"');
    const bedrock = render(masters);
    expect(bedrock).toContain('<details data-testid="bedrock-bench-note">');
    expect(bedrock).toContain(ru ? 'У скамейки с Марко' : 'At the bench with Marco');
    expect(bedrock).toContain('data-testid="bedrock-notes-journal"');
    expect(bedrock).toContain('data-testid="bedrock-notes-prep"');
    expect(bedrock).toContain(ru ? 'Подготовка: Bruno &amp; Alba' : 'Prepare: Bruno &amp; Alba');
    expect(render(masters, {...permitted, canSchoolMatch: () => false})).not.toContain('data-testid="bedrock-notes-prep"');
    const finished = render({ ...masters, cleared: 4 });
    expect(finished).toContain('data-testid="bedrock-notes-journal"');
    expect(finished).not.toContain('data-testid="bedrock-notes-prep"');
    expect(render(masters, permitted, false)).not.toContain('data-testid="bedrock-bench-note"');
    const draft = prepareDeltaMatch(masters, false, 'balanced');
    expect(draft.draft).not.toBeNull();
    expect(render(draft)).not.toContain('data-testid="bedrock-bench-note"');
  }
});

it('blocks school training during a pending route and uses the existing same-decision training return', () => {
  const state = createArchiveCareer(1797000000000, 'sport-stable');
  const blocked = renderToStaticMarkup(<LegacyPier state={state} ru={false}
    tideActions={{ ...actions, trainingBlocked: true }} />);
  expect(blocked).toContain('data-testid="tide-train" type="button" disabled=""');
  const view = readFileSync(new URL('./WaveX2CareerView.tsx', import.meta.url), 'utf8');
  const entry = view.slice(view.indexOf('const openEarnedSchoolTraining'), view.indexOf('const openEarnedSchoolTraining') + 1050);
  expect(entry).toContain('if (!mayNavigateJournal || state.draft || state.tour?.active) return');
  expect(entry).toContain('setTrainingFocusRequest({ axis: schoolAxis, keyboard })');
  expect(entry).not.toMatch(/setChoice\(|rememberPreparation\(|onDevelop\(/);
  // Keep the generic school/development return, except when the dedicated
  // Crown Live control already owns this exact prepared decision.
  expect(view).toMatch(/developmentMatch=\{clubhouseV2\s*&&\s*!trainingTarget\?\.arenaEvent\s*&&\s*!exactCrownTrainingReturn\s*\?\s*developmentMatch\s*:\s*undefined\}/);
  expect(view).toMatch(/const exactCrownTrainingReturn\s*=\s*crownMasteryMatchday\s*&&\s*preparedDevelopment\s*&&\s*Boolean\(earthMatchTarget\s*&&\s*sameOrdinaryLivePreparation\(earthMatchTarget,\s*preparation\)\)\s*&&\s*tab\s*===\s*'athlete'\s*&&\s*athleteTab\s*===\s*'training'/);
  expect(view).toMatch(/const trainingMatch\s*=\s*receipt\s*&&\s*!exactCrownTrainingReturn\s*\?\s*developmentMatch\s*:\s*undefined/);
});

it('distinguishes the saved Quick decision from the exact Crown Live training return', () => {
  const initial=incExtension('phase2-200',2).prepareInitial!(wrapCandidate(createArchiveCareer(1797000000000,'sport-stable'))).delta;
  const state={...initial,cleared:4,matchSeq:26};
  const intent=matchIntent(state,{kind:'ordinary',name:'Bruno & Alba'},true);
  expect(intent?.postCrownOrdinaryLive).toBe(true); // Admission is not the selected mode.
  expect(developmentMatchMode(state,intent,{clubhouseV2:true,recovery:false})).toBe('quick');
  const quick=developmentPreparationTarget(state,intent!,'quick','net_pressure',undefined,true)!;
  const live=developmentPreparationTarget(state,intent!,'live','net_pressure','right',true)!;
  expect(quick.development).toBe('quick');
  expect(live.development).toBe('live');
  expect(sameOrdinaryLivePreparation(live,quick)).toBe(false);
  expect(sameOrdinaryLivePreparation(live,{...live,side:'left'})).toBe(false);
  expect(sameOrdinaryLivePreparation(live,live)).toBe(true);
});
