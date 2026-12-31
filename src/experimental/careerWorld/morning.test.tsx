import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { HomeRoom } from './HomeRoom';
import type { RivalMemory, WorldBlock } from './model';
import { dayLight, MORNING, morningOf, morningWords, type MorningId } from './morning';

const H = 3_600_000, RIVAL = 'Camila & Diego';
const met = (run: number, last: RivalMemory['last'], near?: RivalMemory['near']): RivalMemory => ({ first: last, last, run, plans: {}, ...(near ? { near } : {}) });
const world = (over: Partial<WorldBlock> = {}) => ({ seq: 9, rivals: {}, titles: [], ...over }) as Pick<WorldBlock, 'seq' | 'rivals' | 'titles' | 'streak'>;
const lost = [9, 0, 2, 3] as const, won = [9, 1, 3, 1] as const;

describe('the first words after hours away', () => {
  it('are silent after a short break, before the first set and without a next pair', () => {
    expect(morningOf(world({ rivals: { [RIVAL]: met(1, won) } }), RIVAL, 3 * H)).toBeUndefined();
    expect(morningOf(world({ seq: 0 }), RIVAL, 9 * H)).toBeUndefined();
    expect(morningOf(world({ rivals: { [RIVAL]: met(1, won) } }), undefined, 9 * H)).toBeUndefined();
    expect(morningOf(undefined, RIVAL, 9 * H)).toBeUndefined();
  });
  it('pick up the fact the career stopped at, strongest first', () => {
    const near = { [RIVAL]: met(-3, lost, [8, 0, 2, 3]) };
    expect(morningOf(world({ rivals: near }), RIVAL, 9 * H)).toMatchObject({ id: 'near', score: '2:3' });
    expect(morningOf(world({ rivals: near }), RIVAL, 80 * H)).toMatchObject({ id: 'days', n: 3 });
    expect(morningOf(world({ rivals: { [RIVAL]: met(-3, [9, 0, 0, 3], [8, 0, 1, 3]) } }), RIVAL, 9 * H)).toMatchObject({ id: 'debt', n: 3 });
    expect(morningOf(world({ rivals: near, titles: [['club-0', 9, 'Inez & Dani', 2, 0]] }), RIVAL, 9 * H)?.id).toBe('title');
    expect(morningOf(world({ streak: [4, 4], rivals: { X: met(4, won) } }), RIVAL, 9 * H)).toMatchObject({ id: 'run', n: 4 });
    expect(morningOf(world({ rivals: { X: met(1, won) } }), RIVAL, 9 * H)?.id).toBe('won');
    expect(morningOf(world({ rivals: { X: met(-1, lost) } }), RIVAL, 9 * H)?.id).toBe('lost');
  });
  it('begin with the home the bank finished paying for', () => {
    const x = world({ titles: [['club-0', 9, 'Inez & Dani', 2, 0]], rivals: { [RIVAL]: met(1, won) } });
    expect(morningOf(x, RIVAL, 9 * H, 'Shared Flat')).toMatchObject({ id: 'keys', who: 'Shared Flat' });
    expect(morningOf(x, RIVAL, 3 * H, 'Shared Flat')).toBeUndefined();
  });
  it('do not repeat one closest score through a long losing run, and say when it gets closer', () => {
    const long: RivalMemory = { ...met(-5, [9, 0, 2, 3], [8, 0, 2, 3]), first: [2, 0, 0, 3] }, at = (seq: number, m = long) => morningOf(world({ seq, rivals: { [RIVAL]: m } }), RIVAL, 9 * H);
    expect(at(9)).toMatchObject({ id: 'closer', n: 5, first: '0:3', score: '2:3' });
    expect([9, 10, 11, 12].map(seq => at(seq)?.id)).toEqual(['closer', 'debt', 'closer', 'near']);
    expect(new Set([9, 10, 11, 12].map(seq => morningWords(at(seq)!, 'partner_mateo', seq))).size).toBe(4);
    // A shorter match is not a closer one.
    expect(at(9, { ...long, last: [9, 0, 0, 1] })?.id).not.toBe('closer');
  });
  it('names the actual title and teammate, never credits a newly selected partner or invents missing history',()=>{
    const x=world({titles:[['club-0',9,'Inez & Dani',2,1]],mates:{'club-0':'partner_mateo'}});
    const m=morningOf(x,RIVAL,9*H)!;
    expect(morningWords(m,'partner_mateo',9)).toContain('Our Municipal Club title, 2:1.');
    const changed=morningWords(m,'partner_sofia',9);
    expect(changed).toContain('Your Municipal Club title, 2:1 with Mateo.');
    const unknown=morningOf(world({titles:x.titles}),RIVAL,9*H)!;
    expect(morningWords(unknown,'partner_lucas',9)).toContain('Your Municipal Club title, 2:1.');
    expect(morningWords(unknown,'partner_lucas',9)).not.toContain('Our');
  });
  it('are short, differ between partners and never name a plan', () => {
    const all = (Object.keys(MORNING) as MorningId[]).flatMap(id => ['partner_mateo', 'partner_sofia', 'partner_lucas'].flatMap(p => [0, id === 'closer' ? 2 : 1].map(seq => morningWords({ id, who: RIVAL, n: 4, score: '2:3', first: '0:3' }, p, seq))));
    expect(new Set(all).size).toBe(all.length);
    for (const line of all) { expect(line.length, line).toBeLessThan(90); expect(line).not.toMatch(/defen|aggress|standard|attack|net\b|undefined|plan/i); }
    expect(morningWords({ id: 'won', who: RIVAL, n: 0, score: '' }, 'someone else', 0)).toBe(morningWords({ id: 'won', who: RIVAL, n: 0, score: '' }, 'partner_mateo', 0));
  });
});

it('lights the room by the clock of the phone', () => {
  expect([0, 5, 6, 9, 10, 16, 17, 21, 22].map(dayLight)).toEqual(['night', 'night', 'morning', 'morning', 'day', 'day', 'evening', 'evening', 'night']);
});

it('says what will wait in the home bank and when', () => {
  const html = renderToStaticMarkup(<HomeRoom tier={0} plate={null} hero={null} disabled={false} onGear={() => {}} onTrain={() => {}} t={(en: string) => en} life={{ titles: [], bankCents: 0, onCollect: () => {}, hourCents: 2700, full: { cents: 21_742, hours: 8 } }} />);
  expect(html).toContain('+$217'); expect(html).toContain('8 h'); expect(html).not.toContain('/h<');
});
