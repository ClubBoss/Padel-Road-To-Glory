import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { createDelta } from '../w19/deltaEngine';
import { freshRoad } from '../longTerm/preCrownRoad';
import { freshArchive, type ArchiveCase, type ModelId } from '../bplus/archive';
import { rarityPoolModelsFor } from '../bplus/rarityPool';
import { veiled } from '../careerWorld/sealedCases';
import type { DeltaState } from '../w19/deltaEngine';
import { alphaCollectionGoal, alphaHomeGoals, alphaReturnGoal } from './alphaHomeMotivation';
import type { CareerGoals } from '../careerWorld/ambition';
import type { HorizonGoal } from './careerHorizonPlan';
import { ReturnSummaryCard } from './ReturnSummaryCard';
import { followGoal } from './CareerHorizonCard';
import { returnSnapshot, returnLines, milestoneTitles } from './returnSummary';

const archive={...freshArchive('sport-stable'),rarityPoolV1:7 as const,manualMergeV1:{version:1 as const,claims:[]}};
const models=rarityPoolModelsFor(archive);
const owned=models.filter(m=>m.rarity==='common').slice(0,5).map(m=>m.id);
const hidden=models.find(m=>m.rarity==='ultra')!.id;
const receipt=(id:ModelId):ArchiveCase=>({kind:'earned',seq:1,tier:1,draws:[{id,duplicate:false}],ppHalf:0,cashCents:25,masteryChest:{version:1,bonusPpHalf:0,pricePpHalf:0}} as ArchiveCase);
const sealed=receipt(hidden);
const alpha:DeltaState={...createDelta(1),roadV1:freshRoad('ladder'),archive:{...archive,owned:[...owned,hidden],cases:[...owned.map(receipt),sealed]}};
const visible=veiled(alpha,[sealed]);
const goal=(id:string,route:HorizonGoal['route'],mine=false):HorizonGoal=>({id,route,term:'season',have:0,need:1,title:[id,id],...(mine?{mine:true as const}:{})});
const invalidSport=goal('club-title','match'), home=goal('next-home','home'), career:CareerGoals={goals:[invalidSport,home]};
const ordinary={...visible,roadV1:undefined};
const t=(en:string)=>en;

describe('Alpha Home: meaningful optional development without a parallel tournament path',()=>{
  it('does not advertise the legacy local-wins gate, preserves a chosen useful goal and leaves ordinary profiles alone',()=>{
    const before=structuredClone(visible);
    expect(alphaHomeGoals(visible,career).goals.map(g=>g.id)).toEqual(['collection-badge-common','next-home']);
    const chosen=goal('my-home','home',true);
    expect(alphaHomeGoals(visible,{goals:[chosen,invalidSport]}).goals.map(g=>g.id)).toEqual(['my-home','collection-badge-common']);
    expect(alphaHomeGoals(ordinary,career)).toBe(career);
    expect(alphaHomeGoals({...visible,roadV1:freshRoad()},career)).toBe(career);
    expect(visible).toEqual(before);
  });
  it('reads only revealed models and real recognition targets, never the secret Ultra or a surprise case contents',()=>{
    expect(alphaCollectionGoal(visible)).toMatchObject({route:'gear',have:5,need:6,title:['Discover 6 Common items (5/6)','Discover 6 Common items (5/6)']});
    expect(alphaCollectionGoal({...visible,archive:{...archive,owned:[]}})).toBeUndefined();
    expect(alphaCollectionGoal(ordinary)).toBeUndefined();
    const before=returnSnapshot('a',1,{...visible,archive:{...archive,owned:owned}},undefined,undefined);
    const concealed=returnSnapshot('a',2,visible,undefined,undefined);
    expect(returnLines(before,concealed,milestoneTitles(visible,undefined,undefined)).some(l=>l.id==='items'||l.id==='milestones')).toBe(false);
    const revealed=returnSnapshot('a',3,alpha,undefined,undefined);
    expect(returnLines(before,revealed,milestoneTitles(alpha,undefined,undefined)).some(l=>l.id==='items')).toBe(true);
  });
  it('prefers a real earned case handoff and opens only that existing route on user action',()=>{
    const next=alphaReturnGoal(visible,career,2)!;
    expect(next).toMatchObject({id:'alpha-return-case',earnedCase:true,title:['Open an earned case · 2 waiting','Open an earned case · 2 waiting']});
    expect(alphaReturnGoal(ordinary,career,2)).toBe(invalidSport);
    const called:string[]=[];
    followGoal(next,{earnedCase:()=>called.push('case'),gear:()=>called.push('gear'),match:()=>called.push('match')},false);
    expect(called).toEqual(['case']);
    expect(alphaReturnGoal(visible,career,0)?.id).toBe('collection-badge-common');
    const markup=renderToStaticMarkup(<ReturnSummaryCard awayMs={3_600_000} lines={[]} collectable={0} onCollect={()=>{}} onPlay={()=>{}} next={next} onNext={()=>{}} onClose={()=>{}} t={t} ru={false} dedicated compact word={<p>Existing welcome</p>}/>);
    expect(markup).toContain('Open an earned case · 2 waiting');
    expect(markup.match(/data-testid="return-summary-go"/g)).toHaveLength(1);
    expect(markup).not.toContain('data-testid="return-summary-play"');
    expect(markup).not.toContain('Ultra');
  });
});
