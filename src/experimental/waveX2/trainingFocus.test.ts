import { describe, expect, it } from 'vitest';
import { createArchiveCareer } from '../v10g/sportFirst';
import { startCoach, startHomeProgram } from '../v10c/development';
import { requestedTrainingAxis } from './trainingFocus';

const state = createArchiveCareer(1000, 'sport-stable');
describe('Clubhouse talent-to-training intent', () => {
  it('selects the requested axis on the existing training surface', () => {
    expect(requestedTrainingAxis({axis:'control',keyboard:false}, state, false)).toBe('control');
    expect(requestedTrainingAxis({axis:'agility',keyboard:true}, state, false)).toBe('agility');
    expect(requestedTrainingAxis({axis:'endurance',keyboard:false}, state, false)).toBe('endurance');
  });
  it('does not redirect or mutate an existing drill, coach session, or legacy training', () => {
    const home = startHomeProgram(state, 'power');
    const coached = startCoach(home, 'agility');
    const requested = {axis:'control',keyboard:false} as const;
    expect(requestedTrainingAxis(requested, home, false)).toBe('power');
    expect(requestedTrainingAxis(requested, coached, false)).toBe('agility');
    expect(requestedTrainingAxis(requested, {...state,training:{axis:'power',remainingMs:20}}, false)).toBe('power');
    expect(requestedTrainingAxis(requested, state, true)).toBe('endurance');
    expect(home.development?.home?.axis).toBe('power');
    expect(coached.development?.coach?.axis).toBe('agility');
  });
  it('treats the consumed request as absent, preserving manual choice; a fresh same-axis request works again', () => {
    const first = {axis:'control',keyboard:false} as const;
    expect(requestedTrainingAxis(first, state, false) ?? 'power').toBe('control');
    expect(requestedTrainingAxis(undefined, state, false) ?? 'agility').toBe('agility');
    expect(requestedTrainingAxis({...first}, state, false) ?? 'agility').toBe('control');
  });
});
