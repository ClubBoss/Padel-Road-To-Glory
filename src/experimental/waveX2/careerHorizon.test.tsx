import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { freshRpg, LONG_ATHLETE_THRESHOLDS, type RpgState } from '../../lib/legacies/progression';
import { collectable, freshInc, INC_VERSION_V2, type IncState } from '../incrementalV02/state';
import { createArchiveCareer } from '../v10g/sportFirst';
import type { DeltaState } from '../w19/deltaEngine';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { CareerHorizonCard } from './CareerHorizonCard';
import { careerHorizon, nextHomePlan } from './careerHorizonPlan';
import { audienceRate, movePrice, PHASE2_V2, price } from '../incrementalV02/economy';
import { beginReturnSession, readReturnSnapshot, RETURN_AWAY_MS, returnLines, returnSnapshot, returnSnapshotKey, writeReturnSnapshot } from './returnSummary';
import { ReturnSummaryCard } from './ReturnSummaryCard';
import { trophyShelf, TrophyShelf } from './TrophyShelf';

const t = (en: string) => en;
const base = (): DeltaState => createArchiveCareer(1000, 'sport-stable');
const longRpg = (xp: number): RpgState => ({ ...freshRpg(), xp, athleteDevelopmentV1: 3 });
const inc = (d: DeltaState): IncState => freshInc(d, 'phase2-200', undefined, INC_VERSION_V2);
const ids = (goals: ReturnType<typeof careerHorizon>) => goals.map(goal => goal.id);
const memory = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); }, m }; };
const noop = () => undefined;

