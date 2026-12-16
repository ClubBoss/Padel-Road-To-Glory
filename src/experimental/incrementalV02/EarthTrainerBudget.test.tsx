import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { createInitialLedger, creditCash } from '../../core/economy/ledger';
import { freshRpg, permanentRank } from '../../lib/legacies/progression';
import { MemoryAuthority } from '../liveSettlement/authority';
import { CandidateCareer } from '../liveSettlement/candidateCareer';
import { startHomeProgram } from '../v10c/development';
import { createArchiveCareer } from '../v10g/sportFirst';
import { prepareDeltaMatch } from '../w19/deltaEngine';
import { EarthTraining } from '../waveX2/EarthTraining';
import { incExtension, type IncSave } from './extension';
import { enableExpandedLedgerOnFreshDelta } from './ledgerMigration';
import { freshInc, INC_VERSION_V2, type IncState } from './state';

const noop = () => {};
const now = 1796800400000;
const start = enableExpandedLedgerOnFreshDelta(createArchiveCareer(now, 'sport-stable'));
// Explicit fixture for the genuine first-win balance and zero Earth effort, not an earned save.
const first = { ...start, txSeq:1, athlete:{ ...start.athlete,
  economy:creditCash(start.athlete.economy, 2000, 'delta:1:earth-budget-fixture').ledger },
};
const inc = freshInc(first,'phase2-200',undefined,INC_VERSION_V2);
function view({ effort=0, remaining, optIn=true, ru=false, disabled=false, state=first, profile=inc }:
  { effort?:number; remaining?:number; optIn?:boolean; ru?:boolean; disabled?:boolean; state?:typeof first; profile?:IncState } = {}) {
  const rpg = freshRpg();
  return renderToStaticMarkup(<EarthTraining rpg={{...rpg,effort:{...rpg.effort,endurance:effort}}}
    state={state} remaining={remaining} disabled={disabled} act={noop} t={(en,local) => ru ? local : en} ru={ru}
    trainerBudget={optIn ? {inc:profile,buy:noop} : undefined}/>);
}

describe('Earth: existing Cash versus held Cash on the current 60-second path', () => {
  it('shows +15 and +16 on the same cumulative scale and never promises a faster rank at the start', () => {
    const html=view();
    expect(html).toContain('Train 60s · Free +15 effort');
    expect(html.indexOf('data-testid="convergence-earth"')).toBeLessThan(html.indexOf('data-testid="trainer-budget-endurance"'));
    expect(html).toContain('Keep $205');
    expect(html).toContain('Buy trainer Lv 2 for $20');
    expect(html).toContain('$185 left');
    expect(html).toContain('Endurance rank 0 · 15/30 total effort');
    expect(html).toContain('Endurance rank 0 · 16/30 total effort');
    expect(html).toContain('Next rank: 2 completed drills either way at these rates.');
    expect(html).not.toContain('steady difficult returns');
    expect(view({ru:true})).toContain('Занятий до следующего ранга в обоих случаях: 2.');
  });
  it('keeps the cumulative 90 threshold, can show a real earlier final rank, then stops upselling when both reach it', () => {
    const near=view({effort:74});
    expect(near).toContain('Endurance rank 1 · 89/90 total effort');
    expect(near).toContain('Endurance rank 2 (training max)');
    expect(near).toContain('Next rank: 2 completed drills if you keep Cash, 1 if you buy.');
    expect(near).toContain('data-testid="trainer-buy-endurance-1"');
    const same=view({effort:75});
    expect(same).toContain('One free drill reaches the final training rank. No trainer purchase needed for that rank.');
    expect(same).not.toContain('data-testid="trainer-buy-endurance-1"');
    expect(same).not.toContain('data-testid="trainer-max-tradeoff"');
    expect(view({effort:90})).not.toContain('data-testid="trainer-budget-endurance"');
  });
  it('preserves legacy, active drills, other active sessions and disables the one purchase while busy', () => {
    expect(view({optIn:false})).not.toContain('data-testid="trainer-budget-endurance"');
    expect(view({profile:freshInc(first)})).not.toContain('data-testid="trainer-budget-endurance"');
    expect(view({remaining:30000})).not.toContain('data-testid="trainer-budget-endurance"');
    expect(view({state:startHomeProgram(first,'power')})).not.toContain('data-testid="trainer-budget-endurance"');
    const draft = prepareDeltaMatch(first,false,'balanced');
    expect(draft.draft).toBeTruthy();
    expect(view({state:draft})).not.toContain('data-testid="trainer-buy-endurance-1"');
    const withoutCash = {...first,archive:{...first.archive!,ppHalf:150},
      athlete:{...first.athlete,economy:createInitialLedger(1999,2)}};
    expect(view({state:withoutCash})).toContain('Short by $0.01 Cash');
    expect(view({state:withoutCash})).not.toContain('data-testid="trainer-buy-endurance-1"');
    expect(view({disabled:true})).toMatch(/data-testid="trainer-buy-endurance-1" disabled/);
  });

  it('applies the exact native V2 authority 15 versus 16, once, only after the timer', async () => {
    for (const buy of [false,true]) {
      // Engine clock fixture; not real-time browser or sporting effectiveness evidence.
      const career=new CandidateCareer(new MemoryAuthority(),true,true,incExtension('phase2-200',INC_VERSION_V2));
      const fresh=await career.open(now);
      if(buy)expect(await career.write(fresh,{type:'ext',op:{op:'buy',track:'endurance',count:1}})).toBe('applied');
      const before=await career.open(now);
      expect(before.save.rpg!.effort.endurance).toBe(0);
      expect(await career.write(before,{type:'train-earth'})).toBe('applied');
      const pending=await career.open(now);
      expect(pending.save.earth?.remaining).toBe(60_000);
      expect(await career.write(pending,{type:'advance',now:now+59_999})).toBe('applied');
      const oneMs=await career.open(now);
      expect(oneMs.save.earth?.remaining).toBe(1);
      expect(oneMs.save.rpg!.effort.endurance).toBe(0);
      expect(await career.write(oneMs,{type:'advance',now:now+60_000})).toBe('applied');
      const done=await career.open(now);
      expect(done.save.earth).toBeUndefined();
      expect(done.save.rpg!.effort.endurance).toBe(buy?16:15);
      expect(done.save.rpg!.claimedTraining).toEqual([pending.save.earth!.id]);
      expect(permanentRank(done.save.rpg!,'endurance')).toBe(0);
      expect((done.save as IncSave).inc!.bonusEffort.endurance).toBe(buy?1:0);
      expect(done.save.delta.athlete.economy.cashCents).toBe(before.save.delta.athlete.economy.cashCents);
      expect(done.save.delta.matchSeq).toBe(0);
      expect(done.save.delta.draft).toBeNull();
      expect(await career.write(done,{type:'advance',now:now+80_000})).toBe('applied');
      expect((await career.open(now)).save.rpg).toEqual(done.save.rpg);
    }
  });
});
