import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { newGame } from '../../../scripts/economy-pilot/playable';
import { MemoryAuthority } from '../liveSettlement/authority';
import type { RatingV1 } from '../liveSettlement/ratingLedger';
import { freshRoad, roadDraw, roadEnter, roadOpponent, ROAD_SIZES, ROAD_TITLE_AT } from '../longTerm/preCrownRoad';
import type { DeltaState } from '../w19/deltaEngine';
import { PairField } from './PairField';
import { AlphaResultGate, RoadDoor, RoundBack, RoundCard, StallHelp } from './AlphaGuide';
import { stalled, stallHelps } from './alphaHelp';
import { RatingProvider } from './ratingView';
import { RoadProvider, type RoadView } from './roadView';
import { LivingResult } from '../waveX2/LivingResult';

const ALPHA = { sportMasteryFreshV1: 1, arenaWinTourTestV1: 1, ratingTestV1: 1, preCrownTestV1: 1, rarityPoolV1: 7, equipmentBalanceV1: 1, skillWeb: 2, unifiedAlphaTestV1: 1 } as const;
const career = async () => (await newGame(new MemoryAuthority(), 'rpg3', false, false, 2, true, true, true, true, false, true, false, false, false, true, ALPHA).open(Date.UTC(2026, 11, 28, 8))).save;
const results = (wins: string) => [...wins].map(x => x === 'f' ? { t: 'forfeit' as const } : { t: 'match' as const, won: x === 'w' });

describe('when a run counts as stuck', () => {
  it('asks for six lost sets of the last ten, a forfeit among them', () => {
    expect(stalled(results('lllllllll'))).toBeUndefined();
    expect(stalled(results('wwwwwlllll'))).toBeUndefined();
    expect(stalled(results('wwwwlllllf'))).toBe(6);
    expect(stalled(results('llllllllwwwwwwwwww'))).toBeUndefined();
  });
});

describe('what would help', () => {
  it('names only what the career can do now, skills before a training that would lock them', async () => {
    const save = await career(), delta = save.delta, rich = { ...save.rpg!, xp: 5_000 };
    expect(stallHelps(delta, save.rpg).map(h => h.id)).toEqual(['train']);
    const ready = stallHelps(delta, rich);
    expect(ready.map(h => [h.id, h.to])).toEqual([['skills', 'talents'], ['train', 'training']]);
    expect(ready[0]!.why).not.toContain('Stop your training');
    const training: DeltaState = { ...delta, livingV1: { ...delta.livingV1!, now: { drill: 'pushups', ms: 0, carry: [0], from: [5] } } };
    const busy = stallHelps(training, rich);
    expect(busy.map(h => h.id)).toEqual(['skills']);
    expect(busy[0]!.why).toContain('Stop your training first.');
    // Reading changes nothing.
    expect(rich.skillWebV1!.ranks).toEqual(save.rpg!.skillWebV1!.ranks);
  });
});

const view = (delta: DeltaState, rating: number): RoadView => ({ career: delta, rating, disabled: false, enter: () => {}, play: () => {} });
const ledger = (log: ReturnType<typeof results>) => ({ ledger: { log } as unknown as RatingV1, disabled: false, askForfeit: () => {} });