describe('career horizon (read-only goals from saved records)', () => {
  it('starts with the first win and its real sponsor step', () => {
    const d = base();
    const goals = careerHorizon(d, freshRpg(), inc(d));
    expect(goals[0]).toMatchObject({ id: 'first-win', term: 'season', route: 'match' });
    expect(goals[0]!.brings?.[0]).toBe('sponsor $0/h → $6/h');
    expect(ids(goals)).toContain('crown');
  });

  it('names the club title with sponsor, fame and the next club, and the next Long Athlete point', () => {
    const d = { ...base(), wins: 4, cleared: 1, titles: 1 };
    const goals = careerHorizon(d, longRpg(168), inc(d));
    const title = goals.find(goal => goal.id === 'club-title')!;
    expect(title.title[0]).toMatch(/^Regional Clay Circuit: \d\/\d wins to the title set$/);
    expect(title.brings?.[0]).toBe('sponsor $12/h → $24/h · fame ×2 → ×3, wider clip reach · opens Coastal Masters');
    const point = goals.find(goal => goal.id === 'athlete-point')!;
    expect(point).toMatchObject({ term: 'career', route: 'athlete', need: LONG_ATHLETE_THRESHOLDS[11], from: 160 });
    expect(point.title[0]).toBe('Athlete level 12: +1 skill point (Lv 8 now)');
    expect(goals.find(goal => goal.id === 'next-home')!.title[0]).toBe('Move to Shared Flat: all five trainers to Lv 25 (0/5 ready)');
  });

  it('measures the next home in real trainer levels and the exact Cash still needed, and drops unreachable homes', () => {
    const d = { ...base(), wins: 4, cleared: 1, titles: 1 };
    const home = { ...inc(d), local: { power: 24, agility: 24, control: 10, endurance: 0, computer: 3 } };
    const plan = nextHomePlan(d, home);
    const c = PHASE2_V2;
    let expected = movePrice(c, 0)!;
    for (const level of [24, 24, 10, 0, 3]) for (let l = level; l < 24; l++) expected += price(c, l);
    expect(plan).toMatchObject({ levels: 61, levelsNeeded: 120, trainers: expected - movePrice(c, 0)!, move: movePrice(c, 0) });
    expect(plan.short).toBe(Math.max(0, expected - d.athlete.economy.cashCents - collectable(home, d)));
    expect(plan.rate).toBe(1200 + audienceRate(c, home.fans));
    const goals = careerHorizon(d, longRpg(168), home);
    const next = goals.find(goal => goal.id === 'next-home')!;
    expect(next).toMatchObject({ have: 61, need: 120 });
    expect(next.brings?.[0]).toMatch(/^\$[\d,]+ more to finish trainers and move; you earn \$[\d.]+\/h at home plus set purses · trainers then grow to Lv 50$/);
    expect(ids(goals)).not.toContain('last-home');
    const rich = { ...d, athlete: { ...d.athlete, economy: { ...d.athlete.economy, cashCents: expected } } };
    expect(careerHorizon(rich, longRpg(168), home).find(goal => goal.id === 'next-home')!.brings?.[0]).toBe('your Cash and home bank cover the rest; trainers then grow to Lv 50');
  });

  it('moves to Arena medals and mastery after the Crown, and drops finished goals', () => {
    const justCrowned = { ...base(), wins: 30, cleared: FRONTIERS.length, titles: FRONTIERS.length, localWins:0 };
    for (const wins of [0,1]) {
      const d={...justCrowned,localWins:wins};
      const goals=careerHorizon(d,longRpg(400),inc(d));
      expect(goals[0]).toMatchObject({id:'arena-entry',route:'match',have:wins,need:2});
      expect(goals[0]?.choice).toBeUndefined();
      expect(ids(goals)).not.toContain('arena-medal-glass');
      const html=renderToStaticMarkup(<CareerHorizonCard goals={goals} routes={{match:noop,career:noop,choose:noop}} t={t} ru={false}/>);
      expect(html).toContain('data-testid="career-horizon-go-arena-entry"');
      expect(html).not.toContain('data-testid="career-horizon-go-arena-medal-glass"');
      const ru=renderToStaticMarkup(<ReturnSummaryCard awayMs={RETURN_AWAY_MS} lines={[]} collectable={0} next={goals[0]} onNext={noop} onClose={noop} t={(_e,r)=>r} ru />);
      expect(ru).toContain('К матчу');
      expect(ru).toContain(`Допуск к Арене: ${wins}/2 побед в обычных сетах`);
    }
    const crowned={...justCrowned,localWins:2};
    expect(careerHorizon(crowned,longRpg(400),inc(crowned))[0]).toMatchObject({id:'arena-medal-glass',choice:{kind:'cup',event:'glass'}});
    expect(ids(careerHorizon(crowned, longRpg(400), inc(crowned)))).toEqual(expect.arrayContaining(['arena-medal-glass']));
    expect(ids(careerHorizon(crowned, longRpg(400), inc(crowned)))).not.toContain('crown');
    const medals = { ...crowned, arenaMedals: ['glass', 'overhead', 'precision'] as DeltaState['arenaMedals'] };
    expect(ids(careerHorizon(medals, longRpg(400), inc(medals)))).toContain('arena-mastery-glass');
    const all = { ...medals, arenaMastery: ['glass', 'overhead', 'precision'] as DeltaState['arenaMastery'] };
    expect(ids(careerHorizon(all, longRpg(LONG_ATHLETE_THRESHOLDS[44]!), inc(all)))).not.toEqual(expect.arrayContaining(['arena-mastery-glass', 'athlete-point']));
    const lockedTours=careerHorizon({...all,localWins:0},longRpg(400),inc(all));
    expect(lockedTours[0]).toMatchObject({id:'arena-entry',route:'match',have:0,need:2});
    expect(ids(lockedTours).some(id=>id.startsWith('legacy-tour-')||id.startsWith('legacy-elite-'))).toBe(false);
  });

  it('only shows a point goal while points remain, and never offers a legacy point after level 8 without Long Athlete', () => {
    const d = base();
    expect(ids(careerHorizon(d, { ...freshRpg(), xp: 400 }, inc(d)))).not.toContain('athlete-point');
    expect(careerHorizon(d, { ...freshRpg(), xp: 25 }, inc(d)).find(g => g.id === 'athlete-point')!.title[0]).toMatch(/^Athlete level 3:/);
  });

  it('shows one immediate goal while retaining optional home, collection and long-term routes', () => {
    const state = { ...base(), wins: 4, cleared: 1, titles: 1 };
    const html = renderToStaticMarkup(<CareerHorizonCard goals={careerHorizon(state, longRpg(168), inc(state))}
      routes={{ match: noop, home: noop, athlete: noop, career: noop }} t={t} ru={false} />);
    const [immediate, optional = ''] = html.split('<details');
    expect(immediate).toContain('data-testid="career-horizon-go-club-title"');
    expect(immediate).not.toContain('data-testid="career-horizon-go-next-home"');
    expect(optional).toContain('data-testid="career-horizon-more"');
    expect(optional.slice(0, optional.indexOf('>'))).not.toContain(' open');
    expect(optional).toContain('data-testid="career-horizon-go-next-home"');
    expect(optional).toContain('data-testid="career-horizon-go-athlete-point"');
  });

  it('renders a navigation button only for goals with a supplied route, localized', () => {
    const d = { ...base(), wins: 1 };
    const goals = careerHorizon(d, longRpg(168), inc(d));
    const en = renderToStaticMarkup(<CareerHorizonCard goals={goals} routes={{ match: noop, home: noop }} t={t} ru={false} />);
    expect(en).toContain('data-testid="career-horizon-go-club-title"');
    expect(en).toContain('data-testid="career-horizon-go-next-home"');
    expect(en).not.toContain('data-testid="career-horizon-go-crown"');
    const ru = renderToStaticMarkup(<CareerHorizonCard goals={goals} routes={{}} t={(_e, r) => r} ru />);
    expect(ru).toContain('Этот сезон');
    expect(ru).toContain('Корона: все четыре титула клубов');
    expect(ru).not.toContain('<button');
  });
});

