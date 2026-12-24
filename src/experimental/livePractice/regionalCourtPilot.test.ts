import {expect,it} from 'vitest';
import type { PadelSpritePack } from '../integratedMatch/spriteAtlas';
import { stageSetup } from './careerSetup';
import { attachRegionalCourtBanks,regionalCourtPair } from './regionalCourtPilot';

const name='Lina & Hugo';
const base=stageSetup('early').setup;
const setup={...base,frontierIndex:1,champion:false,rivalName:name,
  athletes:[base.athletes[0],base.athletes[1],{...base.athletes[2],name},{...base.athletes[3],name}] as typeof base.athletes};
const selected=(search='regionalCourt1=1',host='127.0.0.1',s=setup,p='/playtest',recorded=true)=>
  regionalCourtPair(p,host,new URLSearchParams(search),{frontierIndex:1},s,recorded);

it('admits only an exact tuple behind existing loopback ordinary admitted court',()=>{
  expect(selected()).toEqual(['lina','hugo']);
  const other='Rafa & Bea';
  expect(selected('regionalCourt1=1','localhost',{...setup,rivalName:other,athletes:[
    setup.athletes[0],setup.athletes[1],{...setup.athletes[2],name:other},{...setup.athletes[3],name:other},
  ]})).toEqual(['rafa','bea']);
  for(const search of ['','regionalCourt1=true','regionalCourt1=1&regionalCourt1=1','regionalCourt1=1&proof=1','regionalCourt1=1&offline=0'])
    expect(selected(search)).toBeUndefined();
  expect(selected('regionalCourt1=1','padel.test')).toBeUndefined();
  expect(selected('regionalCourt1=1','127.0.0.1',{...setup,champion:true})).toBeUndefined();
  expect(selected('regionalCourt1=1','127.0.0.1',{...setup,rivalName:'Rafa & Bea'})).toBeUndefined();
  expect(selected('regionalCourt1=1','127.0.0.1',setup,'/convergence/cup')).toBeUndefined();
  expect(selected('regionalCourt1=1','127.0.0.1',setup,'/playtest',false)).toBeUndefined();
});

it('leaves the already ready base pack alone on slow, missing, failed or aborted requests until an untouched serve boundary',()=>{
  const pack={ready:true} as PadelSpritePack;
  const bank={} as NonNullable<PadelSpritePack['regional']>['lina'];
  const candidate={lina:bank,hugo:bank,rafa:bank};
  const pair=selected();
  expect(attachRegionalCourtBanks(pack,undefined,pair,'ready',0,false)).toBe(pack);
  expect(attachRegionalCourtBanks(pack,{lina:bank},pair,'ready',0,false)).toBe(pack);
  expect(attachRegionalCourtBanks(pack,candidate,pair,'ready',0,true)).toBe(pack);
  expect(attachRegionalCourtBanks(pack,candidate,pair,'live',0,false)).toBe(pack);
  expect(attachRegionalCourtBanks(pack,candidate,pair,'ready',2,false)).toBe(pack);
  const view=attachRegionalCourtBanks(pack,candidate,pair,'ready',0,false);
  expect(view).not.toBe(pack);
  expect(view.regional).toEqual({lina:bank,hugo:bank});
  expect(pack.regional).toBeUndefined();
  expect(attachRegionalCourtBanks(view,candidate,pair,'live',5,false)).toBe(view);
});

import { rankedRegionalCourtPair } from './regionalCourtPilot';
import { authoredRivalPair } from './npcSportingIdentity';
import type { SportingSetup } from './sportingSetup';
const rankedSetup = (n = name): SportingSetup => ({
  ...setup, frontierIndex:3, rivalName:n, athletes:[setup.athletes[0],setup.athletes[1],
    {...setup.athletes[2],name:n},{...setup.athletes[3],name:n}],
  premiumJourneyV1:3,primeSportV1:3,a633CareerV1:2,
  clubRevisitV1:{version:1,club:1},
  rankedCupEventV1:{format:'cup-regional-v1',ordinal:2,leg:0,rivalId:authoredRivalPair(n)![0].pairId},
  racketRolesV1:1,
} as SportingSetup);
const ranked=(s=rankedSetup(),q='',admitted=true)=>rankedRegionalCourtPair('/playtest','127.0.0.1',new URLSearchParams(q),s,admitted);
it('uses only the original exact regional pair in an admitted frozen ranked setup',()=>{
  expect(ranked()).toEqual(['lina','hugo']);
  expect(ranked(rankedSetup('Rafa & Bea'))).toEqual(['rafa','bea']);
  const a=rankedSetup();
  expect(ranked({...a,racketRolesV1:undefined})).toBeUndefined();
  expect(ranked({...a,racketRolesV1:undefined},'regionalCourt1=1')).toEqual(['lina','hugo']);
  expect(ranked(a,'',false)).toBeUndefined();
  expect(ranked({...a,rankedCupEventV1:{...a.rankedCupEventV1!,rivalId:'wrong'}})).toBeUndefined();
  expect(ranked({...a,champion:true})).toBeUndefined();
  expect(ranked({...a,athletes:[a.athletes[0],a.athletes[1],{...a.athletes[2],name:'Rafa & Bea'},a.athletes[3]]})).toBeUndefined();
  expect(ranked(a,'proof=1')).toBeUndefined();
  expect(rankedRegionalCourtPair('/playtest','remote.example',new URLSearchParams(),a,true)).toBeUndefined();
});
