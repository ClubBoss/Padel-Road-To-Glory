import { freshInc, configOf, uniqueMilestones } from '../incrementalV02/state';
import { famePermille } from '../incrementalV02/economy';
import { mult } from '../incrementalV02/IncHomePanel';

import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { createArchiveCareer } from '../v10g/sportFirst';
import { matchIntent, nextMatch } from '../waveX2/waveX2Model';
import { RoadProvider } from './roadView';
import { freshRoad } from '../longTerm/preCrownRoad';
import { ClubDraw } from './ClubDraw';
import { clubDraw, pairSoFar, sinceLastTry } from './clubPairs';
import { kitLawOf } from '../liveSettlement/deltaAdapter';
import { freshWorldBlock, type RivalMemory, type WorldBlock } from './model';

const base = createArchiveCareer(1000, 'sport-stable');
const at = (change: Partial<typeof base> = {}, world: Partial<WorldBlock> = {}, seq = 3) => { const state = { ...base, matchSeq: seq, wins: 2, ...change }; return { state, world: { ...freshWorldBlock(state), seq, ...world } }; };
const lost = (change: Partial<RivalMemory> = {}): RivalMemory => ({ first: [2, 0, 0, 2], last: [3, 0, 1, 2], run: -2, near: [3, 0, 1, 2], plans: {}, ...change });
const show = (c: ReturnType<typeof at>, up = nextMatch(c.state).rivalName) => renderToStaticMarkup(<ClubDraw draw={clubDraw(c.state, c.world)!} up={up} onPick={() => {}} />);

it('shows the three pairs of the club and only the choices Matchday already accepts', () => {
  const c = at({ localWins: 1 }), draw = clubDraw(c.state, c.world)!;
  expect(draw.pairs.map(p => p.name)).toEqual(['Mia & Leo', 'Nora & Sam', 'Inez & Dani']);
  expect(draw.pairs.map(p => Boolean(p.choice))).toEqual([true, true, false]);
  for (const p of draw.pairs) if (p.choice) expect(matchIntent(c.state, p.choice)?.rivalName).toBe(p.name);
  expect(show(c)).toContain('Title holders'); expect(show(c)).not.toContain('cd-pick-title');
});
it('opens the title row exactly when the title set is open, and marks one next set, the one Match would open', () => {
  const c = at({ localWins: 2 }), draw = clubDraw(c.state, c.world)!, html = show(c);
  expect(draw.open).toBe(true); expect(draw.pairs[2]!.choice).toEqual({ kind: 'title' });
  expect(html.match(/data-testid="cw-draw-go"/g)).toHaveLength(1); expect(html).toMatch(/data-holder="true" data-up="true"/);
  // Another pair chosen on Match moves the mark, and the title stays one tap away.
  const other = show(c, 'Nora & Sam'); expect(other.match(/data-testid="cw-draw-go"/g)).toHaveLength(1); expect(other).toContain('cd-pick-title');
});
it('keeps the won title with its score in sight and names what comes next', () => {
  const c = at({ cleared: 1, localWins: 0 }, { titles: [['club-0', 3, 'Inez & Dani', 2, 1]] }), draw = clubDraw(c.state, c.world)!, html = show(c);
  expect(draw.clubs[0]).toMatchObject({ state: 'won', score: [2, 1] }); expect(html).toContain('title won 2:1');
  expect(draw.next).toBe('Coastal Masters'); expect(draw.sponsor![1]).toBeGreaterThan(draw.sponsor![0]);
  expect(clubDraw(at({ cleared: 3 }).state, c.world)!.next).toBe('World Circuit');
});
it('is only the road to the Crown: nothing after it, before the first set or during a match', () => {
  const c = at(); expect(clubDraw({ ...c.state, cleared: 4 }, c.world)).toBeUndefined(); expect(clubDraw({ ...c.state, matchSeq: 0 }, c.world)).toBeUndefined();
  expect(clubDraw({ ...c.state, draft: {} as never }, c.world)).toBeUndefined();
});
it('says the closest loss only while the losing run is open and at least one game was won', () => {
  const { state } = at(), so = (m: RivalMemory) => pairSoFar(state, { rivals: { 'Inez & Dani': m } }, 'Inez & Dani');
  expect(so(lost()).closest).toEqual([1, 2]); expect(so(lost({ near: [2, 0, 0, 2] })).closest).toBeUndefined(); expect(so(lost({ run: 1 })).closest).toBeUndefined();
  expect(pairSoFar(state, { rivals: {} }, 'Inez & Dani')).toEqual({ met: false, won: 0, lost: 0 });
});
it('compares the player with the one of the last lost title set, and stays silent without that memory', () => {
  const { state } = at({ localWins: 2 }), law = kitLawOf(state, undefined, state.archive!.equipped, state.athlete.selectedPartnerId);
  const row = (agility: number) => [3, [law.bare.power, law.bare.agility - agility, law.bare.control], [law.points.power, law.points.agility, law.points.control], [0, 0, 0]] as const;
  const read = (grown: WorldBlock['grown'], m = lost()) => sinceLastTry(state, at({ localWins: 2 }, { rivals: { 'Inez & Dani': m }, ...(grown ? { grown } : {}) }).world, undefined);
  expect(read([row(1)])).toEqual({ axes: [['agility', 1]], gear: 0 }); expect(read([row(0)])).toBeUndefined();
  expect(read(undefined)).toBeUndefined(); expect(read([row(1)], lost({ run: 1 }))).toBeUndefined();
});
it('changes nothing it reads', () => {
  const c = at({ localWins: 2 }, { rivals: { 'Inez & Dani': lost() } }), was = JSON.stringify(c);
  show(c); sinceLastTry(c.state, c.world, undefined); expect(JSON.stringify(c)).toBe(was);
});

