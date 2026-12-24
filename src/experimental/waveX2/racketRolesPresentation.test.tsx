import {renderToStaticMarkup as render} from 'react-dom/server';
import {expect,it} from 'vitest';
import {createArchiveCareer} from '../v10g/sportFirst';
import {CollectionPanel,collectionSummary} from './CollectionPanel';
import {ordinaryKitBonus} from './gearCompare';
import {archiveFamilyId,archiveModelsFor} from '../bplus/archive';
import {archiveModelName} from '../bplus/archiveLabels';
import {KitIcon} from './PlaytestKit';
import {collectionPlan} from '../bplus/collectionPlan';
import {KitComparisonStage} from './EquippedKitSpotlight';
import {mapNativeArchiveToEquipmentLoadout} from '../integratedMatch/contract';
import {ownedCourtArtModel,racketArtOutline} from '../integratedMatch/modelRacketArt';
const drive='1:racket:common:drive', precision='1:racket:common:precision';
const en=(s:string)=>s;
const fresh=createArchiveCareer(1796800400000,'sport-stable');
const archive={...fresh.archive!,racketRolesV1:1 as const,owned:[drive] as (typeof drive|typeof precision)[],equipped:{racket:drive as typeof drive}};

it('shows each same-grade physical racket, not a phantom third item or two required slots',()=>{
  const state={...fresh,archive};
  expect(collectionSummary(state)).toMatchObject({owned:1,total:98,prestige:0});
  expect(collectionPlan(state)[0]).toMatchObject({owned:1,total:21});
  const shelf=render(<CollectionPanel state={state} living t={en} ru={false} onEquip={()=>{}} disabled={false} initialOpen initialPicked={precision}/>);
  expect(shelf).toContain('wx-col-model-'+drive);
  expect(shelf).toContain('wx-col-model-'+precision);
  expect(shelf).not.toContain('wx-col-model-1:racket:common"');
  expect(shelf).toContain('Round');
  const set=render(<CollectionPanel state={state} living t={en} ru={false} onEquip={()=>{}} disabled={false} initialOpen initialView="set"/>);
  expect(set).toMatch(/data-testid="wx-col-grade-common" data-count="1"/);
  expect(archiveModelName(en,drive,true)).toContain('Drive');
  expect(archiveModelName(en,precision,true)).toContain('Precision');
  expect(collectionSummary(fresh).total).toBe(84);
});
it('keeps different, exact silhouettes on cards and in frozen court equipment',()=>{
  expect(render(<KitIcon slot="racket" id={drive}/>)).toContain('data-racket-shape="diamond"');
  expect(render(<KitIcon slot="racket" id={precision}/>)).toContain('data-racket-shape="round"');
  for(const id of [drive,precision] as const) expect(ownedCourtArtModel(mapNativeArchiveToEquipmentLoadout({racket:id}),false)).toBe(id);
  expect(racketArtOutline(drive)).not.toEqual(racketArtOutline(precision));
  expect(render(<KitComparisonStage slot="racket" worn={drive} alternative={precision} t={en}/>)).toContain('Different shape on court.');
  expect(render(<KitComparisonStage slot="racket" worn="1:racket:rare:drive" alternative={drive} t={en}/>)).toContain('Same on-court appearance.');
});

it('publishes the unprotected natural likelihood for a missing second role, not a whole family or dry guarantee',()=>{
  const all=archiveModelsFor(archive).filter(m=>m.tier===1).map(m=>m.id);
  for(const [missing,value,subOne] of [['1:racket:common:drive',6,false],['1:racket:rare:precision',1,false],['1:racket:epic:drive',0,true]] as const){
    const state={...fresh,archive:{...archive,owned:all.filter(id=>id!==missing),dry:{1:12}}};
    expect(collectionPlan(state)[0]).toMatchObject({newChance:value,newChanceUnderOne:subOne});
  }
});

it('shows a fair exchange on Gear at every tier and grade, including half-cent cases',()=>{
  for(const m of archiveModelsFor(archive).filter(m=>m.slot==='racket')) {
    const pilot={...archive,equipmentMastery:1 as const};
    const axes=ordinaryKitBonus(pilot,{racket:m.id});
    const neutral=ordinaryKitBonus(pilot,{racket:archiveFamilyId(m.id)});
    expect(Math.round(100*(axes.power+axes.control))).toBe(Math.round(100*(neutral.power+neutral.control)));
  }
});
