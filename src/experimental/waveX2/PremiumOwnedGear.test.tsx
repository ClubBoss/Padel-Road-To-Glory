import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, expect, it, vi } from 'vitest';
import { CollectionMasteryProvider, earnedRecord } from '../collectionMastery/context';
import { createArchiveCareer } from '../v10g/sportFirst';
import { ARCHIVE_MODELS, type ArchiveLoadout } from '../bplus/archive';
import { describeAlphaOutfitStyles } from '../bplus/alphaOutfits';
import { masteryChest } from '../bplus/equipmentMastery';
import { compareToEquipped, ordinaryKitBonus, gearDeltaText } from './gearCompare';
import { WaveX2Athlete } from './WaveX2Athlete';

afterEach(()=>vi.unstubAllGlobals());
it('uses actual whole-kit deltas as the primary owned choice and places unchanged next setup beside the worn slot in the visual B wardrobe',()=>{
  const fresh=createArchiveCareer(1000,'sport-stable');
  const ownedAll=ARCHIVE_MODELS.filter(m=>m.tier===1).map(m=>m.id);
  const style=describeAlphaOutfitStyles({owned:ownedAll,equipped:{}}).find(x=>x.tier===1&&x.id==='movement')!;
  const alternate=describeAlphaOutfitStyles({owned:ownedAll,equipped:{}}).find(x=>x.tier===1&&x.id==='precision')!;
  const worn=Object.fromEntries(style.pieces.map(p=>[p.slot,p.id])) as ArchiveLoadout;
  const piece=alternate.pieces.find(p=>worn[p.slot]!==p.id)!;
  const id=worn[piece.slot]!;
  const archive={...fresh.archive!,equipmentMastery:1 as const,outfitStyles:1 as const,outfitPacing:2 as const,
    owned:[...Object.values(worn),piece.id],equipped:worn,
    cases:[{kind:'sport' as const,tier:1 as const,seq:0,draws:[{id,duplicate:true}],cashCents:25,ppHalf:-24,masteryChest:masteryChest(1,false,99)}]};
  const state={...fresh,archive};
  const expected=compareToEquipped(worn,piece.id,archive);
  const base=compareToEquipped(worn,piece.id);
  expect(expected.deltas).not.toEqual(base.deltas);
  const totals=ordinaryKitBonus(archive,worn);
  const noop=vi.fn();
  const render=(visual:boolean,ru=false,review=false)=> {
    vi.stubGlobal('window',{location:{pathname:'/playtest',hostname:'127.0.0.1',
      search:'?closedAlpha1=1&career8=1&world7=1&visualPilot1=1'}});
    return renderToStaticMarkup(<CollectionMasteryProvider value={{variant:visual?2:1,record:earnedRecord('fixture',undefined)}}><WaveX2Athlete
      state={state} playtest clubhouse premiumAthlete convergence beta living experience focusSlot={piece.slot}
      tab="equipment" disabled={false} ru={ru} t={(en,loc)=>ru?loc:en} developmentMatch={{rival:'Mia & Leo',mode:'live',open:noop}}
      onConfirmKitFitting={async()=>true} gearMatch={review?{model:piece.id,rival:'Mia & Leo',mode:'live',open:noop}:undefined}
      onTab={noop} onEquip={noop} onBuyCase={noop} onTrainAxis={noop} onToggleHomeProgram={noop} onCancelHomeProgram={noop}
      onStartCoach={noop} onImproveAxis={noop} onSelectSide={noop} onInviteTrial={noop} onSwitchPartner={noop} onChoosePerk={noop}
      /></CollectionMasteryProvider>);
  };
  const before=JSON.stringify(state), html=render(true);
  expect(html).toContain('data-testid="pv-owned-ordinary-delta"');
  expect(html).toContain(gearDeltaText(expected,false));
  expect(html).toContain('data-testid="pv-worn-ordinary-bonus"');
  expect(html).toContain('+'+totals.agility);
  expect(html.indexOf('athlete-match-setup')).toBeLessThan(html.indexOf('data-testid="wx-cases"'));
  expect(render(true,true)).toContain(gearDeltaText(expected,true));
  const review=render(true,false,true);
  expect(review).toContain('data-testid="pv-ordinary-kit-choice"');
  expect(review).toContain('data-fitting-scope="ordinary-collection"');
  expect(review).toContain('Base bonuses · Quick and protected sets');
  expect(review).toContain('gear-return-matchday');
  expect(render(false,false,true)).not.toContain('data-fitting-scope="ordinary-collection"');
  const legacy=render(false);
  expect(legacy).not.toContain('data-testid="pv-owned-ordinary-delta"');
  expect(legacy).not.toContain('data-testid="pv-worn-ordinary-bonus"');
  expect(legacy).toContain(gearDeltaText(base,false));
  expect(JSON.stringify(state)).toBe(before);
  expect(noop).not.toHaveBeenCalled();
});
