import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import type { ComponentProps } from 'react';
import { freshSkillWeb } from '../skillWeb/careerPlan';
import type { ArchiveCase, ModelId, ArchiveSlot } from '../bplus/archive';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CollectionMasteryProvider, earnedRecord } from '../collectionMastery/context';
import { careerWorldUrl } from '../../../scripts/career-world-profile.mjs';
import { createArchiveCareer } from '../v10g/sportFirst';
import { freshRpg } from '../../lib/legacies/progression';
import { WaveX2Athlete } from './WaveX2Athlete';
import { GearTile } from '../careerWorld/GearTile';
import { CaseShopHero } from '../careerWorld/CaseInside';
import { compareToEquipped } from './gearCompare';

// Disposable presentation fixture: not a saved career or earned-progress claim.
const noop=()=>{};
const fresh=createArchiveCareer(1000,'sport-stable');
const state={...fresh,archive:{...fresh.archive!,equipmentMastery:1 as const,owned:['1:jersey:common' as const],equipped:{jersey:'1:jersey:common' as const}}};
const rpg=freshRpg();
function render(tab:'equipment'|'training',full=true, fixture: typeof fresh = state, focusSlot: ArchiveSlot = 'jersey', extra?: Partial<ComponentProps<typeof WaveX2Athlete>>){
  vi.stubGlobal('window',{location:full?careerWorldUrl():{pathname:'/playtest',hostname:'127.0.0.1',search:'?visualPilot1=1'}});
  return renderToStaticMarkup(<CollectionMasteryProvider value={{variant:2,record:earnedRecord('fixture',undefined)}}>
    <WaveX2Athlete state={fixture} playtest gearTiles={full} premiumAthlete clubhouse living convergence experience curve={{requirement:()=>40,bonus:()=>0}} playingRpg={rpg} convergenceGearRanks={{power:2,agility:0,control:0}}
      tab={tab} disabled={false} ru={false} t={en=>en} focusSlot={focusSlot} earthTraining={<span data-testid="earth-drill-fixture"/>}
      progressionPanel={<section data-testid="wx-athlete-progression">Actual attributes</section>} equipmentMasteryPanel={<div>merge</div>}
      onTab={noop} onEquip={noop} onBuyCase={noop} onTrainAxis={noop} onToggleHomeProgram={noop} onCancelHomeProgram={noop}
      onStartCoach={noop} onImproveAxis={noop} onSelectSide={noop} onInviteTrial={noop} onSwitchPartner={noop} onChoosePerk={noop}
      onConfirmKitFitting={async()=>false} {...extra}/></CollectionMasteryProvider>);
}
afterEach(()=>vi.unstubAllGlobals());
describe('Court Noir athlete presentation',()=>{
  it('keeps cases, collection and workshop discoverable and nests the real fitting, Merge and stats in the isolated workshop',()=>{
    const html=render('equipment');
    expect(html).toContain('data-court-noir-athlete="true"');
    expect(html).toContain('data-testid="cn-gear-workshop"');
    expect(html).toContain('data-testid="cn-locker-selection"');
    expect(html).toContain('data-testid="cn-locker-item-details"');
    expect(html).toContain('data-testid="cw-tool-cases"');
    expect(html).toContain('data-testid="wx-collection-shortcut"');
    expect(html).toContain('data-testid="cw-tool-upgrade"');
    expect(html).toContain('data-testid="equipment-mastery"');
    expect(html).toContain('data-testid="wx-kit-fit-unavailable"');
    expect(html).toContain('data-testid="cw-tool-fit"');
    expect(html).toContain('data-testid="cw-tool-stats"');
    expect(html.indexOf('data-testid="cw-tool-cases"')).toBeLessThan(html.indexOf('data-testid="wx-slot-detail"'));
    expect(html).toContain('data-testid="cn-worn-details"');
    expect(html).toContain('Exact base bonuses');
    expect(html).toContain('data-testid="wx-buy-case"');
  });
  it('offers a direct compare control on the actual selected item only when owned alternatives exist',()=>{
    const fixture={...state,archive:{...state.archive,owned:['1:jersey:common' as const,'1:jersey:rare' as const]}};
    expect(render('equipment',true,fixture)).toContain('data-testid="cn-compare-owned"');
    expect(render('equipment',true,fixture)).toContain('Compare 1 owned option');
    expect(render('equipment',true,fixture)).toContain('data-testid="cn-locker-one-option"');
    expect(render('equipment')).not.toContain('data-testid="cn-compare-owned"');
  });
  it('uses icon directions and accessible comparison verdict instead of an overlapping Better badge in Court Noir',()=>{
    const id:ModelId='1:jersey:common';
    const comparison=compareToEquipped({},id);
    const renderTile=(minimalOpen:boolean,open=false)=>renderToStaticMarkup(<GearTile id={id} grade="common" name="Backyard Rally" level="I" comparison={comparison} open={open} minimalOpen={minimalOpen} onToggle={noop} t={en=>en} ru={false}/>);
    const closed=renderTile(true),opened=renderTile(true,true),legacy=renderTile(false);
    expect(closed).toContain('data-verdict="starter"');
    expect(closed).toContain('aria-label="Compare: Backyard Rally. vs starter,');
    expect(closed).toContain('class="cw-moves"');
    expect(closed).toContain('data-dir="up"');
    expect(closed).not.toContain('cw-tile-upgrade');
    expect(opened).not.toContain('cw-tile-upgrade');
    expect(legacy).toContain('cw-tile-upgrade');
  });
  it('shows the exact same copy ledger as a selected-item progress meter and separates named set progress',()=>{
    const html=render('equipment');
    expect(html).toMatch(/data-testid="cn-merge-progress"[^>]+value="0"[^>]+max="1"|data-testid="cn-merge-progress"[^>]+max="1"[^>]+value="0"/);
    expect(html).toContain('0/1 copies to Level 2');
    expect(html).toContain('data-testid="cn-set-progress"');
    expect(html).toContain('1/6 slots');
    expect(html).not.toContain('data-testid="wx-collection-summary"');
    expect(html).not.toContain('cn-case-options');
  });
  it('counts six exact-rarity collection families separately from exact-model Merge copies',()=>{
    const drive: ModelId='1:racket:common:drive', precision: ModelId='1:racket:common:precision';
    const owned: ModelId[]=[drive,precision,'1:jersey:common','1:shorts:common','1:wristband:common','1:shoes:common','1:overgrip:rare','2:overgrip:common'];
    const receipt=(id:ModelId,seq:number):ArchiveCase=>({kind:'sport',seq,tier:1,draws:[{id,duplicate:true}],ppHalf:0,cashCents:25,masteryChest:{version:1,pricePpHalf:24,bonusPpHalf:0}});
    for (const [copies,label] of [[0,'0/1 copies to Level 2'],[1,'1/3 copies to Level 3'],[3,'3/6 copies to Level 4'],[10,'Maximum level']] as const) {
      const fixture={...fresh,archive:{...fresh.archive!,equipmentMastery:1 as const,racketRolesV1:1 as const,owned,equipped:{racket:drive},cases:[receipt(precision,1),...Array.from({length:copies},(_,i)=>receipt(drive,2+i))]}};
      const html=render('equipment',true,fixture,'racket');
      expect(html).toContain('Common collection');
      expect(html).toContain('5/6 slots');
      expect(html).toContain(label);
      if(copies===10) expect(html).not.toContain('data-testid="cn-merge-progress"');
    }
  });
  it('retains all four axis controls, actual training and earned points while using exercise art',()=>{
    const html=render('training');
    for(const axis of ['power','agility','control','endurance'])expect(html).toContain(`data-testid="wx-axis-${axis}"`);
    expect(html).toContain('data-testid="cn-drill-art"');
    expect(html).toContain('/assets/career-art/gym/power-0.webp');
    for(const kind of ['coach','home','focus'])expect(html).toContain(`data-testid="wx-pick-${kind}-power"`);
    expect(html.match(/class="tc-start"/g)).toHaveLength(1);
    // The same total as the attribute tile above: base 4 plus development 2.
    expect(html).toMatch(/data-testid="training-rank">6 .*?> 7</);
    expect(html).toContain('0/40 effort');
    expect(html).toContain('data-testid="cw-tool-drills"');
    expect(html).toContain('data-testid="wx-athlete-progression"');
    expect(html).toContain('data-testid="cn-profile-poster"');
    expect(html).toContain('data-testid="cn-profile-primary"');
  });
  it('hides only an empty Training Goals tool, including the two actual saved Arena tours',()=>{
    const signed=(name:string)=>{
      const row=JSON.parse(gunzipSync(readFileSync(`scripts/qa/fixtures/v7-signed-careers/${name}.json.gz`)).toString());
      const save=JSON.parse(JSON.parse(row.payload).payload);
      return {state:JSON.parse(JSON.parse(save.delta).payload) as typeof fresh,rpg:save.rpg};
    };
    for (const name of ['0-35','0-130']) {
      const {state,rpg}=signed(name);
      expect(state.tour?.active).toBeTruthy();
      const html=render('training',true,state,'jersey',{livingTraining:<div>Actual training</div>,playingRpg:rpg,door:()=>true});
      expect(html).not.toContain('data-testid="cw-tool-goals"');
      expect(html).not.toContain('Training goals and plans');
      expect(html).toContain('Actual training');
    }
    const early=signed('0-12');
    const html=render('training',true,early.state,'jersey',{livingTraining:<div>Actual training</div>,playingRpg:early.rpg,door:()=>true,careerBuildCard:<section data-testid="wx-career-build">Available focus</section>});
    expect(html).toContain('data-testid="cw-tool-goals"');
    expect(html).toContain('Available focus');
  });
  it('uses the direct Skill Web entry only when that TEST has its real talents panel; ordinary Attributes keep their dialog',()=>{
    const extra={livingTraining:<div>Training</div>,door:()=>true,talentWorkbench:<div>Actual talents</div>};
    const alpha=render('training',true,state,'jersey',{...extra,playingRpg:{...rpg,xp:12,skillWebV1:freshSkillWeb()},progressionPanel:<button>Skill web · 1 SP</button>});
    const shortcut=alpha.match(/<button[^>]*data-testid="cw-skill-web-shortcut"[^>]*>/)?.[0];
    expect(shortcut).toContain('Open Skill Web');
    expect(shortcut).not.toContain('aria-haspopup');
    expect(alpha).toContain('point · Skill Web');
    expect(alpha).not.toContain('Skill web · 1 SP');
    const ordinary=render('training',true,state,'jersey',extra);
    expect(ordinary).toMatch(/<button[^>]*data-testid="cw-tool-attributes"[^>]*aria-haspopup="dialog"/);
    expect(ordinary).not.toContain('cw-skill-web-shortcut');
    expect(ordinary).toContain('Actual attributes');
  });
  it('presents an authored case shop with actual readable base odds, cost and existing disabled purchase',()=>{
    const html=render('equipment');
    expect(html).toContain('data-testid="cn-shop-hero"');
    expect(html).toContain('data-testid="cn-case-odds"');
    expect(html).toContain('<strong>Base rarity odds</strong>');
    expect(html).toMatch(/<details[^>]*data-testid="cn-case-odds-drawer"[^>]*><summary[^>]*>[\s\S]*?Base rarity odds[\s\S]*?<\/summary>/);
    expect(html).not.toMatch(/<details[^>]*data-testid="cn-case-odds-drawer"[^>]*\bopen(?:=""|\s|>)/);
    expect(html).toContain('Specific item not guaranteed');

    expect(html).toContain('Discovery and guarantees can change the next draw.');
    expect(html).toContain('data-testid="cn-case-contents" id="cn-case-contents-note"');
    expect(html).toMatch(/aria-describedby="cn-case-contents-note[^"]*" data-testid="wx-buy-case"/);
    expect(html).toContain('1 random item');
    expect(html).toContain('$0.25');
    expect(html).toContain('Bonus PP chance');
    expect(html.match(/data-testid="cn-case-contents"/g)).toHaveLength(1);

    for(const grade of ['common','rare','epic'])expect(html).toContain(`data-grade="${grade}"`);
    expect(html).toContain('80%');
    expect(html).toContain('19%');
    expect(html).toMatch(/data-testid="wx-buy-case"[^>]+disabled/);
    expect(html).toContain('data-testid="cn-workshop-focus"');
    expect(html).toContain('Counted sets');
    expect(html).toMatch(/data-testid="wx-pp-sets"[^>]*>[\s\S]*?data-testid="cn-counted-sets"/);
  });
  it('does not add any Court Noir markup to the older visual-only profile',()=>{
    for(const tab of ['equipment','training'] as const){
      const html=render(tab,false);
      expect(html).not.toContain('data-court-noir-athlete');
      expect(html).not.toContain('cn-gear-workshop');
      expect(html).not.toContain('cn-drill-art');
    }
  });
});

