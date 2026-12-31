import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { PracticeEvent } from '../livePractice/simulation';
import { MATE_WORDS, MateNote, MateWatch, memoryOf, MOST, REST, type CourtMates, type MateId, type PointFacts } from './courtMate';
import { mentorNotice } from './mentorEye';
import type { FormRow, WorldBlock } from './model';

const NORA = 'Nora & Sam', all = Object.keys(MATE_WORDS) as MateId[];
const row = (won: 0 | 1, us: number, them: number, run: number) => ({ first: [1, 1, 5, 3], last: [30, won, us, them], run, plans: {} }) as WorldBlock['rivals'][string];
const career = (world: Partial<CourtMates['world']> = {}, played = 7): CourtMates => ({ world: { rivals: { [NORA]: row(1, 5, 3, 1) }, titles: [], ...world }, together: { partner_mateo: played, partner_sofia: played, partner_lucas: played } });
const end = (actor: string, kind: string) => [{ kind: 'point', tick: 1, terminal: { actor, kind } }] as unknown as PracticeEvent[];
const point = (more: Partial<PointFacts> = {}): PointFacts => ({ won: true, shots: 5, games: { near: 0, far: 0 }, game: false, over: false, opening: false, replay: false, ...more });

describe('what the partner remembers of this pair', () => {
  it('tells only what the save knows, with its own score', () => {
    expect(memoryOf(career({}, 0), 'partner_sofia', NORA, 4)).toEqual(['first', 0]);
    expect(memoryOf(career({}, 24), 'partner_mateo', NORA, 4)).toEqual(['round', 25]);
    expect(memoryOf(career({ rivals: {} }), 'partner_mateo', NORA, 4)).toEqual(['fresh', 0]);
    expect(memoryOf(career({ rivals: { [NORA]: row(0, 3, 5, -1) } }), 'partner_mateo', NORA, 4)).toEqual(['lost', '5:3']);
    expect(memoryOf(career({ rivals: { [NORA]: row(1, 5, 3, 4) } }), 'partner_mateo', NORA, 4)).toEqual(['ahead', 4]);
    expect(memoryOf(career(), 'partner_mateo', NORA, 4)).toBeUndefined();
  });
  it('gives a shared title and a shared start only to the partner who was there', () => {
    const world = { titles: [['club-0', 9, NORA, 5, 2]], mates: { 'club-0': 'partner_mateo' } } as Partial<CourtMates['world']>;
    expect(memoryOf(career(world), 'partner_mateo', NORA, 4)).toEqual(['title', 0]);
    expect(memoryOf(career(world), 'partner_sofia', NORA, 4)).toBeUndefined();
    const pairs = { partner_lucas: { first: [3, NORA, 1, 5, 3], close: [8, NORA, 1, 6, 5] } } as unknown as CourtMates['world']['pairs'];
    expect([0, 1].map(seq => memoryOf(career({ pairs }), 'partner_lucas', NORA, seq)?.[0])).toEqual(['start', 'close']);
    expect(memoryOf(career({ pairs }), 'partner_lucas', NORA, 1)).toEqual(['close', '6:5']);
  });
});

describe('the partner on court', () => {
  it('speaks rarely, never twice alike and never right after the last word', () => {
    for (const mate of all) for (let seq = 1; seq <= 40; seq++) {
      const watch = new MateWatch(career({ rivals: {} }), mate, NORA, seq), said: number[] = [], ids = new Set<string>();
      for (let i = 0; i < 60; i++) {
        const line = watch.add(end(['alex', 'mateo'][i % 2]!, ['winner', 'out', 'net'][i % 3]!), point({ opening: !i, shots: i % 7 ? 6 : 20, won: i % 3 === 0 }));
        if (line) { said.push(i); ids.add(line.id); }
      }
      expect(said.length).toBeLessThanOrEqual(MOST);
      expect(ids.size).toBe(said.length);
      said.slice(1).forEach((at, i) => expect(at - said[i]!).toBeGreaterThanOrEqual(REST));
    }
  });
  it('speaks of what really happened, and to the one who did it', () => {
    const heard = (seq: number, events: PracticeEvent[], more: Partial<PointFacts> = {}) => { const w = new MateWatch(career({},6), 'partner_sofia', NORA, seq); return w.add(events, point(more))?.id; };
    const either = (events: PracticeEvent[], more: Partial<PointFacts> = {}) => heard(1, events, more) ?? heard(2, events, more);
    expect(either(end('mateo', 'net'), { won: false })).toBe('mine');
    expect(either(end('mateo', 'winner'))).toBe('boast');
    expect(either(end('alex', 'winner'))).toBe('yours');
    expect(either(end('alex', 'out'), { won: false })).toBeUndefined();
    expect(either(end('mia', 'out'), { shots: 18 })).toBe('long');
    expect(either(end('mia', 'winner'), { won: false })).toBeUndefined();
    expect(either(end('mia', 'winner'), { won: false, game: true, games: { near: 0, far: 2 } })).toBe('down');
  });
  it('is silent beside a lesson note, a repeated serve and the end of the set', () => {
    const fresh = () => new MateWatch(career({ rivals: {} },6), 'partner_mateo', NORA, 2);
    expect(fresh().add([], point({ opening: true }), true)).toBeUndefined();
    expect(fresh().add([], point({ opening: true, over: true }))).toBeUndefined();
    const w = fresh();
    expect(w.add([], point({ replay: true }))).toBeUndefined();
    expect(w.add([], point({ opening: true }))?.id).toBe('fresh');
    expect(fresh().add([], point())).toBeUndefined();
    expect([1, 2].map(seq => new MateWatch(career({},6), 'partner_mateo', NORA, seq).add(end('mateo', 'net'), point({ fast: true })))).toEqual([undefined, undefined]);
    expect(MateWatch.for(career(), { partnerId: 'somebody', rivalName: NORA, seq: 1 })).toBeUndefined();
  });
  it('has short clear words for everything and never names a plan', () => {
    const texts = all.flatMap(m => Object.values(MATE_WORDS[m]).flatMap(lines => lines.map(l => l(25))));
    expect(new Set(texts).size).toBe(texts.length);
    for (const t of texts) { expect(t).toMatch(/^[A-Z0-9].*[.?!]$/); expect(t.length, t).toBeLessThanOrEqual(80); expect(t).not.toMatch(/undefined|aggression|defen[cs]e|attack|lob|\bLive\b|TEST/i); }
    expect(renderToStaticMarkup(<MateNote line={{ mate: 'partner_mateo', id: 'mine', text: 'Mine.' }} />)).toContain('data-testid="live-mate"');
  });
});

