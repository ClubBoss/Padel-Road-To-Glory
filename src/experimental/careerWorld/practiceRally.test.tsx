import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { incExtension } from '../incrementalV02/extension';
import { MemoryAuthority } from '../liveSettlement/authority';
import { CandidateCareer } from '../liveSettlement/candidateCareer';
import { sportingWarmupPoint } from '../livePractice/sportingWarmup';
import { nextStep, PracticeClock, practiceRally, PRACTICE_SERVES_FOR } from './practiceRally';
import { PracticeHint } from './PracticeCourt';

describe('practice rally', () => {
  it('is there on any day of the career and leaves the career as it was', async () => {
    const career = new CandidateCareer(new MemoryAuthority(), true, true, incExtension('phase2-200', 2, 'rpg3'), true, false, {
      integratedRpgV1: true, integratedDepthPilot: true, staminaCareer: true, crownMastery: true, equipmentMastery: true, outfitStyles: true, outfitPacing: true,
      techniqueMastery: true, athleteDevelopment: 3, clubRevisit: true, economyPilot: true, incremental3: true, a633Career: 2, premiumJourney: 3, controlJourney: true,
      visionLongTerm: 7, rankedRosterPolicy: 2, partnerGrowthV1: 1,
    });
    const fresh = await career.open(1796800400000), rpg = fresh.save.rpg!;
    expect(await career.write(fresh, { type: 'prepare', args: [false, 'balanced', undefined, false, 'Mia & Leo'], courtSideV1: 'right' })).toBe('applied');
    const reserved = await career.open(1796800400000);
    expect(reserved.save.delta.draft).toBeTruthy();
    const days = [fresh.save.delta, reserved.save.delta, { ...fresh.save.delta, tour: { active: true }, trialPartner: { id: 'x' } } as unknown as typeof fresh.save.delta];
    for (const day of days) {
      const before = JSON.stringify(day), loaded = practiceRally(day, rpg, 'balanced', 'right', undefined)!;
      expect(loaded).toMatchObject({ freeRally: true, sportingWarmup: true, sportingWarmupServeContext: { attempt: 2 } });
      const point = sportingWarmupPoint(loaded, 'reach', 3);
      for (let i = 0; i < 600 && !point.result; i++) point.step(null);
      expect(JSON.stringify(day)).toBe(before);
    }
    expect((await career.open(1796800400000)).row.payload).toBe(reserved.row.payload);
  });
  it('starts rallies for a while, then stops, and starts anew on request', () => {
    const clock = new PracticeClock();
    clock.tick(PRACTICE_SERVES_FOR - 1); expect(clock.over).toBe(false);
    clock.tick(-5); clock.tick(1); expect(clock.over).toBe(true);
    clock.reset(); expect(clock.over).toBe(false);
  });
  it('asks for one gesture at a time and says in Manual that nobody helps', () => {
    const line = (control: 'assisted' | 'manual', aimOnLeft = false) => renderToStaticMarkup(<PracticeHint made={undefined} control={control} aimOnLeft={aimOnLeft} />);
    expect(line('manual')).toContain('Left thumb: drag to run. Only you move');
    expect(line('assisted', true)).toContain('Right thumb: drag to run. Lift it for help');
    expect(nextStep(new Set())).toBe('run');
    expect(nextStep(new Set(['lob', 'run'] as const))).toBe('aim');
    expect(nextStep(new Set(['run', 'aim', 'lob'] as const))).toBeUndefined();
  });
});