it('keeps a sealed earned duplicate out of the visible copy meter and collection history without touching the purchase ledger',()=>{
  vi.stubGlobal('window',{location:careerWorldUrl()});
  const id:ModelId='1:jersey:common';
  const sealed:ArchiveCase={kind:'earned',milestone:'milestone:first-win',seq:42,tier:1,draws:[{id,duplicate:true}],ppHalf:0,cashCents:25,masteryChest:{version:1,pricePpHalf:0,bonusPpHalf:0}};
  const waited={...state,archive:{...state.archive,cases:[sealed]}};
  const view=renderToStaticMarkup(<CollectionMasteryProvider value={{variant:2,record:earnedRecord('fixture',undefined)}}><WaveX2Athlete state={waited} sealedCases={[sealed]} playtest gearTiles premiumAthlete clubhouse living convergence experience tab="equipment" focusSlot="jersey" disabled={false} ru={false} t={en=>en}
    onTab={noop} onEquip={noop} onBuyCase={noop} onTrainAxis={noop} onToggleHomeProgram={noop} onCancelHomeProgram={noop} onStartCoach={noop} onImproveAxis={noop} onSelectSide={noop} onInviteTrial={noop} onSwitchPartner={noop} onChoosePerk={noop}/></CollectionMasteryProvider>);
  expect(view).toContain('0/1 copies to Level 2');
  expect(view).not.toContain('Recorded at set #42');
  expect(waited.archive.cases[0]?.draws).toHaveLength(1);
});

