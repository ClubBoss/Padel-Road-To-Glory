import { describe, it, expect } from 'vitest';
import { createArchiveCareer } from '../v10g/sportFirst';
import { applyKitFitting, createKitComparison, createKitFitting, kitFittingPreview, nextComparedKit } from './kitFitting';
import { readKitPresets, readStoredKitPresets, saveKitPreset, reviewKitPreset, reviewOlderKitWithNewGear } from './ownedKitPresets';

const A = {overgrip:'1:overgrip:rare', shorts:'2:shorts:rare'} as const;
const B = {overgrip:'2:overgrip:rare', shorts:'2:shorts:common'} as const;
function fixture() {
  const base = createArchiveCareer(1234, 'sport-stable');
  return {...base,archive:{...base.archive!,revision:14,owned:[...Object.values(A),...Object.values(B)],equipped:A}};
}
function store() {
  const m = new Map<string,string>();
  return { m, getItem: (id: string)=>m.get(id) ?? null, setItem: (id:string, value:string)=>{m.set(id,value);}, removeItem:(id:string)=>m.delete(id) };
}
describe('two retained owned match kits',()=>{
  it('restores A/B as proposals, then equips atomically only by separate explicit action',()=>{
    const s=fixture(), p=store();
    const snapshot=JSON.stringify(s);
    expect(saveKitPreset('ordinary',s,'A',A,p)).toBe(true);
    expect(saveKitPreset('ordinary',s,'B',B,p)).toBe(true);
    expect(readKitPresets('ordinary',s,p)).toEqual({A,B});
    expect(JSON.stringify(s)).toBe(snapshot);
    expect(reviewKitPreset(s,A)).toEqual({kind:'current'});
    const b=reviewKitPreset(s,B);
    expect(b?.kind).toBe('review');
    if(b?.kind!=='review') throw new Error('not offered');
    const projection=kitFittingPreview(s,b.fitting)!;
    expect(projection.projected.agility).toBeLessThan(projection.before.agility);
    expect(projection.projected.control).toBeGreaterThan(projection.before.control);
    const worn=applyKitFitting(s,b.fitting);
    expect(worn).toEqual({...s,archive:{...s.archive!,revision:16,equipped:B}});
    const back=reviewKitPreset(worn,A);
    expect(back?.kind).toBe('review');
    if(back?.kind!=='review') throw new Error('not offered');
    expect(applyKitFitting(worn,back.fitting)).toEqual({...s,archive:{...s.archive!,revision:18}});
    expect(applyKitFitting(worn,b.fitting)).toBe(worn);
  });

  it('isolates exact career and namespace; refuses unknown, non-owned, duplicate, and non-reversible kits',()=>{
    const s=fixture(), p=store();
    expect(saveKitPreset('ordinary',s,'A',A,p)).toBe(true);
    const s2={...s,athlete:{...s.athlete,createdAtMs:1235}};
    expect(readKitPresets('quick',s,p)).toEqual({});
    expect(readKitPresets('ordinary',s2,p)).toEqual({});
    expect(saveKitPreset('ordinary',s,'B',A,p)).toBe(false);
    expect(saveKitPreset('ordinary',s,'B',{shorts:B.shorts},p)).toBe(false);
    expect(saveKitPreset('ordinary',s,'B',{...B,shoes:'2:shoes:rare'},p)).toBe(false);
    expect(saveKitPreset('ordinary',s,'B',{...B,shorts:'2:shoes:rare'} as never,p)).toBe(false);
    const missing={...s,archive:{...s.archive!,owned:s.archive!.owned.filter(id=>id!==B.shorts)}};
    expect(reviewKitPreset(missing,B)).toBeUndefined();
    expect(reviewKitPreset({...s,draft:{} as NonNullable<typeof s.draft>},B)).toBeUndefined();
    expect(readKitPresets('ordinary',s,p)).toEqual({A});
  });

  it('offers an explicit ordinary fitting after a new slot fills, without replacing exact recall or writing',()=>{
    const s=fixture(), p=store();
    expect(saveKitPreset('ordinary',s,'B',B,p)).toBe(true);
    const shoes = '1:shoes:common' as const;
    const grown={...s,archive:{...s.archive!,revision:15,owned:[...s.archive!.owned,shoes],equipped:{...A,shoes}}};
    const raw = [...p.m.values()][0];
    expect(readKitPresets('ordinary',grown,p)).toEqual({});
    expect(readStoredKitPresets('ordinary',grown,p)).toEqual({B});
    expect(reviewKitPreset(grown,B)).toBeUndefined();
    const proposal=reviewOlderKitWithNewGear(grown,B)!;
    expect(proposal.retained).toEqual({shoes});
    expect(proposal.fitting.changes).toEqual(B);
    expect(proposal.fitting.scope).toBe('ordinary-collection');
    expect(kitFittingPreview(grown,proposal.fitting)?.after).toEqual({...B,shoes});
    expect(grown.archive.equipped).toEqual({...A,shoes});
    expect(applyKitFitting(grown,proposal.fitting).archive?.equipped).toEqual({...B,shoes});
    expect([...p.m.values()][0]).toBe(raw);
    expect(reviewOlderKitWithNewGear(s,B)).toBeUndefined();
    expect(reviewOlderKitWithNewGear(grown,A)).toBeUndefined(); // No change; not a fitting.
    expect(reviewOlderKitWithNewGear({...grown,draft:{} as NonNullable<typeof grown.draft>},B)).toBeUndefined();
    expect(reviewOlderKitWithNewGear({...grown,archive:{...grown.archive,owned:grown.archive.owned.filter(item=>item!==B.shorts)}},B)).toBeUndefined();
  });

  it('keeps an older kit comparison ordinary-only when swapping back',()=>{
    const s=fixture();
    const shoes = '1:shoes:common' as const;
    const grown={...s,archive:{...s.archive!,owned:[...s.archive!.owned,shoes],equipped:{...A,shoes}}};
    const {fitting}=reviewOlderKitWithNewGear(grown,B)!;
    const comparison=createKitComparison(grown,fitting)!;
    const fitted=applyKitFitting(grown,fitting);
    const swap=nextComparedKit(fitted,comparison)!;
    expect(swap.fitting.scope).toBe('ordinary-collection');
    expect(applyKitFitting(fitted,swap.fitting).archive?.equipped).toEqual({...A,shoes});
    const research={...fitted,sportResearch:'durable-arena' as const};
    expect(nextComparedKit(research,comparison)).toBeUndefined();
    expect(applyKitFitting(research,swap.fitting)).toBe(research);
  });

  it('fails closed on pending or unverified preparations, corrupt preferences and denied storage',()=>{
    const s=fixture(), p=store();
    expect(saveKitPreset('ordinary',s,'B',B,{...p,setItem:()=>{ throw new Error('quota'); }})).toBe(false);
    expect(saveKitPreset('ordinary',s,'A',A,p)).toBe(true);
    const id=[...p.m.keys()][0]!;
    p.m.set(id,JSON.stringify({version:2,career:1234,kits:{A}}));
    expect(readKitPresets('ordinary',s,p)).toEqual({});
    expect(saveKitPreset('ordinary',s,'B',B,p)).toBe(false);
    expect(JSON.parse(p.m.get(id)!).version).toBe(2);
    const pending={...s,draft:{} as NonNullable<typeof s.draft>};
    expect(saveKitPreset('ordinary',pending,'B',B,p)).toBe(false);
    expect(createKitFitting(pending,B)).toBeUndefined();
  });
});