describe('trophy shelf', () => {
  it('shows won titles, medals and reputation from records', () => {
    const d = { ...base(), cleared: 2, titles: 2, arenaMedals: ['glass'] as DeltaState['arenaMedals'] };
    expect(trophyShelf(d).titles.map(x => x.won)).toEqual([true, true, false, false]);
    const html = renderToStaticMarkup(<TrophyShelf state={d} rpg={longRpg(200)} inc={inc(d)} t={t} ru={false} />);
    expect(html).toContain('data-titles="2"');
    expect(html).toMatch(/data-testid="trophy-medal-glass" data-won="true"/);
    expect(html).toMatch(/Reputation: \d+ fans · fame ×[\d.]+ · sponsor \$[\d.]+\/h · audience \$[\d.]+\/h/);
    expect(html).toContain('Athlete Lv 11');
  });
});

describe('return summary (presentation memory only)', () => {
  it('lists truthful differences and rejects malformed snapshots', () => {
    const d = base(), rpg = longRpg(150);
    const before = returnSnapshot('1', 0, d, rpg, inc(d));
    const after = returnSnapshot('1', 1, { ...d, matchSeq: d.matchSeq + 3, wins: d.wins + 2, cleared: d.cleared + 1 }, longRpg(180), { ...inc(d), fans: inc(d).fans + 40 });
    expect(returnLines(before, after).map(line => line.en)).toEqual([
      '+1 club title', '3 sets played, 2 won', 'Athlete rank now: Club regular', 'Athlete level 7 → 9', '+1 skill point', '+40 fans',
    ]);
    const store = memory();
    store.setItem(returnSnapshotKey('1'), JSON.stringify({ ...before, fans: -1 }));
    expect(readReturnSnapshot(store, '1')).toBeUndefined();
    writeReturnSnapshot(store, before);
    expect(readReturnSnapshot(store, '1')).toEqual(before);
  });

  it('appears only after a long absence and reports since the last session began', () => {
    const d = base(), rpg = longRpg(150), i = inc(d), store = memory();
    const at = (ms: number, state: DeltaState) => returnSnapshot('9', ms, state, rpg, i);
    expect(beginReturnSession(store, at(0, d))).toBeUndefined();
    const played = { ...d, matchSeq: d.matchSeq + 2, wins: d.wins + 1 };
    writeReturnSnapshot(store, at(60_000, played));
    expect(beginReturnSession(store, at(60_000 + RETURN_AWAY_MS - 1, played))).toBeUndefined();
    const back = beginReturnSession(store, at(60_000 + 3 * 3_600_000, played));
    expect(back?.awayMs).toBe(3 * 3_600_000);
    expect(back?.lines.map(line => line.en)).toEqual(['2 sets played, 1 won']);
    // The next session starts from here: nothing new to report.
    expect(beginReturnSession(store, at(60_000 + 7 * 3_600_000, played))?.lines).toEqual([]);
  });

  it('offers Collect and one route without acting during render', () => {
    const d = base(), rpg = longRpg(150), i = inc(d);
    let calls = 0;
    const html = renderToStaticMarkup(<ReturnSummaryCard awayMs={3 * 3_600_000} lines={[{ id: 'sets', en: '2 sets played, 1 won', ru: '' }]} collectable={250}
      onCollect={() => { calls += 1; }} next={careerHorizon(d, rpg, i)[0]} onNext={() => { calls += 1; }} onClose={() => { calls += 1; }} t={t} ru={false} />);
    expect(calls).toBe(0);
    expect(html).toContain('Welcome back · away 3 h 0 min');
    expect(html).toContain('Collect $2.50 of passive income');
    expect(html).toContain('data-testid="return-summary-go"');
    const quiet = renderToStaticMarkup(<ReturnSummaryCard awayMs={RETURN_AWAY_MS} lines={[]} collectable={40} onCollect={noop} onClose={noop} t={t} ru={false} />);
    expect(quiet).not.toContain('return-summary-collect');
  });
});


