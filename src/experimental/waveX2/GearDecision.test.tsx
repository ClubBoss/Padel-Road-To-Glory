import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { decodeCandidate } from '../liveSettlement/candidateSave';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, expect, it, vi } from 'vitest';
import { ARCHIVE_MODELS, type ArchiveCase, type ArchiveLoadout } from '../bplus/archive';
import { CollectionMasteryProvider, earnedRecord } from '../collectionMastery/context';
import { createArchiveCareer } from '../v10g/sportFirst';
import { describeAlphaOutfitStyles } from '../bplus/alphaOutfits';
import { compareToEquipped, gearDeltaText } from './gearCompare';
import { ReceiptDraws } from './GearDecision';

it.each([false, true])('preserves one credited duplicate cash row and no duplicate equip action, ru=%s', ru => {
  const receipt = {
    tier: 1, kind: 'sport', seq: 2, draws: [{ id: '1:jersey:rare', duplicate: true }, { id: '1:overgrip:common', duplicate: false }],
    cashCents: 125, ppHalf: 0,
  } satisfies ArchiveCase;
  const action = vi.fn<NonNullable<Parameters<typeof ReceiptDraws>[0]['action']>>(() => null);
  const html = renderToStaticMarkup(<ReceiptDraws receipt={receipt} equipped={{}} ru={ru}
    resultCash="included" t={(en, local) => ru ? local : en} action={action} />);
  expect(html).toContain('/assets/unified-career/reward-rare.webp');
  expect(html).toContain('/assets/unified-career/reward-common.webp');
  expect(html.match(/data-testid="alpha-item-identity"/g)).toHaveLength(2);
  expect(html.match(/data-testid="wx-duplicate-cash"/g)).toHaveLength(1);
  expect(action).toHaveBeenCalledOnce();
  expect(action.mock.calls[0]).toEqual([receipt.draws[1], expect.anything()]);
});

afterEach(()=>vi.unstubAllGlobals());

it.each([false,true])('shows whole-kit ordinary Live gear impact without altering the legacy receipt action authority, ru=%s',ru=>{
  const fresh=createArchiveCareer(1000,'sport-stable');
  const owned=ARCHIVE_MODELS.filter(m=>m.tier===1).map(m=>m.id);
  const styles=describeAlphaOutfitStyles({owned,equipped:{}});
  const movement=styles.find(x=>x.tier===1&&x.id==='movement')!;
  const precision=styles.find(x=>x.tier===1&&x.id==='precision')!;
  const equipped=Object.fromEntries(movement.pieces.map(p=>[p.slot,p.id])) as ArchiveLoadout;
  const piece=precision.pieces.find(p=>equipped[p.slot]!==p.id)!;
  const receipt={tier:1,kind:'earned',milestone:'fixture',seq:1,draws:[{id:piece.id,duplicate:false}],cashCents:0,ppHalf:0} satisfies ArchiveCase;
  const archive={...fresh.archive!,equipmentMastery:1 as const,outfitStyles:1 as const,outfitPacing:2 as const,
    owned:[...Object.values(equipped),piece.id],equipped,cases:[receipt]};
  const base=compareToEquipped(equipped,piece.id);
  const ordinary=compareToEquipped(equipped,piece.id,archive);
  expect(ordinary.deltas).not.toEqual(base.deltas);
  const before=JSON.stringify(archive);
  const action=vi.fn<NonNullable<Parameters<typeof ReceiptDraws>[0]['action']>>(()=>null);
  vi.stubGlobal('window',{location:{pathname:'/playtest',hostname:'127.0.0.1',search:'?visualPilot1=1'}});
  const render=(variant:1|2)=>renderToStaticMarkup(<CollectionMasteryProvider value={{variant,record:earnedRecord('fixture',undefined)}}>
    <ReceiptDraws receipt={receipt} archive={archive} equipped={equipped} ru={ru} t={(en,local)=>ru?local:en} action={action}/>
  </CollectionMasteryProvider>);
  const visual=render(2);
  expect(visual).toContain('data-testid="pv-receipt-ordinary-scope"');
  expect(visual).toContain(gearDeltaText(ordinary,ru));
  expect(action).toHaveBeenLastCalledWith(receipt.draws[0],base);
  const legacy=render(1);
  expect(legacy).not.toContain('data-testid="pv-receipt-ordinary-scope"');
  expect(legacy).toContain(gearDeltaText(base,ru));
  expect(JSON.stringify(archive)).toBe(before);
});

const carrierRoot=process.env.PADEL_RESULT_NATIVE_ROOT;
it.skipIf(!carrierRoot)('uses the retained authentic B75 earned chest receipt and current Merge-aware worn kit',()=>{
  const bytes=readFileSync(resolve(carrierRoot!,'critical-path/sporting-marathon-convergence-c46743e9/collection-b-premium-carrier.json'));
  expect(createHash('sha256').update(bytes).digest('hex')).toBe('f262f249a31dfc07fe5242f23a58521eb71c226bef6b8152958c49706fd39d12');
  const {row}=JSON.parse(bytes.toString('utf8'));
  const state=decodeCandidate(row.payload,true,true,2,true,true,true,true,false,true,3,'rpg3',false,false,true,3,false,false,false,true,7)?.delta;
  expect(state?.matchSeq).toBe(75);
  const archive=state!.archive!;
  const receipt=archive.cases.find(c=>c.seq===24&&c.kind==='earned')!;
  const id=receipt.draws[0]!.id;
  expect(id).toBe('3:overgrip:common');
  expect(archive.owned).toContain(id);
  expect(archive.equipped.overgrip).toBe('4:overgrip:common');
  const before=JSON.stringify(archive);
  const base=compareToEquipped(archive.equipped,id);
  const ordinary=compareToEquipped(archive.equipped,id,archive);
  expect(base.deltas).toEqual({power:-0.12,agility:0,control:-0.39});
  expect(ordinary.deltas).toEqual({power:-0.1,agility:0,control:-0.33});
  vi.stubGlobal('window',{location:{pathname:'/playtest',hostname:'127.0.0.1',search:'?visualPilot1=1'}});
  const html=renderToStaticMarkup(<CollectionMasteryProvider value={{variant:2,record:earnedRecord('fixture',undefined)}}>
    <ReceiptDraws receipt={receipt} archive={archive} equipped={archive.equipped} ru={false} t={en=>en} compact/>
  </CollectionMasteryProvider>);
  expect(html).toContain(gearDeltaText(ordinary,false));
  expect(html).not.toContain(gearDeltaText(base,false));
  expect(JSON.stringify(archive)).toBe(before);
});
