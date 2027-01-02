import { renderToStaticMarkup } from 'react-dom/server';
import { expect,it } from 'vitest';
import { freshArchive,type ArchiveCase,type ArchiveProgress,type ModelId } from '../bplus/archive';
import { RarityKitRoom, rarityCollectionGoal, rarityDiscoveryText } from './RarityKitRoom';
import { rarityPoolOdds } from '../bplus/rarityPool';
import { freshSmoothEconomy } from '../economyPilot/comparableEconomy';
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

it('offers the already-verified next setup from the V7 earned comparison without forcing equipment',()=>{
 const v7={...archive,rarityPoolV1:7 as const};
 const render=(p:ArchiveProgress, enabled=true, confirmed=true)=>renderToStaticMarkup(<RarityKitRoom archive={p} visibleCases={p.cases} disabled={!enabled} canBuy onBuyCase={()=>undefined} onEquip={()=>undefined}
   onEquipConfirmed={confirmed?async()=>true:undefined} review={{model:other,rival:'Lina & Hugo',open:()=>{}}}/>);
 const html=render(v7);
 expect(html).toContain('data-testid="rk-keep-setup"');
 expect(html).toContain('Keep &amp; setup');
 expect(html).toContain('Equip &amp; setup');
 expect(html).toContain('Lina &amp; Hugo');
 expect(html).toContain('gear-return-matchday');
 expect(render(v7,true,false)).not.toContain('Equip &amp; setup');
 expect(render({...v7,equipped:{shoes:other}})).toContain('rk-worn-setup');
 const legacy=render(archive);
 expect(legacy).not.toContain('rk-keep-setup');
 expect(legacy).not.toContain('Equip &amp; setup');
 expect(render(v7,false)).toMatch(/data-testid="rk-keep-setup" disabled/);
});

it('explains an actual V7 shortfall without pretending every disabled case is a funds problem',()=>{
 const render=(p:ArchiveProgress,canBuy:boolean,disabled=false,tourActive=false)=>renderToStaticMarkup(<RarityKitRoom archive={p} visibleCases={p.cases} disabled={disabled} canBuy={canBuy} tourActive={tourActive} onBuyCase={()=>undefined} onEquip={()=>undefined}/>);
 const v7={...archive,rarityPoolV1:7 as const,ppHalf:20};
 expect(render(v7,false)).toMatch(/data-testid="rk-buy-case" data-shortage="true" disabled="">18 PP · Need 8 more/);
 expect(render(v7,false,true)).toMatch(/data-testid="rk-buy-case" data-shortage="true" disabled="">Unavailable · Need 8 more PP/);
 expect(render({...v7,ppHalf:6},false,true)).toContain('Unavailable · Need 15 more PP');
 expect(render({...v7,ppHalf:6},false,true,true)).toMatch(/data-shortage="true" data-unavailable="true" disabled="">18 PP · Need 15 more · after tour/);
 expect(render({...v7,ppHalf:36},false,true,true)).toMatch(/data-unavailable="true" disabled="">Open case · after tour/);
 expect(render({...v7,ppHalf:36},false)).not.toContain('Need ');
 expect(render({...v7,ppHalf:36},true)).toMatch(/data-testid="rk-buy-case">Open case · 18 PP/);
 expect(render({...v7,rarityPoolV1:6},false)).not.toContain('Need ');
});

it('uses the closest existing series of six visible slots, not a hidden sealed item or new reward',()=>{
 const v7={...archive,rarityPoolV1:7 as const,owned:[favorite,other]};
 const goal=rarityCollectionGoal(v7,[favorite]);
 expect(goal?.series).toMatchObject({rarity:'common',complete:0,have:1});
 expect(goal?.model).toMatchObject({slot:'shoes',rarity:'common'});
 expect(rarityCollectionGoal({...v7,rarityPoolV1:6},[favorite])).toBeUndefined();
 const collection=renderToStaticMarkup(<RarityKitRoom archive={v7} visibleCases={[owned]} disabled={false}
  canBuy onBuyCase={()=>undefined} onEquip={()=>undefined} focusSlot="racket"/>);
 expect(collection).toContain('data-testid="rk-next-series"');
 expect(collection).toContain('Find Sprint Shoes');
 expect(collection).toContain('aria-label="Series slots collected"');
 expect(collection).not.toContain('1/108 collected');
 expect(collection.indexOf('data-testid="rk-next-series"')).toBeLessThan(collection.indexOf('data-testid="rk-target-open"'));
 expect(collection.indexOf('data-testid="rk-target-open"')).toBeLessThan(collection.indexOf('class="rk-grid"'));
 expect(collection).toContain('Browse all models');
 expect(collection).toContain('Choose slot');
 const legacy=renderToStaticMarkup(<RarityKitRoom archive={archive} visibleCases={[owned]} disabled={false}
  canBuy onBuyCase={()=>undefined} onEquip={()=>undefined} focusSlot="racket"/>);
 expect(legacy).toContain('1/108 collected');
 expect(legacy).not.toContain('data-testid="rk-next-series"');
});

