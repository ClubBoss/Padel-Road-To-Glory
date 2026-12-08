import { describe, expect, it } from 'vitest';
import { createArchiveCareer } from '../v10g/sportFirst';
import { advanceDelta, canPlayChampion, improveDeltaAxis, lockDeltaTactic, prepareDeltaMatch, settleDeltaMatch } from '../w19/deltaEngine';
import { startHomeProgram } from '../v10c/development';
import { careerVariant } from '../v8c/variant';
import { archiveSetProgress } from './presentation';

describe('B+ read-only experience projection', () => {
  it('isolates the route and preserves it across language changes', () => {
    const baseline=careerVariant('?sportfirst=bplus-sport-stable');
    const next=careerVariant('?sportfirst=bplus-sport-refinement');
    expect(next.key).not.toBe(baseline.key);
    expect(next.archiveMode).toBe(baseline.archiveMode);
    expect(next.archiveRefinement).toBe(true);
    expect(baseline.archiveRefinement).toBe(false);
    expect(next.languageHref(false)).toContain('sportfirst=bplus-sport-refinement');
    expect(next.languageHref(true)).toContain('sportfirst=bplus-sport-refinement');
  });
  it('matches settled renewable PP and eligibility on native encounters', () => {
    let s=createArchiveCareer(1796700000800,'sport-stable');
    let paid=0;
    for(let i=0;i<64;i++){
      const axes=['power','agility','control'] as const;
      const axis=[...axes].sort((a,b)=>s.athlete.axes[a]-s.athlete.axes[b])[0]!;
      s=advanceDelta(startHomeProgram(s,axis,true),s.clockMs+300000);
      s=improveDeltaAxis(s,axis);
      const before=s;
      const after=settleDeltaMatch(lockDeltaTactic(prepareDeltaMatch(s,canPlayChampion(s),'balanced'),'balanced'),'balanced');
      expect(after.matchSeq).toBe(before.matchSeq+1);
      const p=archiveSetProgress(after)!;
      const casePP=after.archive!.cases.slice(before.archive!.cases.length).reduce((sum,c)=>sum+c.ppHalf,0);
      expect(p.awarded).toBe((after.archive!.ppHalf-before.archive!.ppHalf-casePP)/2);
      expect(p.advanced).toBe(after.archive!.eligibleSets!>before.archive!.eligibleSets!);
      expect(p.remainder).toBe(after.archive!.eligibleSets!%8);
      if(p.awarded)paid++;
      s=after;
    }
    expect(paid).toBeGreaterThan(0);
  });
});
