import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { createArchiveCareer } from '../v10g/sportFirst';
import { ReturnSummaryCard } from '../waveX2/ReturnSummaryCard';
import { NextClubCard, PairStyle, ResultRoad, RoadPips } from './ClubRoad';
import { ClubDraw } from './ClubDraw';
import { clubDraw } from './clubPairs';
import { WinPrize } from './WinPrize';
import { freshWorldBlock, type RivalMemory, type SetFact } from './model';
import { clubRoad, nextClub, triesOf } from './roadToTitle';

const base = createArchiveCareer(1000, 'sport-stable');
const at = (change: Partial<typeof base>, seq = 3) => { const state = { ...base, matchSeq: seq, wins: 2, ...change }; return { state, world: { ...freshWorldBlock(state), seq } }; };
const set = (rival: string, won: boolean, change: Partial<SetFact> = {}): SetFact => ({ seq: 3, live: true, rival, won, gamesFor: won ? 3 : 1, gamesAgainst: won ? 1 : 3, champion: false, ranked: false, veteran: false, ...change });
const road = (c: ReturnType<typeof at>, fact: SetFact | undefined) => { const r = clubRoad(c.state, c.world, fact); return r && renderToStaticMarkup(<ResultRoad road={r} />); };

it('shows the earned win on the way to the title set, and the open set after the second one', () => {
  const one = road(at({ localWins: 1 }), set('Mia & Leo', true))!, two = road(at({ localWins: 2 }), set('Nora & Sam', true))!;
  expect(one).toContain('1 win to the title set'); expect(one.match(/data-fresh="true"/g)).toHaveLength(1);
  expect(two).toContain('Title set is open'); expect(two).toContain('Inez &amp; Dani hold the title'); expect(two).toContain('2 of 2');
  // Wins beyond the needed two fill nothing new.
  expect(road(at({ localWins: 3 }), set('Mia & Leo', true))).not.toContain('data-fresh');
});
it('says after a defeat only what is true: the wins stay, and so does the title set', () => {
  const before = road(at({ localWins: 0 }), set('Mia & Leo', false))!, one = road(at({ localWins: 1 }), set('Mia & Leo', false))!, title = road(at({ localWins: 2 }), set('Inez & Dani', false, { champion: true }))!;
  expect(before).toContain('2 wins to the title set'); expect(before).not.toContain('Title progress kept');
  expect(one).toContain('1 win to the title set'); expect(one).toContain('Title progress kept'); expect(one).not.toContain('data-fresh');
  expect(title).toContain('The title set stays open');
});
it('stays away from cups, tours, pairs of other clubs, a won title, another set and the time after the Crown', () => {
  const c = at({ localWins: 1 }), win = set('Mia & Leo', true);
  expect(road(c, undefined)).toBeUndefined();
  expect(road(c, { ...win, seq: 2 })).toBeUndefined();
  expect(road(c, { ...win, event: 'masters_open' as SetFact['event'] })).toBeUndefined();
  expect(road(c, { ...win, rival: 'Rafa & Bea' })).toBeUndefined();
  expect(road(c, { ...win, ranked: true })).toBeUndefined();
  expect(road(c, { ...win, veteran: true })).toBeUndefined();
  expect(road(c, set('Inez & Dani', true, { champion: true }))).toBeUndefined();
  expect(road(at({ cleared: 4 }), win)).toBeUndefined();
});
it('calls a losing run closer only when the games say so', () => {
  const memory = (first: RivalMemory['first'], last: RivalMemory['last'], change: Pick<RivalMemory, 'near' | 'best'> & { run?: number } = {}): RivalMemory => ({ first, last, run: -2, plans: {}, ...change });
  expect(triesOf(memory([1, 0, 0, 2], [3, 0, 1, 2]))).toEqual({ n: 2, from: [0, 2], to: [1, 2], closer: true });
  expect(triesOf(memory([1, 0, 0, 2], [3, 0, 0, 2]))).toBeUndefined();
  expect(triesOf(memory([1, 0, 1, 2], [3, 0, 0, 2], { near: [1, 0, 1, 2] }))).toMatchObject({ to: [1, 2], closer: false });
  expect(triesOf(memory([1, 0, 0, 2], [3, 0, 1, 2], { run: -1 }))).toBeUndefined();
  // A pair already beaten once: the first set is not the start of this run.
  expect(triesOf(memory([1, 1, 3, 1], [3, 0, 2, 3], { best: [1, 1, 3, 1] }))).toBeUndefined();
});
it('introduces the club a title has opened, and nothing after the last one', () => {
  const won = (cleared: number, rival: string) => { const c = at({ cleared, localWins: 0 }); return nextClub(c.state, set(rival, true, { champion: true })); };
  const next = won(1, 'Inez & Dani')!, html = renderToStaticMarkup(<NextClubCard next={next} />);
  expect(next).toMatchObject({ club: 1, pairs: ['Lina & Hugo', 'Rafa & Bea'] }); expect(next.sponsor![1]).toBeGreaterThan(next.sponsor![0]);
  expect(html.match(/data-state="won"/g)).toHaveLength(1); expect(html.match(/data-testid="cr-pair-style"/g)).toHaveLength(2);
  expect(won(2, 'Inez & Dani')).toBeUndefined(); expect(won(4, 'Adriana & Teo')).toBeUndefined();
  expect(nextClub(at({ cleared: 1 }).state, set('Rafa & Bea', true))).toBeUndefined();
  expect(nextClub(at({ cleared: 1 }).state, set('Inez & Dani', true, { champion:true, ranked:true }))).toBeUndefined();
  expect(nextClub(at({ cleared: 1 }).state, set('Inez & Dani', true, { champion:true, veteran:true }))).toBeUndefined();
  expect(html).toContain('Meet the new rivals');
});
it('names a style only for a pair the scouting knows, and counts no more wins than needed', () => {
  expect(renderToStaticMarkup(<PairStyle pair="Mia & Leo" note="New pair" />)).toContain('New pair');
  expect(renderToStaticMarkup(<PairStyle pair="Nobody & Noone" />)).toBe('');
  expect(renderToStaticMarkup(<RoadPips club={0} wins={5} needed={2} />)).toContain('2 of 2');
});
it('separates filled title progress from actual title eligibility in the compact Home label', () => {
  const rating = { points: 8, of: 8, open: true };
  const locked = renderToStaticMarkup(<RoadPips club={1} wins={2} needed={2} rating={rating} plain ready={false} />);
  expect(locked).toContain('Title locked');
  expect(locked).toContain('Club rating: 8 of 8; title entry locked');
  expect(locked).not.toContain('data-open');
  expect(locked).not.toContain('Title open');
  const open = renderToStaticMarkup(<RoadPips club={1} wins={2} needed={2} rating={rating} plain ready />);
  expect(open).toContain('Title open');
  expect(open).toContain('data-open="true"');
  const partial = renderToStaticMarkup(<RoadPips club={1} wins={1} needed={2} rating={{ ...rating, points: 6, open: false }} plain ready={false} />);
  expect(partial).toContain('Club rating 6/8');
  expect(partial).not.toContain('Title locked');
  const gatedWins = renderToStaticMarkup(<RoadPips club={1} wins={2} needed={2} plain ready={false} />);
  expect(gatedWins).toContain('Title locked');
  expect(gatedWins).not.toContain('data-open');
});

