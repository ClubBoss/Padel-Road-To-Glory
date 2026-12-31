import {renderToStaticMarkup} from 'react-dom/server';
import {expect,it,vi,afterEach} from 'vitest';
import {careerWorldUrl} from '../../../scripts/career-world-profile.mjs';
import {freshArchive,type ArchiveCase,type ArchiveProgress,type ModelId} from '../bplus/archive';
import {visibleManualMergeCount,claimManualMerge} from '../bplus/manualMerge';
import {kitItems,kitPoints} from '../bplus/kitPoints';
import {masteryChest} from '../bplus/equipmentMastery';
import {ManualMergeMeter,ManualMergeClaimPanel,manualUpgradePreview} from './ManualMergePresentation';
import {CollectionPanel} from './CollectionPanel';
import {WaveX2Athlete} from './WaveX2Athlete';
import {createArchiveCareer} from '../v10g/sportFirst';
const drive:ModelId='1:racket:common:drive', round:ModelId='1:racket:common:precision', hidden:ModelId='1:shoes:rare';
const receipt=(id:ModelId,seq:number,duplicate=true):ArchiveCase=>({kind:'sport',tier:1,seq,draws:[{id,duplicate}],cashCents:25,ppHalf:-24,masteryChest:masteryChest(1,false,99)});
const copies=[0,1,2,3].map(i=>receipt(drive,i));
const archive:ArchiveProgress={...freshArchive('sport-stable'),equipmentMastery:1,rarityOverlapV1:1,racketRolesV1:1,upgradeTargetV1:2,owned:[drive,round],cases:[...copies,receipt(hidden,6,false)],manualMergeV1:{version:1,claims:[{id:drive,level:2,revision:4,caseCount:1,matchSeq:1}]}};
const t=(en:string)=>en;
afterEach(()=>vi.unstubAllGlobals());
it('shows overflow on exact model and independent same-rarity role',()=>{
 const a=renderToStaticMarkup(<><ManualMergeMeter archive={archive} id={drive} visibleCases={copies}/><ManualMergeMeter archive={archive} id={round} visibleCases={copies}/></>);
 expect(a).toContain('3/2');expect(a).toContain('0/1');expect(a).toContain('Upgrade ready');
 expect(a.match(/Upgrade ready/g)).toHaveLength(1);
});
it('does not reveal an unowned model or unseen duplicate; no false Upgrade button',()=>{
 const b=renderToStaticMarkup(<ManualMergeClaimPanel archive={archive} id={drive} visibleCases={copies.slice(0,2)} disabled={false} claim={async()=>true}/>);
 expect(b).toContain('1/2');expect(b).not.toContain('Upgrade ready');expect(b).not.toContain('x2-cta mm-upgrade');expect(b).toMatch(/data-testid="mm-upgrade"[^>]*disabled/);
});
it('shows the actual ready action only when sufficient revealed copies',()=>{
 const a=renderToStaticMarkup(<ManualMergeClaimPanel archive={archive} id={drive} visibleCases={copies} disabled={false} claim={async()=>true}/>);
 expect(a).toContain('1 copy stays for the next level');
 expect(a).toMatch(/data-testid="mm-upgrade">Upgrade/);expect(a).toContain('x2-cta mm-upgrade');expect(a).not.toContain('Upgrade complete');
});
it('surfaces actual ready models across represented owned slots without disclosing concealed history',()=>{
 vi.stubGlobal('window',{location:careerWorldUrl()});
 const state={...createArchiveCareer(1000,'sport-stable'),archive};
 const a=renderToStaticMarkup(<CollectionPanel living courtNoir reveal initialOpen recordedHistory openedCases={copies} onClaimManualMerge={async()=>true} state={state} ru={false} t={t} disabled={false} onEquip={()=>{}}/>);
 expect(a).toContain('Ready to upgrade');expect(a).toContain('mm-ready-1:racket:common:drive');expect(a).not.toContain('mm-ready-1:racket:common:precision');
 expect(a).not.toContain('Recorded at set #6');
});
it('distinguishes MAX from upgrade ready even with surplus copies',()=>{
 const max:ArchiveProgress={...archive,cases:Array.from({length:13},(_,i)=>receipt(drive,i)),manualMergeV1:{version:1,claims:[2,3,4,5].map((level,i)=>({id:drive,level:level as 2|3|4|5,revision:i+20,caseCount:[1,3,6,10][i]!,matchSeq:10}))}};
 const a=renderToStaticMarkup(<ManualMergeClaimPanel archive={max} id={drive} visibleCases={max.cases} disabled={false} claim={async()=>true}/>);
 expect(a).toContain('MAX');expect(a).not.toContain('data-testid="mm-upgrade"');
});

