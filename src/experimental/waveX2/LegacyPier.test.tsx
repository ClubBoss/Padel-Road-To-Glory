import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { createArchiveCareer } from '../v10g/sportFirst';
import { canPlayChampion, lockDeltaTactic, prepareDeltaMatch, settleDeltaMatch } from '../w19/deltaEngine';
import { LegacyPier, type TideActions } from './LegacyPier';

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
