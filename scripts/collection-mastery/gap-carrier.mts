import { playCareer } from '../economy-pilot/playable';
import { BASE_SEED } from '../economy-pilot/trace';
import { CANDIDATE_SLOT } from '../../src/experimental/liveSettlement/candidateSave';
import { canPlayChampion,deltaRival } from '../../src/experimental/w19/deltaEngine';
import { matchupEdge } from '../../src/experimental/collectionMastery/MatchupEdge';
import { writeFileSync } from 'node:fs';
await playCareer(BASE_SEED,'returning','rpg3',35,'mixed',async(s,n,a)=>{
 if(n!==35)return;
 const champion=canPlayChampion(s.delta),rival=deltaRival(s.delta,champion);
 const gap=matchupEdge(s.delta,{champion,rivalName:rival.name,live:true});
 if(!gap)throw Error('No legal actionable title gap in QA carrier');
 writeFileSync(process.argv[2]!,JSON.stringify({row:await a.read(CANDIDATE_SLOT),claims:[]}));
 console.log(JSON.stringify({n,gap,club:s.delta.cleared}));
},[35],.6,'top',undefined,false,2,true);
