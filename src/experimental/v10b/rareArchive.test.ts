import { describe, expect, it } from 'vitest';
import { createDelta,prepareDeltaMatch } from '../w19/deltaEngine';
import { serializeDelta,deserializeDelta } from '../w19/deltaStorage';
import { initializeEquipment,enableRareArchiveResearch,tradeFrame,tradeValue,equipFrame } from './rewards';

// Small synthetic legacy import fixture; actual sporting evidence is in check-rare-archive.ts.
const fixture = () => initializeEquipment(createDelta(1796600000000),[
  {event:'title-2',seq:1,item:'placement',duplicate:false,exchangedCents:0,opened:true},
  {event:'title-3',seq:2,item:'overhead',duplicate:false,exchangedCents:0,opened:true},
  {event:'first-win',seq:3,item:'club-touch',duplicate:false,exchangedCents:0,opened:true}
]);

describe('rare archive research', () => {
  it('keeps the standard state unchanged until explicit activation', () => {
    const s=fixture();
    expect(s.equipment!.rareArchive).toBeUndefined();
    expect(tradeValue(s,'placement')).toBe(26);
    expect(enableRareArchiveResearch(prepareDeltaMatch(s,false,'balanced')).equipment!.rareArchive).toBeUndefined();
  });
  it('reconciles only discovered rares once, without PP or Cash payout', () => {
    const s=fixture();
    const sold=tradeFrame(s,'placement',s.equipment!.revision);
    const recovered=enableRareArchiveResearch(sold);
    expect(recovered.equipment!.rareArchive!.restored).toEqual(['placement']);
    expect(recovered.equipment!.owned).toContain('placement');
    expect(recovered.equipment!.owned).not.toContain('kingfisher');
    expect(recovered.equipment!.points).toBe(sold.equipment!.points);
    expect(recovered.athlete).toEqual(sold.athlete);
    expect(recovered.equipment!.cases).toEqual(sold.equipment!.cases);
    expect(enableRareArchiveResearch(recovered)).toBe(recovered);
    expect(tradeFrame(recovered,'placement',recovered.equipment!.revision)).toBe(recovered);
    expect(tradeValue(recovered,'overhead')).toBe(0);
    expect(tradeValue(recovered,'club-touch')).toBe(15);
    expect(equipFrame(recovered,'placement').equipment!.equipped).toBe('placement');
    expect(deserializeDelta(serializeDelta(recovered))).toEqual(recovered);
    expect(sold.equipment!.owned).not.toContain('placement');
  });
  it('rejects inconsistent archive saves and protects the equipped frame', () => {
    const s=enableRareArchiveResearch(fixture());
    const broken={...s,equipment:{...s.equipment!,owned:s.equipment!.owned.filter(id=>id!=='placement')}};
    expect(deserializeDelta(serializeDelta(broken))).toBeNull();
    const forged={...s,equipment:{...s.equipment!,rareArchive:{restored:['kingfisher' as const]}}};
    expect(deserializeDelta(serializeDelta(forged))).toBeNull();
    const equipped=equipFrame(s,'club-touch');
    expect(tradeValue(equipped,'club-touch')).toBe(0);
  });
});
