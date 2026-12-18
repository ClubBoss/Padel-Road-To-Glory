import { describe, expect, it } from 'vitest';
import { stageSetup } from '../livePractice/careerSetup';
import { physicalBuildsV1 } from '../livePractice/physicalV1';
import { buildRehearsalSetup, practiceBuildChoice, practiceRehearsal, PRACTICE_FEEDS } from '../livePractice/practiceRehearsal';
import { PracticePoint, RACKET_COORDINATION_V1, replayPoint } from '../livePractice/simulation';
import { BUILD_SITUATIONS, localTrainingFocusEnabled, buildPracticeHref, buildOtherChoice, readBuildChoice, writeBuildChoice, type BuildChoice } from './buildChoice';

const memory = () => { const m = new Map<string, string>(); return {
  getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) }; };

function play(feed: 'overhead' | 'glass', choice: BuildChoice) {
  const setup = buildRehearsalSetup(stageSetup('early').setup, choice);
  const p = new PracticePoint(PRACTICE_FEEDS[feed], undefined, setup.styles, physicalBuildsV1(setup), 'near', undefined, RACKET_COORDINATION_V1);
  let peak = 0;
  while (p.tick < 1800 && !p.result) {
    p.step(null);
    if (!p.events.some(e => e.kind === 'stroke' && e.actor === 'alex')) peak = Math.max(peak, Math.hypot(p.athletes[0]!.vx, p.athletes[0]!.vz));
  }
  const shot = p.events.find(e => e.kind === 'stroke' && e.actor === 'alex');
  if (!shot || shot.kind !== 'stroke') throw Error('no Alex stroke');
  expect(replayPoint(p.replayData()).events).toEqual(p.events);
  return { speed: shot.speed, peak, offGlass: shot.offGlass, action: shot.action };
}

describe('two fixed, equal-budget practice setups', () => {
  it('isolates shot and movement speed, not win or contact superiority', () => {
    const results = Object.fromEntries((['power', 'agility'] as const).map(c => [c, { overhead: play('overhead', c), glass: play('glass', c) }])) as
      Record<BuildChoice, Record<'overhead' | 'glass', ReturnType<typeof play>>>;
    // Power helps on the high ball (harder smash) and is not the better choice chasing the glass rebound.
    expect(results.power.overhead.action).toBe('smash');
    expect(results.power.overhead.speed).toBeGreaterThan(results.agility.overhead.speed);
    expect(results.agility.glass.peak).toBeGreaterThan(results.power.glass.peak);
    expect(results.power.glass.offGlass && results.agility.glass.offGlass).toBe(true);
    for (const choice of ['power', 'agility'] as const) {
      expect(BUILD_SITUATIONS[choice].helps).not.toBe(BUILD_SITUATIONS[choice].notBetter);
      expect(buildOtherChoice(buildOtherChoice(choice))).toBe(choice);
    }
  });

  it('links only to the exact admitted practice routes', () => {
    for (const choice of ['power', 'agility'] as const) for (const which of ['helps', 'notBetter'] as const) {
      const [path, search] = buildPracticeHref(choice, which, 'en').split('?');
      const q = new URLSearchParams(search);
      expect(practiceRehearsal(path!, q, false, 'early')).toBe(BUILD_SITUATIONS[choice][which]);
      expect(practiceBuildChoice(path!, q, false, 'early')).toBe(choice);
    }
  });

  it('keeps the chosen build as a scoped local preference and ignores foreign or malformed data', () => {
    const s = memory();
    expect(readBuildChoice('ns', 7, s)).toBeUndefined();
    expect(writeBuildChoice('ns', 7, 'power', s)).toBe(true);
    expect(readBuildChoice('ns', 7, s)).toBe('power');
    expect(readBuildChoice('ns', 8, s)).toBeUndefined();
    expect(readBuildChoice('other', 7, s)).toBeUndefined();
    s.setItem('ns:training-focus-v1', '{"version":1,"career":7,"choice":"endurance"}');
    expect(readBuildChoice('ns', 7, s)).toBeUndefined();
    s.setItem('ns:training-focus-v1', 'not json');
    expect(readBuildChoice('ns', 7, s)).toBeUndefined();
    expect(writeBuildChoice('ns', 7, undefined, s)).toBe(true);
    expect(writeBuildChoice(undefined, 7, 'power', s)).toBe(false);
    expect(writeBuildChoice('ns', 8, 'agility', s)).toBe(true);
    expect(readBuildChoice('ns', 7, s)).toBeUndefined();
    expect(readBuildChoice('ns', 8, s)).toBe('agility');
    expect(localTrainingFocusEnabled({hostname:'127.0.0.1',search:'?trainingFocus1=1'})).toBe(true);
    expect(localTrainingFocusEnabled({hostname:'game.example',search:'?trainingFocus1=1'})).toBe(false);
    expect(localTrainingFocusEnabled({hostname:'localhost',search:'?trainingFocus1=1&trainingFocus1=1'})).toBe(false);
  });
});