it('Wave B: renders truthful side default/pinned state and Court Noir later-partner preview without inventing unlock actions',()=>{
  vi.stubGlobal('window',{location:careerWorldUrl()});
  const stage1={...state,cleared:1,athlete:{...state.athlete,preferredSide:'right' as const}};
  const renderPartner=(ownSide?:'left'|'right',ru=false,fixture=stage1)=>renderToStaticMarkup(
    <CollectionMasteryProvider value={{variant:2,record:earnedRecord('fixture',undefined)}}>
      <WaveX2Athlete state={fixture} playtest truthUi gearTiles premiumAthlete clubhouse living convergence experience curve={{requirement:()=>40,bonus:()=>0}} playingRpg={rpg}
        tab="partner" ownSide={ownSide} disabled={false} ru={ru} t={(en,r)=>ru?r:en}
        onTab={noop} onEquip={noop} onBuyCase={noop} onTrainAxis={noop} onToggleHomeProgram={noop} onCancelHomeProgram={noop}
        onStartCoach={noop} onImproveAxis={noop} onSelectSide={noop} onInviteTrial={noop} onSwitchPartner={noop} onChoosePerk={noop}/>
    </CollectionMasteryProvider>,
  );
  const unset=renderPartner(undefined,false);
  expect(unset).toContain('data-noir-side="true"');
  expect(unset).toContain('Default: Right');
  expect(unset).toMatch(/data-default-side="true"[^>]*data-testid="wx-side-right"/);
  expect(unset).toMatch(/aria-checked="false"[^>]*data-default-side="true"[^>]*data-testid="wx-side-right"/);
  expect(unset).toContain('data-testid="cw-tool-later"');
  expect(unset).toContain('data-noir-future-partner="true"');
  expect(unset).toContain('Unlocks after second club title');
  const sofiaCard=unset.split('data-testid="wx-partner-partner_sofia"')[1]?.split('</article>')[0] ?? '';
  expect(sofiaCard).toMatch(/data-testid="wx-partner-role-partner_sofia"[^>]*>.*(?:Defensive anchor|Complements your Power)/);
  expect(sofiaCard.indexOf('wx-partner-role-partner_sofia')).toBeLessThan(sofiaCard.indexOf('wx-trial-partner_sofia'));
  expect(sofiaCard.indexOf('wx-trial-partner_sofia')).toBeLessThan(sofiaCard.indexOf('<details'));
  expect(unset).toMatch(/<details[^>]*class="[^"]*r9-current-summary-card[^"]*"[^>]*data-testid="wx-partner-partner_mateo"/);
  expect(sofiaCard).toContain('Queue trial set');
  expect(unset).toContain('data-testid="cn-duo-poster"');
  expect(sofiaCard).toContain('r9-candidate-stage');
  expect(sofiaCard).toContain('Current → candidate');
  expect(sofiaCard).toContain('data-testid="pv-partner-tradeoff-control"');
  expect(unset).toMatch(/data-testid="wx-partner-role-partner_lucas"[^>]*>.*(?:Tactical playmaker|Complements your Agility)/);
  const fromStart=renderPartner(undefined,false,{...stage1,cleared:0});
  const lucasCard=fromStart.split('data-testid="wx-partner-partner_lucas"')[1]?.split('</article>')[0];
  expect(lucasCard).toContain('Unlocks after second club title');
  expect(fromStart).toContain('Unlocks after first club title');
  const pinned=renderPartner('left',false);
  expect(pinned).toContain('Pinned: Left');
  expect(pinned).toMatch(/aria-checked="true"[^>]*data-testid="wx-side-left"/);
  const ruHtml=renderPartner(undefined,true);
  expect(ruHtml).not.toContain('data-noir-future-partner');
  expect(ruHtml).not.toContain('data-noir-side');
});

