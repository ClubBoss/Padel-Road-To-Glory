import {mkdir,writeFile} from 'node:fs/promises';
import {createInitialAthleteState} from '../src/core/engine';
import {nextLocalFixture,playLocalFixture} from '../src/core/match/localLeague';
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
