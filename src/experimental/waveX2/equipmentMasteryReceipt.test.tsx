import {expect,it} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {freshArchive, type ArchiveCase} from '../bplus/archive';
import {masteryChest, masteryDuplicateOutcome} from '../bplus/equipmentMastery';
import {createArchiveCareer} from '../v10g/sportFirst';
import {ReceiptDraws} from './GearDecision';
import {purchasedKitReview} from './purchasedKitReview';

const id='1:shoes:common';
const chest=(duplicate:boolean):ArchiveCase=>({kind:'sport',seq:1,tier:1,draws:[{id,duplicate}],
  cashCents:25,ppHalf:-24,masteryChest:masteryChest(1,false,99)});
it('explains the actual dated duplicate, not the current final level: rank change, progress and max',()=>{
  const cases=[chest(false),...Array.from({length:12},()=>chest(true))];
  const p={...freshArchive('sport-stable'),equipmentMastery:1 as const,cases,owned:[id] as const};
  const archive={...p,owned:[...p.owned]};
  const at=(i:number)=>masteryDuplicateOutcome(archive,cases[i]!,id);
  expect(at(1)).toMatchObject({kind:'promoted',level:2,copies:1,next:3,rate:4});
  expect(at(2)).toMatchObject({kind:'progress',level:2,copies:2,next:3});
  expect(at(10)).toMatchObject({kind:'promoted',level:5,copies:10});
  expect(at(11)).toMatchObject({kind:'max',level:5,copies:10});
  expect(masteryDuplicateOutcome(archive,chest(true),id)).toBeUndefined();
  const show=(i:number,ru=false)=>renderToStaticMarkup(<ReceiptDraws receipt={cases[i]!} archive={archive} equipped={{}}
    t={(a,b)=>ru?b:a} ru={ru} action={()=> <button>compare</button>} />);
  expect(show(1)).toContain('Upgraded to Level II');
  expect(show(1)).toContain('Guaranteed chest Cash');
  expect(show(1)).toContain('Case price: 12 PP');
  expect(show(1)).toContain('No bonus PP');
  expect(show(1)).toContain('<button>compare</button>');
  expect(show(2,true)).toContain('Прогресс улучшения 2/3');
  expect(show(2,true)).not.toContain('<button>compare</button>');
  expect(show(11)).toContain('Already at maximum Level V');
});
it('opens purchase comparison on actual latest promotion only, not ordinary duplicates or archival receipts',()=>{
  const fresh=createArchiveCareer(1796800400000,'sport-stable');
  const cases=[chest(false),chest(true)];
  const archive={...freshArchive('sport-stable'),equipmentMastery:1 as const,cases,owned:[id] as (typeof id)[]};
  const state={...fresh,matchSeq:1,archive};
  expect(purchasedKitReview(state,id)).toBe(1);
  expect(purchasedKitReview({...state,matchSeq:2},id)).toBeUndefined();
  expect(purchasedKitReview({...state,archive:{...archive,cases:[...cases,chest(true)]}},id)).toBeUndefined();
  expect(purchasedKitReview({...state,archive:{...archive,equipmentMastery:undefined}},id)).toBeUndefined();
});