it('makes affordability and the after-price balance explicit without treating a bonus as guaranteed',()=>{
  const missing=renderToStaticMarkup(<CaseShopHero tier={1} series="Backyard" pp={2} price={12} casual/>);
  const affordable=renderToStaticMarkup(<CaseShopHero tier={1} series="Backyard" pp={29} price={12} casual/>);
  expect(missing).toContain('2/12 PP');
  expect(missing).toContain('10 more PP needed');
  expect(missing).not.toContain('After price');
  expect(affordable).toContain('29 PP');
  expect(affordable).toContain('17 PP');
  expect(affordable).toContain('17 PP left before bonus');
  expect(renderToStaticMarkup(<CaseShopHero tier={1} series="Backyard" pp={29} price={12}/>)).not.toContain('left before bonus');
});

it('suppresses only the insignia sibling during an active non-summary paid reveal, not the ordinary catalogue',()=>{
  const css=readFileSync(new URL('./courtNoirCollection.css',import.meta.url),'utf8');
  // Summary and normal collection must not match: only the sibling of an active reveal is hidden.
  expect(css).toMatch(/\.cn-collection-shell:has\(\.cn-paid-receipt:not\(\[data-page='summary'\]\)\)\s*\+\s*\[data-testid='alpha-outfit-insignias'\]\s*\{\s*display:none;/);
});

it('hides catalogue navigation during active paid case reveal despite the career tablist display rule',()=>{
  const css=readFileSync(new URL('./courtNoirCollection.css',import.meta.url),'utf8');
  expect(css).toMatch(/\.x2\.x2\.x2\.x2\.x2\.x2\.x2\.x2\[data-court-noir\] \[data-court-noir-athlete\] \[data-cn-collection\]:has\(\[data-cn-past-case\] \.cn-paid-receipt:not\(\[data-page='summary'\]\)\) \.x2-col-body > \.x2-seg\[role='tablist'\]\s*\{\s*display\s*:\s*none\s*!important;/);
});

it('shows Coach, Home and Long drill before the trainer sheet, once each, without changing legacy or RU',()=>{
  const html=render('training');
  expect(html).toContain('data-testid="cn-drills-sheet"');
  expect(html).toContain('data-axis="power"');
  expect(html).toContain('data-axis="endurance"');
  const order=['wx-pick-coach-power','wx-pick-home-power','wx-pick-focus-power','cn-drills-sheet'].map(id=>html.indexOf(`data-testid="${id}"`));
  expect(order).toEqual([...order].sort((a,b)=>a-b));
  expect(html).toContain('2 of 2 free visits');
  expect(html).not.toContain('cn-drill-choice-card');
  const legacy=render('training',false);
  expect(legacy).not.toContain('data-testid="cn-drills-sheet"');
});

it('separates the three equipped court references from all item-level controls without removing either',()=>{
  const html=render('equipment');
  expect(html).toContain('data-testid="cw-tool-item-levels"');
  expect(html.indexOf('data-testid="cw-tool-stats"')).toBeLessThan(html.indexOf('data-testid="cn-kit-glance"'));
  expect(html.indexOf('data-testid="cw-tool-item-levels"')).toBeLessThan(html.indexOf('data-testid="equipment-mastery"'));
  expect(html.indexOf('data-testid="cn-kit-glance"')).toBeLessThan(html.indexOf('data-testid="equipment-mastery"'));
});

it('shows six distinct worn or starter slot cards with actual per-model copies, level, and exact rarity kept separate',()=>{
 const id:ModelId='1:jersey:common';
 const receipt=(seq:number):ArchiveCase=>({kind:'sport',seq,tier:1,draws:[{id,duplicate:true}],ppHalf:0,cashCents:25,masteryChest:{version:1,pricePpHalf:24,bonusPpHalf:0}});
 const fixture={...state,archive:{...state.archive,cases:[receipt(1)]}};
 const html=render('equipment',true,fixture);
 const jersey=html.match(/<button[^>]*data-testid="wx-slot-jersey"[^>]*>[\s\S]*?<\/button>/)?.[0]??'';
 const starter=html.match(/<button[^>]*data-testid="wx-slot-racket"[^>]*>[\s\S]*?<\/button>/)?.[0]??'';
 expect(html.match(/data-cn-slot-card="true"/g)).toHaveLength(6);
 expect(jersey).toContain('Level 2');
 expect(jersey).toContain('1/3 exact copies');
 expect(jersey).toContain('data-cn-copy-progress="1/3"');
 expect(jersey).toContain('aria-pressed="true"');
 expect(starter).toContain('Starter');
 expect(starter).not.toContain('data-cn-copy-progress');
 expect(starter).not.toContain('Level 1');
 const noNoir=render('equipment',false,fixture);
 expect(noNoir).not.toContain('data-cn-slot-card');
});