describe('what a mentor notices', () => {
  const rows = (n: number, errors: number, speed = 60) => Array.from({ length: n }, (_, i) => [i + 1, 50, 10, errors, 50 * speed / 3.6 * 10, 10, 10, 10] as unknown as FormRow);
  it('names the real numbers once they have clearly moved, each mentor their own', () => {
    const form = [...rows(5, 8), ...rows(5, 4)];
    expect(mentorNotice({ form }, 0)).toContain('16 balls in a hundred. Now 8');
    expect(mentorNotice({ form }, 1)).toBeUndefined();
    expect(mentorNotice({ form: [...rows(5, 8, 60), ...rows(5, 8, 72)] }, 3)).toContain('was 60 km/h. Now it is 72');
  });
  it('is silent about a short past, no change or a step back', () => {
    for (const form of [[], rows(9, 8), rows(12, 8), [...rows(5, 4), ...rows(5, 8)]]) for (const m of [0, 1, 2, 3]) expect(mentorNotice({ form }, m)).toBeUndefined();
  });
});

it('rotates by actual partner sets, not adjacent global sequence, and never credits an unknown shared history',()=>{
  for(const mate of all){
    const linesBySlot=new Map<string,number>();
    for(let ordinal=1;ordinal<=36;ordinal++){
      const from=career({rivals:{[NORA]:row(0,3,5,-1)}},ordinal-1);
      // Same recorded partner ordinal even though other partners played in between.
      const seq=ordinal*11;
      const history=new MateWatch(from,mate,NORA,seq).add([],point({opening:true}));
      const retry=new MateWatch(from,mate,NORA,seq).add([],point({opening:true}));
      expect(history).toEqual(retry);
      const moments=[new MateWatch(from,mate,NORA,seq).add(end('mateo','winner'),point()),
        new MateWatch(from,mate,NORA,seq+1).add(end('mateo','net'),point({won:false})),
        new MateWatch(from,mate,NORA,seq).add(end('alex','winner'),point()),
        new MateWatch(from,mate,NORA,seq+1).add(end('mia','winner'),point({won:false,game:true,games:{near:0,far:2}}))];
      for(const line of [history,...moments]){
        if(!line)continue;
        expect(ordinal-(linesBySlot.get(line.text)??-10),mate+' '+line.text).toBeGreaterThan(5);
        linesBySlot.set(line.text,ordinal);
        expect(line.text).not.toMatch(/slept badly|this morning|last time we took|they are also tired|stopped talking|booked dinner/i);
      }
    }
    const unknown={...career(),together:{}};
    expect(new MateWatch(unknown,mate,NORA,50).add([],point({opening:true}))).toBeUndefined();
    expect(new MateWatch(unknown,mate,NORA,50).add(end('mateo','winner'),point())).toBeUndefined();
    // The current partner was not necessarily present in the rival-wide previous loss.
    for(const text of MATE_WORDS[mate].lost.map(f=>f('5:3'))){
      expect(text).toContain('5:3');
      expect(text).toMatch(/you|your|them last time|last time.*for them/i);
      expect(text).not.toMatch(/we lost|our loss|I slept|I read/i);
    }
  }
});