it('counts actual ready exact models for both Home and Collection, without revealing concealed copies',()=>{
  expect(visibleManualMergeCount(archive,copies)).toBe(1);
  expect(visibleManualMergeCount(archive,copies.slice(0,2))).toBe(0);
  const {manualMergeV1:_,...ordinary}=archive;
  expect(visibleManualMergeCount(ordinary,copies)).toBe(0);
});
it('retains the authoritative manual copy meter on tactile catalogue cells',()=>{
 vi.stubGlobal('window',{location:careerWorldUrl()});
 const state={...createArchiveCareer(1000,'sport-stable'),archive};
 const a=renderToStaticMarkup(<CollectionPanel living courtNoir reveal initialOpen recordedHistory openedCases={copies} onClaimManualMerge={async()=>true} state={state} ru={false} t={t} disabled={false} onEquip={()=>{}}/>);
 const cell=a.match(/<button[^>]*data-testid="wx-col-model-1:racket:common:drive"[^>]*>[\s\S]*?<\/button>/)?.[0];
 expect(cell).toBeDefined();expect(cell).toContain('3 of 2 unclaimed exact copies');expect(cell).toContain('data-testid="mm-meter-1:racket:common:drive"');expect(cell).toContain('3/2');expect(cell).not.toContain('cn-col-copy-1:racket:common:drive');
});

it('points from another Athlete tab back to Gear only while a seen upgrade can be taken',()=>{
  vi.stubGlobal('window',{location:careerWorldUrl()});
  const state={...createArchiveCareer(1000,'sport-stable'),archive}, noOp=()=>{};
  const render=(tab:'equipment'|'training',open:readonly ArchiveCase[],claim:boolean,disabled=false)=>renderToStaticMarkup(<WaveX2Athlete playtest state={state} ru={false} disabled={disabled} tab={tab} t={t}
    sealedCases={archive.cases.filter(c=>!open.includes(c))} onClaimManualMerge={claim?async()=>true:undefined}
    onTab={noOp} onEquip={noOp} onBuyCase={noOp} onTrainAxis={noOp} onToggleHomeProgram={noOp} onCancelHomeProgram={noOp} onBuyHomeEquipment={noOp}
    onStartCoach={noOp} onImproveAxis={noOp} onSelectSide={noOp} onInviteTrial={noOp} onSwitchPartner={noOp} onChoosePerk={noOp}/>);
  expect(render('training',copies,true)).toMatch(/data-testid="wx-subtab-cue-equipment"[^>]*aria-label="1 gear upgrade ready"[^>]*>Up</);
  expect(render('equipment',copies,true)).not.toContain('wx-subtab-cue-equipment');
  expect(render('training',copies.slice(0,2),true)).not.toContain('wx-subtab-cue-equipment');
  expect(render('training',copies,false)).not.toContain('wx-subtab-cue-equipment');
  expect(render('training',copies,true,true)).not.toMatch(/data-testid="wx-subtab-cue-equipment"[^>]*aria-label="1 gear upgrade ready"/);
});

it('quotes the next real kit level before taking it and exactly matches the claim, without predicting from hidden duplicates',()=>{
 const state={...createArchiveCareer(1000,'sport-stable'),archive};
 const peek=manualUpgradePreview(archive,drive,copies)!;
 expect(peek.from).toBe(2);expect(peek.to).toBe(3);
 expect(peek.after.power).toBeGreaterThan(peek.before.power);
 expect(manualUpgradePreview(archive,drive,copies.slice(0,2))).toBeUndefined();
 expect(manualUpgradePreview(archive,round,copies)).toBeUndefined();
 const next=claimManualMerge(state,drive,2,archive.revision);
 expect(kitPoints(kitItems(next.archive!,{racket:drive}))).toEqual(peek.after);
 expect(archive.manualMergeV1!.claims).toHaveLength(1);
 const html=renderToStaticMarkup(<ManualMergeClaimPanel archive={archive} id={drive} visibleCases={copies} disabled={false} claim={async()=>true}/>);
 expect(html).toContain('data-testid="mm-upgrade-preview"');expect(html).toContain('Gain if worn');
 expect(html).not.toContain('Upgrade complete');
});