it('keeps the early World return to one earned achievement and leaves Play to the real Home ticket', () => {
  const html = renderToStaticMarkup(<ReturnSummaryCard compact awayMs={24*3_600_000}
    lines={[{id:'income',en:'Earned while away: $12',ru:'',value:'$12'},
      {id:'sets',en:'7 sets played, 0 won',ru:''},
      {id:'items',en:'+1 new item in the collection',ru:''},
      {id:'titles',en:'+1 club title',ru:''}]}
    collectable={1200} onCollect={noop} onPlay={noop} onClose={noop} t={t} ru={false}/>);
  expect(html).toContain('data-return-compact');
  expect(html).toContain('+1 club title');
  const [firstGlance, disclosed] = html.split('<details class="cw-return-more" data-testid="return-summary-more">');
  expect(disclosed).toBeDefined(); // Native details starts closed: the facts are preserved, but not first-glance clutter.
  expect(firstGlance).not.toContain('7 sets played, 0 won');
  expect(firstGlance).not.toContain('new item in the collection');
  expect(disclosed).toContain('7 sets played, 0 won');
  expect(disclosed).toContain('new item in the collection');
  expect(html).not.toContain('return-summary-play');
  expect(html).not.toContain('return-summary-collect');
  expect(html).toContain('data-testid="cw-return-away"');
  expect(html).toContain('data-testid="cw-return-bank-action"');
  expect(html).toContain('Collect $12');
});

it('surfaces MorningWord and optional non-match next route in compact return without auto-acting', () => {
  let called = 0;
  const html = renderToStaticMarkup(<ReturnSummaryCard compact awayMs={5 * 3_600_000}
    word={<figure className="cw-voice" data-testid="cw-morning"><blockquote>Good to see you back.</blockquote></figure>}
    lines={[{ id: 'rank', en: 'Rank #19', ru: '' }]}
    collectable={0} onCollect={() => { called += 1; }}
    next={{ id: 'home', term: 'season', route: 'home', have: 1, need: 2, title: ['Next home', 'Следующий дом'], brings: ['More income', ''] }}
    onNext={() => { called += 1; }} onClose={() => { called += 1; }} t={t} ru={false} />);
  expect(called).toBe(0);
  expect(html).toContain('data-testid="cw-morning"');
  expect(html).toContain('5 h');
  expect(html).toContain('data-testid="return-summary-go"');
  expect(html).toContain('Next home');
  expect(html).not.toContain('cw-return-bank-action');
});
