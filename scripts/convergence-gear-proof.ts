import assert from 'node:assert/strict';
import { archiveModel } from '../src/experimental/bplus/archive';
import { createArchiveCareer } from '../src/experimental/v10g/sportFirst';
import { sportingSetupFromCareer, PHYSICAL_POWER_V1_SCALE, type SportingSetup } from '../src/experimental/livePractice/sportingSetup';
import { playLiveSet } from '../src/experimental/liveSettlement/driver';
import { verifyLiveRecord } from '../src/experimental/liveSettlement/record';

const s = createArchiveCareer(1800000000000, 'sport-stable');
const setup = sportingSetupFromCareer(s)!;
const racket = archiveModel('1:racket:common').bonus;
const vectors = {
  original: racket,
  drive: {power: racket.power + .35, agility: racket.agility, control: racket.control - .35},
  placement: {power: racket.power - .35, agility: racket.agility, control: racket.control + .35},
  hybrid: {power: racket.power - .15, agility: racket.agility + .25, control: racket.control - .10},
};
const rows=[];
for (const [profile, v] of Object.entries(vectors)) {
  assert.ok(Math.abs(Object.values(v).reduce((a,b)=>a+b,0)-2)<1e-9);
  for (const mode of ['idle','assist'] as const) for (let i=0;i<3;i++) {
    const [hero,...other]=setup.athletes;
    const f:SportingSetup={...setup,seed:setup.seed+':rig:'+i,athletes:[{
      ...hero,effective:{power:hero.effective.power+v.power,agility:hero.effective.agility+v.agility,control:hero.effective.control+v.control},
    },...other]};
    const r=playLiveSet(f,PHYSICAL_POWER_V1_SCALE,mode);
    assert.equal(verifyLiveRecord(r).ok,true);
    rows.push({profile,mode,i,v,attempts:r.attempts.length,outcome:r.outcome,match:r.matchId});
  }
}
console.log(JSON.stringify(rows,null,2));
