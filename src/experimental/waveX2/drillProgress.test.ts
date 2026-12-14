import { describe, expect, it } from 'vitest';
import { createArchiveCareer } from '../v10g/sportFirst';
import { advanceDevelopment, cancelHomeProgram, startCoach, startHomeProgram } from '../v10c/development';
import { completedDrill } from './drillProgress';

describe('contextual drill uses committed gains, not timer disappearance', () => {
  it('shows earned effort, then a permanent point only when it crosses a threshold', () => {
    const short = startHomeProgram(createArchiveCareer(0, 'sport-stable'), 'power');
    const ready = advanceDevelopment(short, 60_000, false);
    expect(completedDrill(short, ready)).toEqual({axis: 'power', gain: 0, effort: 12});
    const coach = startCoach(ready, 'power');
    const done = advanceDevelopment(coach, 30_000, false);
    expect(completedDrill(coach, done)).toEqual({axis:'power', gain:1, effort:24});
    expect(done.development!.effort.power).toBe(6);
  });
  it('does not issue a phantom receipt for cancelled, suspended or ambiguous sessions', () => {
    const home = startHomeProgram(createArchiveCareer(0, 'sport-stable'), 'control');
    expect(completedDrill(home, cancelHomeProgram(home))).toBeUndefined();
    expect(completedDrill(home, advanceDevelopment(home, 100_000, true))).toBeUndefined();
    const both = startCoach(home,'power');
    expect(completedDrill(both, advanceDevelopment(both, 90_000, false))).toBeUndefined();
  });
  it('reports only the actual permanent gain at the cap, no phantom carry', () => {
    const s = createArchiveCareer(0, 'sport-stable');
    s.athlete.axes.power = 29;
    s.development!.effort.power = 154;
    const training = startHomeProgram(s, 'power', true);
    const done = advanceDevelopment(training, 300_000, false);
    expect(done.athlete.axes.power).toBe(30);
    expect(done.development!.effort.power).toBe(0);
    expect(completedDrill(training, done)?.gain).toBe(1);
  });
});
