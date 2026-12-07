import { describe, expect, it } from 'vitest';
import { packCases,unpackCases } from './caseLedgerCodec';
import { enablePackedLedgerResearch,enableSingleEliteResearch,initializeEquipment,openEquipmentCase,PACKED_CASE_LIMIT,type EquipmentCase } from './rewards';
import { initializeDevelopment } from '../v10c/development';
import { initializeFunctionalWorld } from '../v10d/career';
import { createDelta,prepareDeltaMatch,settleDeltaMatch } from '../w19/deltaEngine';
import { serializeDelta,deserializeDelta } from '../w19/deltaStorage';
import { computeChecksum } from '../../adapters/storage/saveStorage';

describe('lossless experimental case ledger',()=>{
  it('roundtrips all receipt shapes, including a pending award and a deterministic target',()=>{
    const entries:EquipmentCase[]=[
      {id:'milestone:first-win',pool:'club-1',seq:1},
      {id:'milestone:title:1',pool:'circuit-1',seq:3,receipt:{item:'club-touch',points:15}},
      {id:'pp:1',pool:'circuit-1',receipt:{item:'club-drive',points:0}},
      {id:'pp:2',pool:'circuit-1',target:'placement',receipt:{item:'placement',points:0}},
      {id:'milestone:single-elite:styles:10',pool:'title-1',seq:211,receipt:{item:'kingfisher',points:25}},
    ];
    expect(unpackCases(packCases(entries),PACKED_CASE_LIMIT)).toEqual(entries);
  });
  it('supports a bounded 1024-record codec, rejects malformed and over-limit data',()=>{
    const entries:EquipmentCase[]=Array.from({length:PACKED_CASE_LIMIT},(_,i)=>({
      id:'pp:'+(i+1),pool:'circuit-1',receipt:{item:'club-drive',points:16}
    }));
    const packed=packCases(entries);
    expect(unpackCases(packed,PACKED_CASE_LIMIT)).toEqual(entries);
    expect(unpackCases([...packed,packed[0]],PACKED_CASE_LIMIT)).toBeNull();
    expect(unpackCases([[1,3,null,null,2,0]],PACKED_CASE_LIMIT)).toBeNull();
    expect(unpackCases([[1,1,null,null,2,null]],PACKED_CASE_LIMIT)).toBeNull();
    expect(unpackCases([['pp:1',1,null,null,2,0]],PACKED_CASE_LIMIT)).toBeNull();
    expect(unpackCases([[1,1,0,null,2,0]],PACKED_CASE_LIMIT)).toBeNull();
  });
  it('does not change default save bytes and preserves an actual unopened sporting award',()=>{
    let s=initializeFunctionalWorld(initializeDevelopment(initializeEquipment(createDelta(1796600000000))));
    for(let i=0;i<60&&!s.equipment!.cases.length;i++)s=settleDeltaMatch(prepareDeltaMatch(s,false,'balanced'),'balanced');
    expect(s.equipment!.cases.length).toBeGreaterThan(0);
    const payload=JSON.stringify(s);
    expect(serializeDelta(s)).toBe(JSON.stringify({payload,checksum:computeChecksum(payload)}));
    const draft=prepareDeltaMatch(s,false,'balanced');
    expect(enablePackedLedgerResearch(draft)).toBe(draft);
    const packed=enablePackedLedgerResearch(s);
    expect(enableSingleEliteResearch(packed)).toBe(packed);
    expect(enablePackedLedgerResearch(packed)).toBe(packed);
    const restored=deserializeDelta(serializeDelta(packed))!;
    expect(restored.equipment).toEqual(packed.equipment);
    const id=restored.equipment!.cases[0]!.id;
    const opened=openEquipmentCase(restored,id);
    expect(openEquipmentCase(deserializeDelta(serializeDelta(opened))!,id).equipment).toEqual(opened.equipment);
    expect(s.equipment!.caseLedger).toBeUndefined();
  });
  it('rejects unflagged packed data, mixed payload shapes and bad receipt balances',()=>{
    const s=enablePackedLedgerResearch(initializeFunctionalWorld(initializeDevelopment(initializeEquipment(createDelta(1796600000000)))));
    const raw=serializeDelta(s);
    const reject=(change:(obj:any)=>void)=>{
      const obj=JSON.parse(JSON.parse(raw).payload);change(obj);
      const payload=JSON.stringify(obj);
      expect(deserializeDelta(JSON.stringify({payload,checksum:computeChecksum(payload)}))).toBeNull();
    };
    reject(o=>{delete o.equipment.caseLedger;});
    reject(o=>{o.equipment.cases=[];});
    reject(o=>{o.equipment.points=1;});
    reject(o=>{o.equipment.caseLedger.version=2;});
  });
});