it('preserves the actual sponsor and clip-reach consequences of the unique title', () => {
 const c = at({ localWins: 2 }), inc = freshInc(c.state);
 const draw = clubDraw(c.state, c.world, inc)!;
 const expected = [famePermille(configOf(inc), uniqueMilestones(c.state)), famePermille(configOf(inc), uniqueMilestones(c.state) + 1)];
 expect(draw.fame).toEqual(expected);
 const html = renderToStaticMarkup(<ClubDraw draw={draw} up="Inez & Dani" onPick={()=>{}}/>);
 expect(html).toContain(`Clip reach: ${mult(expected[0]!)} to ${mult(expected[1]!)}`);
 expect(html).not.toContain("$$");
 expect(html).toContain(`Sponsor income: $${draw.sponsor![0]/100} to $${draw.sponsor![1]/100} an hour`);
 expect(html.match(/data-testid="cw-draw-go"/g)).toHaveLength(1);
});

it('explains the visible title gate in words without changing the chosen pair', () => {
 const normal = show(at({localWins: 1}));
 expect(normal).toContain('<small>Title set</small><b>1/2 wins</b>');
 expect(normal).toContain('Play');
 expect(normal.match(/data-testid="cw-draw-go"/g)).toHaveLength(1);
 const title = show(at({localWins: 2}));
 expect(title).toContain('Title set open');
 expect(title).toContain('cd-pick-pair');
});

it('offers an unplayed, legal alternative without replacing the already selected match', () => {
  const row: RivalMemory = {first:[1,0,1,2],last:[3,0,0,2],run:-2,plans:{}};
  const c = at({localWins:1},{rivals:{'Mia & Leo':row}});
  const html=renderToStaticMarkup(<ClubDraw draw={clubDraw(c.state,c.world)!} up="Mia & Leo" school="Tide" onPick={()=>{}}/>);
  expect(html).toContain('data-testid="cd-school">Tide');
  expect(html).toContain('data-testid="cd-fresh-option"');
  expect(html.match(/data-testid="cw-draw-go"/g)).toHaveLength(1);
  expect(html).toContain('cd-pick-pair');
});
it('on the road to the Crown it names the Championship and the rating that opens it, never the old title meter', () => {
  const c = at({ localWins: 1 }), draw = clubDraw(c.state, c.world)!;
  const road = (rating: number) => renderToStaticMarkup(<RoadProvider value={{ career: { ...c.state, roadV1: freshRoad() }, rating, disabled: false, enter: () => {}, play: () => {} }}><ClubDraw draw={draw} /></RoadProvider>);
  expect(road(12)).toContain('<small>Championship</small><b>Rating 12/50</b>');
  expect(road(50)).toContain('<small>Championship</small><b>Open</b>');
  expect(road(12)).not.toContain('Title set');
  expect(renderToStaticMarkup(<ClubDraw draw={draw} />)).toContain('<small>Title set</small>');
});