describe('the screens of the TEST', () => {
  it('shows the waiting round with a choice of plan, and an entry between events', async () => {
    const delta = (await career()).delta;
    const open: DeltaState = { ...delta, roadV1: { ...delta.roadV1!, entered: 1, active: { kind: 'open', chapter: 0, edition: 1, wins: [] } } };
    const card = renderToStaticMarkup(<RoadProvider value={view(open, 0)}><RoundCard plan="net_pressure" onPlan={() => {}} onOrdinary={() => {}} /><RoadDoor onOrdinary={() => {}} /></RoadProvider>);
    expect(card).toContain('Play the semi-final');
    expect(card).toMatch(/aria-pressed="true"[^>]*data-testid="alpha-plan-net_pressure"/);
    expect(card).toContain('club match');
    expect(card).not.toContain('alpha-road-door');
    const between = renderToStaticMarkup(<RoadProvider value={view(delta, 0)}><RoundCard plan="balanced" onPlan={() => {}} /><RoadDoor onOrdinary={() => {}} /></RoadProvider>);
    expect(between).not.toContain('alpha-round');
    expect(between).toContain('Raise your rating');
    expect(renderToStaticMarkup(<RoadProvider value={view(delta, ROAD_TITLE_AT[0]!)}><RoadDoor onOrdinary={() => {}} /></RoadProvider>)).toContain('Enter the Championship');
  });
  it('between events leads with one gold step, and offers a club match and a tournament as equals', async () => {
    const delta = (await career()).delta;
    for (const [rating, step] of [[0, 'alpha-door-raise'], [ROAD_TITLE_AT[0]!, 'alpha-door-enter']] as const) {
      const door = renderToStaticMarkup(<RoadProvider value={view(delta, rating)}><RoadDoor onOrdinary={() => {}} /></RoadProvider>);
      expect(door.replace(/<dialog[\s\S]*?<\/dialog>/g, '').match(/x2-cta/g)).toHaveLength(1);
      expect(door).toMatch(new RegExp(`x2-cta is-block"[^>]*data-testid="${step}"`));
      expect(door.match(/class="ag-choice-card"/g)).toHaveLength(2);
      expect(door).toContain('data-testid="alpha-raise-match"');
      expect(door).toContain('Wins add rating. Losses may reduce it.');
      expect(door).toContain('data-testid="alpha-raise-tournament"');
      expect(renderToStaticMarkup(<RoadProvider value={view(delta, rating)}><RoundBack onBack={() => {}} /></RoadProvider>)).toContain('Back to the road');
    }
  });
  it('keeps one big way on after a lost set that offers no rematch', async () => {
    const delta = (await career()).delta, noop = () => {};
    const reward = { source: 'canonical' as const, rival: 'Inez & Dani', won: false, champion: false, scoreLabel: '1–3', cashCents: 72, xp: 10 };
    const html = renderToStaticMarkup(<RoadProvider value={view(delta, 8)}><LivingResult state={delta} reward={reward} clubhouse nextLive t={en => en} ru={false} busy={false}
      equipFailed={false} onEquip={noop} onViewGear={noop} onTrain={noop} onNext={noop} onHome={noop} /></RoadProvider>);
    expect(html).toMatch(/class="x2-cta is-block"[^>]*data-testid="wx-reward-next"[^>]*aria-label="Back to the road"/);
  });
  it('names the very pairs the event will have, and your pair, before it is entered', async () => {
    const delta = (await career()).delta;
    const door = renderToStaticMarkup(<RoadProvider value={view(delta, ROAD_TITLE_AT[0]!)}><RoadDoor onOrdinary={() => {}} you={{ name: 'Alex', partnerId: delta.athlete.selectedPartnerId }} /></RoadProvider>);
    const field = roadDraw(delta, roadEnter(delta.roadV1!, 'title', delta.cleared).active!).filter(s => s.role !== 'player');
    expect(field).toHaveLength(ROAD_SIZES[0] - 1);
    for (const seat of field) expect(door).toContain(seat.name.replace('&', '&amp;'));
    expect(door).toContain('data-testid="alpha-door-pair"');
  });
  it('says what opens the Championship and how the event is played', async () => {
    const delta = (await career()).delta, door = (rating: number) => renderToStaticMarkup(<RoadProvider value={view(delta, rating)}><RoadDoor onOrdinary={() => {}} /></RoadProvider>);
    const closed = door(8), open = door(ROAD_TITLE_AT[0]!);
    expect(closed).toContain('Not enough rating');
    expect(closed).toContain(`Rating 8 / ${ROAD_TITLE_AT[0]}`);
    expect(closed).toContain(`${ROAD_TITLE_AT[0]! - 8} more to get in.`);
    expect(closed).toContain('One loss and you’re out.');
    // Short of rating the Championship can only be looked at, never entered.
    expect(closed).not.toContain('Enter the Championship');
    expect(open).toContain('Championship unlocked');
    expect(open).not.toContain('Not enough rating');
  });
  it('keeps any field in one row and every pair one tap away', () => {
    const field = (others: number) => renderToStaticMarkup(<PairField title="Who is in" pairs={[...Array.from({ length: others }, (_, i) => ({ id: String(i), name: `Pair & No${i}` })),
      { id: 'c', name: 'Top & Pair', note: 'Champions', featured: true }]} />);
    const four = field(2), sixteen = field(14);
    expect(four).not.toContain('pair-field-more');
    expect(sixteen).toContain('<b>+12</b>');
    const [inline, sheet] = sixteen.split('<dialog');
    expect(inline).toContain('Top &amp; Pair');
    expect(inline).not.toContain('No2<');
    for (let i = 0; i < 14; i++) expect(sheet).toContain(`No${i}<`);
  });
  it('shows the rating gate on a result instead of any title meter, and nothing while an event runs', async () => {
    const delta = (await career()).delta, gate = (v: RoadView) => renderToStaticMarkup(<RoadProvider value={v}><AlphaResultGate /></RoadProvider>);
    expect(gate(view(delta, 8))).toContain(`8 / ${ROAD_TITLE_AT[0]}`);
    expect(gate(view(delta, 8))).not.toContain('unlocked');
    expect(gate(view(delta, ROAD_TITLE_AT[0]!))).toContain('Championship unlocked');
    const running: DeltaState = { ...delta, roadV1: { ...delta.roadV1!, entered: 1, active: { kind: 'open', chapter: 0, edition: 1, wins: [] } } };
    expect(gate(view(running, 8))).toBe('');
    expect(gate(view({ ...delta, roadV1: freshRoad() }, 8))).toBe('');
  });
  it('leaves the Championship final to the title set that Match already shows', async () => {
    const delta = (await career()).delta;
    const final: DeltaState = { ...delta, roadV1: { ...delta.roadV1!, entered: 1, active: { kind: 'title', chapter: 0, edition: 1, wins: [1] } } };
    expect(renderToStaticMarkup(<RoadProvider value={view(final, ROAD_TITLE_AT[0]!)}><RoundCard plan="balanced" onPlan={() => {}} /></RoadProvider>)).toBe('');
  });
  it('renders nothing outside the TEST, and the help only after a losing run', async () => {
    const save = await career(), help = (road: RoadView, log: string) => renderToStaticMarkup(<RoadProvider value={road}><RatingProvider value={ledger(results(log))}><StallHelp state={save.delta} rpg={save.rpg} disabled={false} onGo={() => {}} /></RatingProvider></RoadProvider>);
    expect(help(view(save.delta, 0), 'llllllwwww')).toContain('6 of your last 10 sets were lost');
    expect(help(view(save.delta, 0), 'lllllwwwww')).toBe('');
    const other = view({ ...save.delta, roadV1: freshRoad() }, 0);
    expect(help(other, 'llllllllll')).toBe('');
    expect(renderToStaticMarkup(<RoadProvider value={other}><RoadDoor onOrdinary={() => {}} /></RoadProvider>)).toBe('');
  });
});


