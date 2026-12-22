import { describe, expect, it } from 'vitest';
import { PHASE2_V2, yieldAt } from '../../src/experimental/incrementalV02/economy';
import { pilotTrainerYield } from './home';
import { traceCareer, BASE_SEED } from './trace';
import { ARMS, replay } from './compare';

describe('matched isolated economy comparison',()=>{
  it('preserves a meaningful continuous trainer benefit but prevents multiplier runaway',()=>{
    let prior=0;
    for(let g=0;g<200;g++){
      const y=pilotTrainerYield(PHASE2_V2,g);
      expect(y).toBeLessThanOrEqual(yieldAt(PHASE2_V2,g));
      expect(y).toBeGreaterThan(prior);
      if(g>9)expect(y-prior).toBeLessThanOrEqual(PHASE2_V2.yieldStep);
      prior=y;
    }
    expect(pilotTrainerYield(PHASE2_V2,9)).toBe(yieldAt(PHASE2_V2,9));
    expect(prior).toBeLessThan(23_000);
  });
  it('runs real 300-set trace, compares each arm and keeps matched rewards, inventory and points',async()=>{
    const t=await traceCareer(BASE_SEED,'returning',300,'mixed');
    const all=Object.fromEntries(ARMS.map(a=>[a,replay(t,a)]));
    for(const a of ARMS)for(let i=0;i<3;i++){
      const b=all.baseline![i]!,x=all[a]![i]!;
      expect(x).toMatchObject({sets:b.sets,wins:b.wins,clubs:b.clubs,level:b.level,sp:b.sp,owned:b.owned,cases:b.cases,paidCases:b.paidCases,basePP:b.basePP,outfits:b.outfits});
      expect(x.cashCents).toBeGreaterThanOrEqual(Math.floor((x.baseGrossCents+x.extraSponsorCashCents)*.4)-1);
      expect(x.extraElitePP+x.extraLatePP).toBeLessThanOrEqual(216);
      if(a==='baseline')expect(x.extraElitePP+x.extraLatePP+x.extraSponsorCashCents).toBe(0);
    }
    const b=all.baseline![2]!,raw=all['home-price-only']![2]!,c=all.combined![2]!;
    expect(c.home).toBeGreaterThan(b.home);
    expect(raw.maximumTrainingEffort10).toBeGreaterThan(c.maximumTrainingEffort10*4);
    expect(c.drillOnlyRankGain).toBeLessThan(raw.drillOnlyRankGain);
    expect(c.sponsorCentsH).toBeGreaterThan(b.sponsorCentsH);
    expect(c.extraLatePP).toBeGreaterThan(0);
    expect(c.sp).toBe(b.sp);
    // A redundant shadow projection gives byte-identical output, no save or entitlement mutation.
    expect(replay(t,'combined')).toEqual(all.combined);
    expect(t.steps.at(-1)!.after.archive!.owned.length).toBe(b.owned);
  },15000);
  it('single-format repetition cannot mint extra elite rewards; mixed is measured separately',async()=>{
    const t=await traceCareer(BASE_SEED,'active',300,'styles');
    const c=replay(t,'combined')[2]!;
    expect(c.elite.styles).toBeGreaterThan(9);
    expect(c.elite.mastery).toBe(0);
    expect(c.extraElitePP).toBe(0);
  },15000);
});
