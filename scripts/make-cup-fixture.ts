import {mkdir,writeFile} from 'node:fs/promises';
import {createInitialAthleteState} from '../src/core/engine';
import {nextLocalFixture,playLocalFixture} from '../src/core/match/localLeague';
import {enterCup,playCup,eliteQualified,cupFinished} from '../src/core/match/regionalCup';
import {serializeEnvelope,parseAndVerifyEnvelope} from '../src/adapters/storage/saveStorage';
let state={...createInitialAthleteState('cafe_runner',1000),careerStarted:true};
for(let i=0;i<6;i++){
 state={...state,axes:{power:25,agility:25,control:25},readiness:{energy:100,nutrition:100,morale:100,fatigue:0},story:{...state.story,completedTrainingSessions:i+1}};
 const r=playLocalFixture(state,nextLocalFixture(state).id,1000+i,i);
 if(r.error)throw Error(r.error);
 state=r.state;
}
state={...state,readiness:{energy:100,nutrition:100,morale:100,fatigue:0},lastTickAtMs:1000};
const raw=serializeEnvelope(state,1000);
if(!parseAndVerifyEnvelope(raw).state||state.league.totalWins<3)throw Error('Invalid qualified test fixture');
await mkdir('artifacts/practice',{recursive:true});
await writeFile('artifacts/practice/cup-fixture.json',raw);

let elite=enterCup(state).state;
for(let round=0;round<2;round++){
 elite={...elite,axes:{power:35,agility:35,control:35},readiness:{energy:100,nutrition:100,morale:100,fatigue:0}};
 const r=playCup(elite,2,round,2000+round);
 if(!r.receipt)throw Error(r.error);
 elite=r.state;
 if(cupFinished(elite.story.cup!.latest))break;
}
if(elite.story.cup!.titles!==1)throw Error('Regional title fixture failed');
for(let i=6;i<12;i++){
 elite={...elite,readiness:{energy:100,nutrition:100,morale:100,fatigue:0},story:{...elite.story,completedTrainingSessions:i+1}};
 const r=playLocalFixture(elite,nextLocalFixture(elite).id,3000+i,i);
 if(r.error)throw Error(r.error);
 elite=r.state;
}
elite={...elite,readiness:{energy:100,nutrition:100,morale:100,fatigue:0}};
const eliteRaw=serializeEnvelope(elite,4000);
if(!eliteQualified(elite)||!parseAndVerifyEnvelope(eliteRaw).state)throw Error('Invalid elite qualification fixture');
await writeFile('artifacts/practice/elite-cup-fixture.json',eliteRaw);
