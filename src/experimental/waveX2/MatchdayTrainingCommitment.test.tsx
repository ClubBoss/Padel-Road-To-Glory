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