it('shows one compact line for the actual next authored road seat across clubs, never a generated seat', async () => {
  const delta = (await career()).delta;
  let voiced = 0, quiet = 0;
  for (let chapter = 0; chapter < 4; chapter++) {
    for (let edition = 1; edition <= 12; edition++) {
      const run = { kind: 'open' as const, chapter, edition, wins: [] };
      const road = { ...delta, cleared: chapter, roadV1: { ...delta.roadV1!, entered: edition, active: run } };
      const seat = roadOpponent(road, run, 0);
      const html = renderToStaticMarkup(<RoadProvider value={view(road, 0)}><RoundCard plan="balanced" onPlan={() => {}} /></RoadProvider>);
      const authored = seat.role === 'regular' && seat.id === 'club:' + seat.name;
      expect(html.match(/data-testid="alpha-round-voice"/g)?.length ?? 0).toBe(authored ? 1 : 0);
      expect(html.match(/data-testid="alpha-round-play"/g)).toHaveLength(1);
      if (authored) voiced++; else quiet++;
    }
  }
  expect(voiced).toBeGreaterThan(0);
  expect(quiet).toBeGreaterThan(0);
});

it('keeps the fair poster to the actual waiting round and historical-peak gate, with the older card unchanged', async()=>{
  const delta=(await career()).delta,practice=<button type="button" data-testid="poster-practice">Practice</button>;
  const run={kind:'title' as const,chapter:1,edition:1,wins:[1]};
  const road={...delta,cleared:1,roadV1:{...delta.roadV1!,entered:1,active:run}};
  const round=renderToStaticMarkup(<RoadProvider value={view(road,79)}><RoundCard poster fullRoad plan="net_pressure" onPlan={()=>{}} onOrdinary={()=>{}} practice={practice}/><RoadDoor poster onOrdinary={()=>{}} practice={practice}/></RoadProvider>);
  expect(round).toContain(`aria-label="Round 2 of 3 · ${ROAD_SIZES[1]} pairs"`);
  expect(round).toContain(roadOpponent(road,run,1).name.replace('&','&amp;'));
  expect(round.split('</ol>')[0]!.match(/data-state="won"/g)).toHaveLength(1);
  expect(round.match(/data-testid="alpha-round-play"/g)).toHaveLength(1);
  expect(round.match(/data-testid="poster-practice"/g)).toHaveLength(1);
  expect(round).toMatch(/aria-pressed="true"[^>]*data-testid="alpha-plan-net_pressure"/);
  expect(round).not.toContain('alpha-road-door');
  const between={...delta,cleared:1};
  const door=(qualificationRating:number,poster:boolean)=>renderToStaticMarkup(<RoadProvider value={{...view(between,79),law:'world-comparable-elo',qualificationRating}}><RoadDoor poster={poster} onOrdinary={()=>{}} you={{name:'Alex',partnerId:delta.athlete.selectedPartnerId}} practice={practice}/></RoadProvider>);
  const locked=door(800,true),unlocked=door(850,true),legacy=door(850,false);
  expect(locked).toContain('Best qualification rating 800 / 850');
  expect(locked).toContain('50 more to get in.');
  expect(locked).not.toContain('data-testid="alpha-door-enter"');
  expect(unlocked).toContain('Best qualification rating 850 / 850');
  expect(unlocked.match(/data-testid="alpha-door-enter"/g)).toHaveLength(1);
  expect(unlocked).not.toContain('alpha-door-pair');
  for(const seat of roadDraw(between,roadEnter(between.roadV1!,'title',1).active!).filter(s=>s.role!=='player'))
    expect(unlocked).toContain(seat.name.replace('&','&amp;'));
  expect(legacy).toContain('alpha-door-pair');
  expect(legacy).not.toContain('class="ep"');
});
