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
