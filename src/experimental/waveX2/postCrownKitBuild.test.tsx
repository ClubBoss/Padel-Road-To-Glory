import {renderToStaticMarkup} from 'react-dom/server';
import {expect,it,vi} from 'vitest';
import {createArchiveCareer} from '../v10g/sportFirst';
import {incExtension} from '../incrementalV02/extension';
import {wrapCandidate} from '../liveSettlement/candidateSave';
import {applyKitFitting} from './kitFitting';
import {postCrownKitBuildPreparation,stagePostCrownKitBuild} from './postCrownKitBuild';
import {preparationChoice} from './rematchPreparation';
import {MatchBuildsPanel} from './MatchBuildsPanel';
import {reviewMatchRecipe,saveMatchRecipe} from './careerBuild';
import {matchIntent,type NextMatch} from './waveX2Model';

// A structural Matchday fixture, not an authored sporting result or acceptance save.
const initialized=incExtension('phase2-200',2).prepareInitial!(wrapCandidate(createArchiveCareer(1000,'sport-stable'))).delta;
const oldKit={shoes:'3:shoes:common'} as const, newKit={shoes:'4:shoes:common'} as const;
const state={...initialized,cleared:4,titles:4,matchSeq:26,
  archive:{...initialized.archive!,owned:[oldKit.shoes,newKit.shoes],equipped:oldKit}};
const intent=matchIntent(state,{kind:'ordinary',name:'Bruno & Alba'},true)!;
const nextIntent=matchIntent(state,{kind:'ordinary',name:'Santi & Clara'},true)!;
const review=()=>postCrownKitBuildPreparation(state,intent,true,'net_pressure','right');

it('binds a normal post-Crown owned-kit plan and side to the exact selected ordinary Live rival',()=>{
  expect(intent.live).toBe(false); // explicit Live admission, never its Quick action
  expect(review()).toMatchObject({rival:'Bruno & Alba',development:'live',plan:'net_pressure',side:'right'});
  expect(postCrownKitBuildPreparation(state,intent,false,'net_pressure','right')).toBeUndefined();
  expect(postCrownKitBuildPreparation(state,{...intent,postCrownOrdinaryLive:undefined},true,'net_pressure','right')).toBeUndefined();
  for(const flags of [{champion:true},{arenaEvent:true},{elite:true},{ordinaryName:'Santi & Clara'}])
    expect(postCrownKitBuildPreparation(state,{...intent,...flags} as NextMatch,true,'net_pressure','right')).toBeUndefined();
  expect(postCrownKitBuildPreparation({...state,draft:{} as never},intent,true,'net_pressure','right')).toBeUndefined();
});

it('stages only checked kit-only recipes for the same still-editable match; no set starts',()=>{
  const chosen=review()!;
  const recipe={kit:newKit,plan:'patient_defense',side:'left'} as const;
  const checked=reviewMatchRecipe(state,recipe,true);
  if(checked.kind!=='ready'||checked.kit==='current')throw Error('Expected an owned reviewed swap');
  const fitted=applyKitFitting(state,checked.fitting.fitting);
  const target=stagePostCrownKitBuild(fitted,chosen,chosen,recipe,true);
  expect(fitted.archive?.equipped).toEqual(newKit);
  expect(fitted.draft).toBeNull();
  expect(fitted.athlete.economy).toEqual(state.athlete.economy);
  expect(target).toEqual({...chosen,plan:'patient_defense',side:'left'});
  expect(preparationChoice(fitted,target,true,true)).toEqual({kind:'ordinary',name:'Bruno & Alba'});
  for(const invalid of [undefined,{...chosen,plan:'balanced' as const},postCrownKitBuildPreparation(state,nextIntent,true,'net_pressure','right')])
    expect(stagePostCrownKitBuild(fitted,chosen,invalid,recipe,true)).toBeUndefined();
  expect(stagePostCrownKitBuild(state,chosen,chosen,recipe,true)).toBeUndefined(); // not applied yet
  expect(stagePostCrownKitBuild(fitted,chosen,chosen,{...recipe,technique:'rush'},true)).toBeUndefined();
  expect(stagePostCrownKitBuild(fitted,chosen,chosen,recipe,false)).toBeUndefined();
  expect(stagePostCrownKitBuild({...fitted,matchSeq:27},chosen,chosen,recipe,true)).toBeUndefined();
});


