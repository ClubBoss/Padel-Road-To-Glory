import { renderToStaticMarkup } from 'react-dom/server';
import { expect,it } from 'vitest';
import { freshArchive,type ArchiveCase,type ArchiveProgress,type ModelId } from '../bplus/archive';
import { RarityKitRoom } from './RarityKitRoom';
import { RarityTargetReceipt, targetProgressHasGap } from './RarityTargetPresentation';

// Unit-only visual fixtures; actual signed state is tested separately by the native authority.
const favorite='r:racket:common:drive' as ModelId;
const other='r:shoes:rare:sprint' as ModelId;
const owned:ArchiveCase={kind:'earned',milestone:'first',tier:1,seq:1,draws:[{id:favorite,duplicate:false}],ppHalf:0,cashCents:0};
const sealed:ArchiveCase={kind:'earned',milestone:'other',tier:1,seq:2,draws:[{id:other,duplicate:true}],ppHalf:0,cashCents:0,rarityTarget:{id:favorite,steps:2,progress:2,reward:false}};
const archive:ArchiveProgress={...freshArchive('sport-stable'),rarityPoolV1:3,rarityTargetV1:{target:favorite,changes:[]},manualMergeV1:{version:1,claims:[]},owned:[favorite,other],equipped:{racket:favorite},cases:[owned,sealed]};
const view=(p:ArchiveProgress,visibleCases:ArchiveCase[])=>renderToStaticMarkup(<RarityKitRoom archive={p} visibleCases={visibleCases} disabled={false} canBuy onBuyCase={()=>undefined} onEquip={()=>undefined}/>);
it('shows only the revealed favorite meter and leaves the older pool presentation unchanged',()=>{
 const closed=view(archive,[owned]);expect(closed).toContain('rk-target-open');expect(closed).toContain('Drive Racket');expect(closed).toContain('0/6');expect(closed).not.toContain('2/6');
 const opened=view(archive,[owned,sealed]);expect(opened).toContain('2/6');
 expect(view({...archive,rarityPoolV1:2,rarityTargetV1:undefined},[owned])).not.toContain('rk-target-open');
});
it('reports only a settled receipt and preserves the distinction between progress and copies',()=>{
 expect(renderToStaticMarkup(<RarityTargetReceipt receipt={owned}/>)).toBe('');
 const two=renderToStaticMarkup(<RarityTargetReceipt receipt={sealed}/>);expect(two).toContain('Double favorite progress');expect(two).toContain('2/6');expect(two).not.toContain('extra exact copy');
 const reward=renderToStaticMarkup(<RarityTargetReceipt receipt={{...sealed,rarityTarget:{id:favorite,steps:2,progress:0,reward:true}}}/>);expect(reward).toContain('+1 extra exact copy');expect(reward).toContain('double progress');
 const natural=renderToStaticMarkup(<RarityTargetReceipt receipt={{...sealed,rarityTarget:{id:favorite,steps:0,progress:0,reward:false}}}/>);expect(natural).toContain('Natural copy · progress reset');
});

it('hides later visible cumulative progress until earlier banked cases are opened',()=>{
 const later={...sealed,seq:3,rarityTarget:{id:favorite,steps:1 as const,progress:3,reward:false}};
 expect(targetProgressHasGap([owned,sealed,later],[owned,later])).toBe(true);expect(targetProgressHasGap([owned,sealed,later],[owned,sealed])).toBe(false);
 const hidden=view({...archive,cases:[owned,sealed,later]},[owned,later]);expect(hidden).toContain('Open waiting cases to see progress');expect(hidden).not.toContain('3/6');
 const reward=renderToStaticMarkup(<RarityTargetReceipt receipt={later} hideTotal/>);expect(reward).toContain('+1 step');expect(reward).not.toContain('3/6');
});
