import { expect, it } from 'vitest';
import { initializeFunctionalWorld } from '../v10d/career';
import { createArchiveCareer } from '../v10g/sportFirst';
import { crownTitleGear } from './crownTitleGear';
import type { DeltaState } from '../w19/deltaEngine';

const fresh = initializeFunctionalWorld(createArchiveCareer(1000,'sport-stable'));
const late = { ...fresh, matchSeq:18, cleared:4, titles:4 };
const grip = '4:overgrip:common';
const shoe = '2:shoes:common';
const racket = '3:racket:common';
const receipt = (tier:2|3|4,id:typeof grip|typeof shoe|typeof racket,duplicate=false) => ({
  kind:'earned' as const,milestone:`milestone:title:${tier}`,tier,seq:tier*3,ppHalf:0,cashCents:0,draws:[{id,duplicate}],
});
type WithArchive = DeltaState & { archive:NonNullable<DeltaState['archive']> };
const known: WithArchive = { ...late,archive:{...late.archive!,owned:[grip,shoe,racket],equipped:{},
  cases:[receipt(2,shoe),receipt(3,racket),receipt(4,grip)]} };

it('offers a useful, explicitly owned item and falls back to a different earned title as the kit changes',()=>{
  expect(crownTitleGear(known)).toMatchObject({model:grip,club:3});
  const equipped: WithArchive = {...known,archive:{...known.archive,equipped:{overgrip:grip}}};
  expect(crownTitleGear(equipped)).toMatchObject({model:shoe,club:1});
  expect(crownTitleGear({...equipped,archive:{...equipped.archive,equipped:{overgrip:grip,shoes:shoe}}})).toBeUndefined();
});

it('refuses duplicates, ambiguous title receipts, unknown or no-longer-owned items and unsuitable situations',()=>{
  const archive={...known.archive,cases:[receipt(4,grip,true),receipt(3,racket),receipt(2,shoe),receipt(2,shoe)]};
  expect(crownTitleGear({...known,archive})).toBeUndefined();
  expect(crownTitleGear({...known,archive:{...known.archive,owned:[]}})).toBeUndefined();
  expect(crownTitleGear({...known,matchSeq:1})).toBeUndefined();
  expect(crownTitleGear({...known,cleared:3,titles:3})).toBeUndefined();
  expect(crownTitleGear({...known,draft:{} as NonNullable<typeof known.draft>})).toBeUndefined();
  expect(crownTitleGear({...known,trialPartner:'sofia'})).toBeUndefined();
});
