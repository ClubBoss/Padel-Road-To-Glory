import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { freshInc, trackLevel, type IncState } from '../incrementalV02/state';
import { createDelta, type DeltaState } from '../w19/deltaEngine';
import { DeliveryBox, Equipment } from './DeliveryBox';
import { EMPTY, equipmentStage, readShown, stagesOf, swapLine, useDelivery, waitingSwaps, type Shown } from './delivery';
import { freshLiving } from './rules';

const state: DeltaState = { ...createDelta(7), livingV1: freshLiving() }, inc = freshInc(state);
/** Presentation only: trainers at these levels of the first home, never saved or played. */
const at = (power: number, agility = 1): IncState => ({ ...inc, local: { ...inc.local, power: power - 1, agility: agility - 1 } });
const all = (stage: 0 | 1 | 2 | 3) => ({ power: stage, agility: stage, control: stage, endurance: stage });

it('changes the look of a trainer at levels 10, 50 and 100', () => {
  expect([1, 9, 10, 49, 50, 99, 100, 200].map(equipmentStage)).toEqual([0, 0, 1, 1, 2, 2, 3, 3]);
  expect(trackLevel(at(10), 'power')).toBe(10);
  expect(stagesOf(at(10))).toEqual({ ...all(0), power: 1 });
});
it('gives a first box to a new career only, and no boxes for what a played one already has', () => {
  expect(readShown(null, '7', all(0), true)).toEqual(EMPTY);
  expect(readShown(null, '7', all(2), false)).toEqual(all(2));
  for (const broken of ['{', '{"id":"7"}', '{"id":"7","shown":{"power":9}}']) expect(readShown(broken, '7', all(1), false)).toEqual(all(1));
});
it('keeps a closed box over a reload, forgets another career and follows an older save back', () => {
  const note = (id: string, shown: Shown) => JSON.stringify({ id, shown });
  expect(waitingSwaps(readShown(note('7', all(0)), '7', { ...all(0), power: 1 }, false), { ...all(0), power: 1 })).toEqual([{ axis: 'power', from: 0, to: 1 }]);
  expect(readShown(note('8', all(0)), '7', all(1), false)).toEqual(all(1));
  expect(waitingSwaps(readShown(note('7', all(2)), '7', all(1), false), all(1))).toEqual([]);
});
it('says what came and what training is worth', () => {
  expect(swapLine(waitingSwaps(EMPTY, all(0)), inc)).toEqual(['Starter kit', 'Free · ready to train']);
  expect(swapLine([{ axis: 'power', from: 0, to: 1 }], inc)).toEqual(['Hex weights', 'Lv 10 · effort ×1 → ×2.85']);
  expect(swapLine([{ axis: 'power', from: 0, to: 1 }, { axis: 'agility', from: 0, to: 1 }], inc)[0]).toBe('2 new stations');
});
function Corner({ s = state, i = inc }: { s?: DeltaState; i?: IncState }) {
  const delivery = useDelivery(s, s.livingV1 && i);
  return <><Equipment inc={i} delivery={delivery} />{delivery ? <DeliveryBox inc={i} delivery={delivery} corner={[66, 84]} disabled={false} /> : <p>No boxes</p>}</>;
}
it('shows a new trial career an empty mat and one named box, and an ordinary career none', () => {
  const html = renderToStaticMarkup(<Corner />);
  expect(html).toContain('data-testid="lh-box-open"'); expect(html).toContain('Open the box with your starter kit');
  expect(html).not.toContain('gym/power-'); expect(html).toContain('data-dress="0"');
  const played = renderToStaticMarkup(<Corner s={{ ...state, matchSeq: 9 }} i={at(10, 10)} />);
  expect(played).not.toContain('lh-box'); expect(played).toContain('gym/power-1.webp'); expect(played).toContain('gym/control-0.webp');
  const ordinary = renderToStaticMarkup(<Corner s={createDelta(7)} />);
  expect(ordinary).toContain('No boxes'); expect(ordinary).not.toContain('lh-box');
});
it('lights the things that lift the running exercise and puts a loose rope into the hands', () => {
  const use = (using: 'rope' | 'ladder' | undefined, i = inc) => [...renderToStaticMarkup(<Equipment inc={i} using={using} />).matchAll(/data-axis="(\w+)" data-use="(\w+)"/g)].map(m => m.slice(1).join(':')).sort();
  expect(use(undefined)).toEqual([]);
  expect(use('ladder')).toEqual(['agility:lit', 'control:lit']);
  expect(use('rope')).toEqual(['endurance:held']);
});