it('retains filled result progress but never calls a blocked title open or zero wins away', () => {
  const rating = { points: 8, of: 8, open: true };
  const road = { club: 1, wins: 2, needed: 2, open: false, champion: 'Camila & Diego', fresh: false, lost: false, title: false, rating };
  const locked = renderToStaticMarkup(<ResultRoad road={road} />);
  expect(locked).toContain('Title locked');
  expect(locked).toContain('Club rating 8/8');
  expect(locked).toContain('title entry locked');
  expect(locked).not.toContain('title set open');
  expect(locked).not.toContain('0 wins');
  expect(locked).not.toContain('data-open');
  const pending = renderToStaticMarkup(<ResultRoad road={{ ...road, rating: { points: 6, of: 8, open: false }, wins: 1 }} />);
  expect(pending).toContain('Club rating 6');
  expect(pending).toContain('Meet the title entry requirements');
  expect(pending).not.toContain('A win opens the title set');
  const open = renderToStaticMarkup(<ResultRoad road={{ ...road, open: true }} />);
  expect(open).toContain('Title set is open');
  expect(open).toContain('data-open="true"');
  expect(open).not.toContain('Title locked');
  const legacy = renderToStaticMarkup(<ResultRoad road={{ ...road, rating: undefined }} />);
  expect(legacy).toContain('Title locked');
  expect(legacy).not.toContain('1 win to the title set');
});

