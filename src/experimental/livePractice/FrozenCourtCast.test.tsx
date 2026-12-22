import { renderToStaticMarkup } from 'react-dom/server';
import { expect,it } from 'vitest';
import { existsSync } from 'node:fs';
import { incExtension } from '../incrementalV02/extension';
import { MemoryAuthority } from '../liveSettlement/authority';
import { CandidateCareer } from '../liveSettlement/candidateCareer';
import { preparedLiveSetup } from '../liveSettlement/deltaAdapter';
import { CONVERGENCE_SCALE,setupBuilds } from './sportingSetup';
import { frozenCourtCast,FrozenCourtCast } from './FrozenCourtCast';
import type { LoadedSetup } from './careerSetup';

it('uses the actual frozen unified court pair, selected name and existing portraits on the paused decision and settled winner',async()=>{
  const store=new MemoryAuthority();
  const profile={integratedRpgV1:true,integratedDepthPilot:true,staminaCareer:true,crownMastery:true,equipmentMastery:true,
    outfitStyles:true,outfitPacing:true,techniqueMastery:true,athleteDevelopment:3 as const};
  const open=()=>new CandidateCareer(store,true,true,incExtension('phase2-200',2),true,false,profile);
  const career=open(),fresh=await career.open(1796800400000);
  expect(await career.write(fresh,{type:'prepare',args:[false,'balanced',undefined,false,'Nora & Sam'],courtSideV1:'right'})).toBe('applied');
  const opened=await career.open();
  const load=(row:typeof opened):LoadedSetup=>{
    const setup=preparedLiveSetup(row.save.delta,row.save.rpg)!;
    return {source:'career',setup,builds:setupBuilds(setup,CONVERGENCE_SCALE)};
  };
  const loaded=load(opened);
  const cast=frozenCourtCast(true,loaded,{name:'Nina',kitColor:'tide'})!;
  expect(cast.partner.name).toBe('Mateo Vega');
  expect(cast.rival).toBe('Nora & Sam');
  expect(cast.hero).toBe('Nina');
  expect(frozenCourtCast(true,load(await open().open()),{name:'Nina',kitColor:'tide'})).toEqual(cast);
  const design=renderToStaticMarkup(<FrozenCourtCast cast={cast} t={en=>en}/>);
  expect(design).toContain('Nina &amp; Mateo Vega');
  expect(design).toContain('Nora &amp; Sam');
  expect(design).not.toContain('data-winner');
  for(const path of [cast.partner.src,cast.art.thumbA,cast.art.thumbB]) {
    expect(existsSync('public'+path)).toBe(true);
    expect(design).toContain(path);
  }
  const won=renderToStaticMarkup(<FrozenCourtCast cast={cast} winner="near" t={(_en,ru)=>ru}/>);
  expect(won).toContain('data-winner="near"');
  expect(won).toContain('Участники текущего матча');
  expect(frozenCourtCast(false,loaded)).toBeUndefined();
  expect(frozenCourtCast(true,{...loaded,setup:{...loaded.setup,champion:true}})).toBeUndefined();
  expect(frozenCourtCast(true,{...loaded,setup:{...loaded.setup,unifiedAlphaV1:undefined}})).toBeUndefined();
  expect(frozenCourtCast(true,{...loaded,setup:{...loaded.setup,partnerId:'partner_sofia'}})).toBeUndefined();
  expect(frozenCourtCast(true,{...loaded,setup:{...loaded.setup,rivalName:'Mia & Leo'}})).toBeUndefined();
  expect((await career.open()).row.payload).toBe(opened.row.payload);
});
