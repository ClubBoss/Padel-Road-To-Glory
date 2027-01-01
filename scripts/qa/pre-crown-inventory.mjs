// Read-only adapter to existing canonical identity inventory; no inferred ranks or sporting authorization.
import { npcPopulation } from '../../src/experimental/longTerm/npcWorld';
import { FRONTIERS } from '../../src/experimental/w181/idleBattlerEngine';
import { ordinaryRoster } from '../../src/experimental/liveSettlement/threePairRoster';

export function preCrownInventory(identity) {
  const pairs = npcPopulation(identity).map(p => ({id:p.id,name:p.name,kind:p.authored?'authored':'generated'}));
  for(const club of FRONTIERS){
    for(const p of ordinaryRoster(club.index,true)){
      if(club.ordinaryRivals.some(x=>x.name===p.name))continue;
      // Third pair's QA-only ID; no new signed runtime identity is introduced.
      pairs.push({id:'qa-third:'+club.id+':'+p.name.toLowerCase().replace(' & ','-'),name:p.name,kind:'authored'});
    }
  }
  return pairs;
}
