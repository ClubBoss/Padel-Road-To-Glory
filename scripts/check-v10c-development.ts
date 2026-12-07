import assert from 'node:assert/strict';
import { advanceDelta, buyHomeTrainingEquipment, canPlayChampion, createDelta, improveDeltaAxis, incomeCapacity, playDeltaMatch, type DeltaState } from '../src/experimental/w19/deltaEngine';
import { initializeEquipment, openEquipmentCase } from '../src/experimental/v10b/rewards';
import { initializeDevelopment, startHomeProgram, startCoach } from '../src/experimental/v10c/development';
import { serializeDelta, deserializeDelta } from '../src/experimental/w19/deltaStorage';
import type { PrimaryAxisId } from '../src/core/types';
import type { MatchPlan } from '../src/core/match/rallyTrace';
const seed = 1796600000000;
const axes = ['power','agility','control'] as const;
const plans: Record<PrimaryAxisId,MatchPlan> = {power:'net_pressure',agility:'patient_defense',control:'balanced'};
type Policy = PrimaryAxisId | 'hybrid';
const policies: Policy[] = [...axes,'hybrid'];
const results = [];
for (const policy of policies) {
  for (const candidate of [false,true]) {
    let wins=0, sets=0, upgrades=0, cashSpent=0, cases=0, titles=0, trainStarts=0, coachStarts=0, endAxes={power:0,agility:0,control:0};
    for (let n=0;n<12;n++) {
      let s=initializeEquipment(createDelta(seed+n,(['cafe_runner','club_intern','weekend_recreational'] as const)[n%3]));
      if(candidate)s=initializeDevelopment(s);
      const initial={...s.athlete.axes};
      for(let m=0;m<24;m++){
        const axis:PrimaryAxisId=policy==='hybrid'?axes[m%3]:policy;
        if(candidate){
          const before=s;
          s=buyHomeTrainingEquipment(s,axis);
          cashSpent+=before.athlete.economy.cashCents-s.athlete.economy.cashCents;
          if(!s.development!.home && !s.development!.coach){
            const started=startHomeProgram(s,axis,m%8===0);
            trainStarts+=Number(started!==s);s=started;
          }
          if(m%6===0){const started=startCoach(s,axis);coachStarts+=Number(started!==s);s=started;}
        }
        s=advanceDelta(s,s.clockMs+(m%8===0?1800000:90000));
        assert.ok(s.bankCents<=incomeCapacity(s));
        const before=s;
        s=playDeltaMatch(s,canPlayChampion(s),plans[axis]);
        assert.equal(s.matchSeq,before.matchSeq+1);
        assert.equal(s.athlete.economy.cashCents-before.athlete.economy.cashCents,s.last!.cashCents);
        assert.ok(s.xp>=before.xp);
        assert.ok(s.athlete.economy.cashCents>=0);
        wins+=Number(s.last!.match.winner==='player_pair');sets++;
        for(const c of s.equipment!.cases.filter(c=>!c.receipt))s=openEquipmentCase(s,c.id);
        s=improveDeltaAxis(s,axis);
        const restored=deserializeDelta(serializeDelta(s));
        assert.ok(restored);s=restored as DeltaState;
      }
      for(const axis of axes){endAxes[axis]+=s.athlete.axes[axis];upgrades+=s.athlete.axes[axis]-initial[axis];}
      cases+=s.equipment!.cases.length;titles+=s.titles;
    }
    results.push({policy,candidate,sets,wins,titles,cases,upgrades,cashSpent,trainStarts,coachStarts,endAxes});
  }
}
console.log(JSON.stringify({seedsPerPolicy:12,matchesPerCareer:24,results},null,2));