it('compares both available openings and the owned kit difference without enabling protected recipe pins',()=>{
  const map=new Map<string,string>();
  const storage={getItem:(k:string)=>map.get(k)??null,setItem:(k:string,v:string)=>{map.set(k,v);},removeItem:(k:string)=>{map.delete(k);}};
  const career=state.athlete.createdAtMs;
  expect(saveMatchRecipe('one',career,'A',{kit:oldKit,plan:'net_pressure',side:'right'},storage)).toBe(true);
  expect(saveMatchRecipe('one',career,'B',{kit:newKit,plan:'patient_defense',side:'left'},storage)).toBe(true);
  vi.stubGlobal('window',{localStorage:storage});
  try {
    const draw=()=>renderToStaticMarkup(<MatchBuildsPanel state={state} namespace="one" plan="net_pressure" side="right"
      sideAvailable disabled={false} onStage={()=>undefined} confirmKit={async()=>false} ru={false} t={(en)=>en}
      ordinaryComparison={{rival:'Bruno & Alba',apply:async()=>false}} />);
    const html=draw();
    expect(html).toContain('Compare your saved kit and openings for Bruno &amp; Alba');
    expect(html).toContain('Tight net duels');
    expect(html).toContain('Defending deep buys time');
    expect(html).toContain('wx-match-build-kit-tradeoff-B');
    expect(html).toContain('wx-match-build-use-B');
    expect(saveMatchRecipe('one',career,'B',{kit:newKit,plan:'patient_defense',side:'left',technique:'rush'},storage)).toBe(true);
    expect(draw()).not.toContain('wx-match-build-use-B');
    expect(draw()).toContain('cannot be applied here');
  } finally { vi.unstubAllGlobals(); }
});

it('reports actual ordinary Live kit tradeoffs rather than the unmerged base difference',()=>{
  const grip = '3:overgrip:common' as const, lower = '2:overgrip:common' as const, shorts = '1:shorts:common' as const;
  const merged = {...state, archive:{...state.archive!, equipmentMastery:1 as const,racketRolesV1:1 as const,rarityOverlapV1:1 as const,
    owned:[grip,lower,shorts],equipped:{overgrip:grip,shorts},
    cases:[{seq:1,kind:'sport' as const,tier:3 as const,draws:[{id:grip,duplicate:true}],ppHalf:0,cashCents:75,
      masteryChest:{version:1 as const,bonusPpHalf:0,pricePpHalf:72}}]}};
  const map=new Map<string,string>();
  const storage={getItem:(k:string)=>map.get(k)??null,setItem:(k:string,v:string)=>{map.set(k,v);},removeItem:(k:string)=>{map.delete(k);}};
  expect(saveMatchRecipe('two',merged.athlete.createdAtMs,'B',{kit:{overgrip:lower,shorts},plan:'patient_defense'},storage)).toBe(true);
  vi.stubGlobal('window',{localStorage:storage});
  try{
    const html=renderToStaticMarkup(<MatchBuildsPanel state={merged} namespace="two" plan="balanced"
      sideAvailable disabled={false} onStage={()=>undefined} confirmKit={async()=>false} ru={false} t={en=>en}
      ordinaryComparison={{rival:'Bruno & Alba',apply:async()=>false}}/>);
    expect(html).toContain('Power -0.14');
    expect(html).toContain('Control -0.47');
    expect(html).toContain('Ordinary Live');
  }finally{vi.unstubAllGlobals();}
});