it('describes exact natural rarity odds without promising a model, including the guaranteed next-case exclusion',()=>{
 const v7={...archive,rarityPoolV1:7 as const};
 const natural=rarityPoolOdds({cases:[]});
 expect(rarityDiscoveryText('ultra',natural.ultra)).toEqual({label:'0.05% Ultra chance',note:'Next-case rarity chance, not this exact model.'});
 const pity=rarityPoolOdds({...v7,cases:Array.from({length:29},()=>owned)});
 expect(rarityDiscoveryText('common',pity.common)).toEqual({label:'0% Common chance',note:'Not available in the next case: the Legendary+ guarantee is active.'});
 expect(rarityDiscoveryText('legendary',pity.legendary).label).toBe('99.95% Legendary chance');
});


it('shows rental as presentation only in the admitted Court Noir scope; old kit ownership is unchanged',()=>{
 const render=(rentalPresentation:boolean)=>renderToStaticMarkup(<RarityKitRoom archive={archive} visibleCases={[owned]} disabled={false} canBuy onBuyCase={()=>undefined} onEquip={()=>undefined} rentalPresentation={rentalPresentation}/>);
 const ordinary=render(false),alpha=render(true);
 expect(ordinary).not.toContain('data-rental');
 expect(ordinary.match(/Not equipped/g)).toHaveLength(5);
 expect(alpha).toContain('data-rental-presentation="true"');
 expect(alpha.match(/data-rental="true"/g)).toHaveLength(4);
 const headwear=alpha.match(/<button[^>]*data-testid="rk-slot-wristband"[^>]*>.*?<\/button>/)?.[0];
 expect(headwear).toContain('Not equipped');
 expect(headwear).not.toContain('data-rental');
 expect(headwear).not.toContain('<img');
 expect(headwear).not.toContain('data-owned');
 expect(alpha.match(/data-owned="true"/g)).toHaveLength(1);
 expect(alpha).toContain('data-testid="rk-item-r:racket:common:drive" data-owned="true"');
 expect(alpha).not.toMatch(/data-rental="true"[^>]+data-owned/);
});

it('fair-v4 worn gear details explain optional favorite steps with the existing one-target selection only',()=>{
 const fair:ArchiveProgress={...archive,rarityPoolV1:7,comparableEconomyV1:freshSmoothEconomy(3),
   rarityTargetV1:{target:null,changes:[]},cases:[owned],owned:[favorite],equipped:{racket:favorite}};
 const render=(p:ArchiveProgress,visible:ArchiveCase[]=p.cases,disabled=false)=>renderToStaticMarkup(<RarityKitRoom archive={p} visibleCases={visible}
   disabled={disabled} canBuy onBuyCase={()=>undefined} onEquip={()=>undefined} onRarityTarget={async()=>true}
   review={{model:favorite,rival:'Nora & Sam',open:()=>{}}}/>);
 const detail=(html:string)=>html.match(/<section[^>]*data-testid="rk-detail-favorite"[^>]*>.*?<\/section>/)?.[0]??'';
 const choose=detail(render(fair));
 expect(choose).toContain('0/6 steps');expect(choose).toContain('One extra exact copy at 6');
 expect(choose).toContain('Make favorite');expect(choose).toContain('Future cases only');
 expect(render(fair).indexOf('data-testid="rk-worn-setup"')).toBeLessThan(render(fair).indexOf('data-testid="rk-detail-favorite"'));
 expect(detail(render(fair,[owned],true))).toMatch(/data-testid="rk-target-from-detail" disabled/);
 const active:ArchiveProgress={...fair,rarityTargetV1:{target:favorite,changes:[]},cases:[owned,sealed]};
 const chosen=detail(render(active));expect(chosen).toContain('Your favorite');expect(chosen).toContain('2/6 steps');expect(chosen).not.toContain('Make favorite');
 const later={...sealed,seq:3,rarityTarget:{id:favorite,steps:1 as const,progress:3,reward:false}};
 const hidden=detail(render({...active,cases:[owned,sealed,later]},[owned,later]));
 expect(hidden).toContain('Open older waiting cases');expect(hidden).not.toContain('3/6 steps');
 const switchTo=detail(render({...fair,cases:[owned,{...owned,seq:2,draws:[{id:other,duplicate:false}]}],owned:[favorite,other],rarityTargetV1:{target:other,changes:[]}}));
 expect(switchTo).toContain('Replace favorite');expect(switchTo).not.toContain('Make favorite');
 expect(detail(render({...fair,comparableEconomyV1:freshSmoothEconomy(2)}))).toBe('');
 expect(detail(render({...fair,comparableEconomyV1:undefined}))).toBe('');
 expect(detail(render({...fair,equipped:{}}))).toBe('');
});