it('keeps Repeat in the short return card without a second Play', () => {
  const html = renderToStaticMarkup(<ReturnSummaryCard compact awayMs={20 * 3_600_000} lines={[{ id: 'income', en: 'Earned while away: $24', ru: '' },{id:'fans', en:'144 new fans', ru:''}]} collectable={5_000} onCollect={() => {}} onPlay={() => {}}
    onRepeat={{ label: 'Control · 1 min', run: () => {} }} onClose={() => {}} t={en => en} ru={false} />);
  expect(html).toContain('144 new fans'); expect(html).toContain('return-summary-more'); expect(html).toContain('cw-return-bank-action'); expect(html).toContain('return-summary-repeat'); expect(html).not.toContain('return-summary-play'); expect(html).not.toContain('data-bank-only');
});

it('gives room-first return a voluntary direct entry and keeps the exact bank action in its own sheet', () => {
  const html=renderToStaticMarkup(<ReturnSummaryCard dedicated compact awayMs={8*3600000} lines={[{id:'titles',en:'+2 club titles',ru:''},{id:'fans',en:'144 new fans',ru:''}]} collectable={27008} onCollect={()=>{}} onPlay={()=>{}} word={<span>Mateo</span>} onClose={()=>{}} t={en=>en} ru={false}/>);
  expect(html).toContain('data-testid="cn-return-entry"');expect(html).toContain('data-bank-ready="true"');expect(html).toContain('$270.08 ready');
  expect(html).toContain('data-testid="cn-return-sheet"');expect(html).toContain('data-testid="cw-return-bank-action"');
  expect(html).toContain('Collect $270.08');expect(html).toContain('Mateo');
  expect(html).toContain('return-summary-more');expect(html).not.toContain('return-summary-play');
  const quiet=renderToStaticMarkup(<ReturnSummaryCard dedicated compact awayMs={8*3600000} lines={[{id:'fans',en:'144 new fans',ru:''}]} collectable={0} onCollect={()=>{}} onPlay={()=>{}} onClose={()=>{}} t={en=>en} ru={false}/>);
  expect(quiet).toContain('data-testid="cn-return-entry"');expect(quiet).not.toContain('data-bank-ready');expect(quiet).toContain('Your return');
});

it('says after a loss what the rematch pays, in the place of the consolation line', () => {
  const r = clubRoad(at({ localWins: 1 }).state, at({ localWins: 1 }).world, set('Mia & Leo', false))!;
  const plain = renderToStaticMarkup(<ResultRoad road={r} />), back = renderToStaticMarkup(<ResultRoad road={r} back={{ cents: 240, about: false, gear: true, rating: 6 }} />);
  expect(plain).not.toContain('cr-back'); expect(back).toContain('A win pays'); expect(back).toContain('For a win: $2.40 and a case, club rating +6');
});

it('shows the full daily case allowance only on an opted-in prize while preserving the actual milestone case', () => {
  const ordinary = { cents: 6800, about: false, gear: false };
  const cap = renderToStaticMarkup(<WinPrize prize={ordinary} dailyCap={5} />);
  expect(cap).toContain('Cases 5/5');
  expect(cap).toContain('Daily cases 5/5 used');
  expect(cap).not.toContain('and a case');
  expect(cap).not.toContain('milestone case still available');
  const milestone = renderToStaticMarkup(<WinPrize prize={{ ...ordinary, gear: true }} dailyCap={5} />);
  expect(milestone).toContain('Daily 5/5 · milestone');
  expect(milestone).toContain('and a case; Daily cases 5/5 used; milestone case still available');
  expect(renderToStaticMarkup(<WinPrize prize={ordinary} />)).not.toContain('cw-daily-cap');
});


it('uses the same Club rating label in Career as on Home and Result',()=>{
 const c=at({localWins:2,clubRatingV1:{points:6,open:false}});
 const draw=clubDraw(c.state,c.world)!;
 const html=renderToStaticMarkup(<ClubDraw draw={draw}/>);
 expect(draw.open).toBe(false);
 expect(html).toContain('<small>Club rating</small><b>6/8</b>');
 expect(html).not.toContain('Title set open');
});
