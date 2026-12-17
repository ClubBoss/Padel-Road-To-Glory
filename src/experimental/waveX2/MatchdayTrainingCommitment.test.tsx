import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { createArchiveCareer } from '../v10g/sportFirst';
import { startHomeProgram } from '../v10c/development';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { WaveX2Matchday } from './WaveX2Matchday';
import { nextMatch } from './waveX2Model';

const raw = createArchiveCareer(1000, 'sport-stable');
const state = { ...raw, athlete: { ...raw.athlete, economy: { ...raw.athlete.economy, ledgerVersion: 2 as const } } };
const noOp = () => {};
function html(saved: typeof state, extra: Partial<Parameters<typeof WaveX2Matchday>[0]> = {}) {
  return renderToStaticMarkup(<WaveX2Matchday playtest living liveOnly state={saved} intent={nextMatch(saved)}
    plan="balanced" ru={false} t={(en) => en} disabled={false} canPlayLive={false} pending={false}
    onSelectPlan={noOp} onPlay={noOp} onQuick={noOp} onStartLive={noOp} onCanonical={noOp}
    onDiscard={noOp} onRecover={noOp} onStartTour={noOp} onCancelTour={noOp} {...extra} />);
}

it('shows actual unfinished training on eligible Live and Quick setup without offering another action', () => {
  const saved = startHomeProgram(state,'agility') as typeof state;
  expect(saved.development?.home?.axis).toBe('agility');
  const before = structuredClone(saved);
  const live = html(saved);
  expect(live).toContain('Home drill · Agility ·');
  expect(live).toContain('Set preparation uses saved attributes. Unfinished training is not included.');
  expect(live).toContain('data-testid="wx-play-now"');
  const quick = html({ ...saved, cleared: FRONTIERS.length }, { ru: true, t: (_en,ru) => ru });
  expect(quick).toContain('Домашнее упражнение · Ловкость ·');
  expect(quick).toContain('Незавершённая тренировка не учитывается.');
  expect(quick).toContain('data-testid="wx-play-event"');
  expect(saved).toEqual(before);
});

it('does not turn idle training, invalid or non-V2 routes into invented commitments', () => {
  const saved = startHomeProgram(state,'agility') as typeof state;
  for (const result of [html(state), html(saved,{ intent:null }),html(saved,{liveOnly:false})]) {
    expect(result).not.toContain('data-testid="wx-match-training-commitment"');
  }
});

it('distinguishes manually paused drill from an already prepared set', () => {
  const saved = startHomeProgram(state,'agility') as typeof state;
  const home = saved.development!.home!;
  const paused = { ...saved, development: { ...saved.development!, home: { ...home, paused: true } } };
  expect(html(paused)).toContain('Home drill · Agility · Paused');
  const draft = { ...saved, draft: { plan:'balanced', rivalName:'Mia & Leo' } } as typeof state;
  expect(html(draft)).toContain('This set keeps its prepared attributes.');
  expect(html(draft)).toContain('Paused for match');
});

it('keeps a persisted Earth drill visible on Clubhouse Matchday without changing Play or adding training controls', () => {
  const live = html(state, {clubhouse:true, earthRemainingMs:28_100});
  expect(live).toContain('Endurance drill · 29s');
  expect(live).toContain('Unfinished training is not included.');
  expect(live).toContain('data-testid="wx-play-now"');
  const quick = html({...state, cleared:FRONTIERS.length}, {
    clubhouse:true, earthRemainingMs:28_100, ru:true, t:(_en, ru) => ru,
  });
  expect(quick).toContain('Тренировка выносливости · 29 с');
  expect(quick).toContain('data-testid="wx-play-event"');
  expect(live).not.toContain('data-testid="convergence-earth"');
});

it('reports the saved Earth drill as paused for an existing draft, not finished or credited', () => {
  const draft = { ...state, draft:{plan:'balanced', rivalName:'Mia & Leo'} } as typeof state;
  const live = html(draft, {clubhouse:true, earthRemainingMs:20_000});
  expect(live).toContain('Endurance drill · Paused for match');
  expect(live).toContain('This set keeps its prepared attributes.');
});

it('omits the Earth commitment when disabled, invalid, not positive or outside Clubhouse', () => {
  for (const opts of [
    {clubhouse:false, earthRemainingMs:20_000},
    {clubhouse:true, earthRemainingMs:0},
    {clubhouse:true, earthRemainingMs:20_000, disabled:true},
    {clubhouse:true, earthRemainingMs:20_000, intent:null},
  ]) {
    expect(html(state, opts)).not.toContain('Endurance drill');
  }
});
