import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { playCareer } from '../../../scripts/economy-pilot/playable';
import { careerWorldMarks } from '../../../scripts/career-world-profile.mjs';
import { BASE_SEED } from '../../../scripts/economy-pilot/trace';
import { incExtension } from '../incrementalV02/extension';
import { configOf, incCurve, validInc, type IncHost } from '../incrementalV02/state';
import { canPlayChampion } from '../w19/deltaEngine';
import { techniqueStand } from './body';
import { clubReadiness, nextStage, readiness, stageAsk, stageReady } from './demands';
import { livingHomeFlag } from './flag';
import { livingAct, timesOf } from './hook';
import { HomeRoom } from '../careerWorld/HomeRoom';
import { ReadyCard, REST_SPOTS, TrainingSheet } from './LivingHome';
import { advanceLiving, drillOf, ENERGY_MS, HOME_DRILLS, LIVING_AXES, livingLevel, perMinute, REST_MS, validLiving } from './rules';

type Save = Parameters<NonNullable<Parameters<typeof playCareer>[5]>>[0];
const LIFE = { reputation: true, projects: true, clips: true, world: true, unified: true, life: true } as const;
const careers = new Map<string, Promise<Save[]>>();
/** Every save of a short simulated career; `ways` leaves a direction out. */
const career = (sets: number, seed = 0, living: { train?: false; gear?: false } | null = {}) => {
  const key = JSON.stringify([sets, seed, living]);
  if (!careers.has(key)) careers.set(key, (async () => { const all: Save[] = []; await playCareer(BASE_SEED + seed, 'returning', 'rpg3', sets, 'mixed', save => { all.push(save); }, Array.from({ length: sets }, (_, i) => i + 1), .9, 'collector', undefined, false, 2, true, false, { ...LIFE, ...(living ? { living } : {}) }); return all; })());
  return careers.get(key)!;
};
const run = (h: Save, ms: number, step = ms) => { let d = h.delta; const curve = incCurve(configOf(h.inc!), h.inc!), times = timesOf(h.inc!); for (let left = ms; left > 0; left -= step) d = advanceLiving(d, Math.min(step, left), curve, times); return d; };
/** The same career, rested, with `drill` just started. */
const at = (h: Save, drill: string) => livingAct({ ...h, delta: run((livingAct(h as IncHost, { op: 'home-stop' }) ?? h) as Save, REST_MS) } as IncHost, { op: 'home-train', drill } as never) as Save;

it('is off unless its own mark is in the address, and only inside Career World', () => {
  const world = `?${careerWorldMarks()}`;
  expect(livingHomeFlag(world)).toBe('off');
  expect(livingHomeFlag('?livingHomeV1=1')).toBe('invalid');
  expect(livingHomeFlag(`${world}&livingHomeV1=1`)).toBe('on');
});

it('keeps trial and ordinary careers apart: neither opens under the rules of the other', async () => {
  const trial = (await career(5)).at(-1)!, plain = (await career(5, 0, null)).at(-1)!;
  expect(plain.delta.livingV1).toBeUndefined();
  const under = (living: boolean) => incExtension('phase2-200', 2, 'rpg3', true, true, true, living);
  expect(Boolean(under(false).incompatible?.(plain))).toBe(false); expect(Boolean(under(true).incompatible?.(trial))).toBe(false);
  expect(Boolean(under(true).incompatible?.(plain))).toBe(true); expect(Boolean(under(false).incompatible?.(trial))).toBe(true);
});

/** `playCareer` writes, checks and opens the save again at every set it reports. */
it('opens again after every one of the first sets, whatever the luck', async () => {
  for (let seed = 0; seed < 25; seed++) for (const save of await career(3, seed)) {
    expect(validInc(save.inc!)).toBe(true); expect(validLiving(save.delta.livingV1)).toBe(true);
  }
});

it('gives the same for one long absence as for a clock that ticks every second', async () => {
  const h = at((await career(5)).at(-1)!, 'pushups'), whole = run(h, 3 * 3_600_000), ticks = run(h, 3 * 3_600_000, 1_000);
  expect(ticks.athlete.axes).toEqual(whole.athlete.axes);
  expect(ticks.livingV1!.last).toEqual(whole.livingV1!.last);
});

it('ends when the energy is gone, rests for half a minute and never starts by itself', async () => {
  const h = at((await career(5)).at(-1)!, 'rope'), before = h.delta.livingV1!.endurance;
  const end = run(h, ENERGY_MS).livingV1!;
  expect(end).toMatchObject({ tired: true, last: { drill: 'rope', ms: ENERGY_MS, end: 'tired' } }); expect(end.now).toBeUndefined();
  expect(end.endurance.level * 1e6 + end.endurance.effort).toBeGreaterThan(before.level * 1e6 + before.effort);
  const resting = { ...h, delta: run(h, ENERGY_MS + REST_MS / 2) } as Save;
  expect(livingAct(resting as IncHost, { op: 'home-train', drill: 'wall' })).toBeNull();
  const later = run(h, ENERGY_MS + 10 * 3_600_000);
  expect(later.livingV1).toMatchObject({ energyMs: ENERGY_MS }); expect(later.livingV1!.now).toBeUndefined(); expect(later.livingV1!.tired).toBeUndefined();
  expect(later.livingV1!.endurance).toEqual(end.endurance);
});

it('keeps what was earned when the exercise is changed, and waits during a match', async () => {
  const h = at((await career(5)).at(-1)!, 'pushups'), worked = { ...h, delta: run(h, 20 * 60_000) } as Save;
  const changed = livingAct(worked as IncHost, { op: 'home-train', drill: 'footwork' }) as Save;
  expect(changed.delta.athlete.axes).toEqual(worked.delta.athlete.axes);
  expect(changed.delta.livingV1).toMatchObject({ now: { drill: 'footwork', ms: 0 }, last: { drill: 'pushups', ms: 20 * 60_000, end: 'stopped' }, energyMs: ENERGY_MS - 20 * 60_000 });
  expect(livingAct({ ...changed, delta: { ...changed.delta, draft: {} as never } } as IncHost, { op: 'home-stop' })).toBeNull();
});

it('has one exercise for each attribute; a combined one splits the effort and gives no more', async () => {
  const h = (await career(5)).at(-1)!, one = () => 1;
  for (const axis of LIVING_AXES) expect(HOME_DRILLS.filter(d => d.home === 0 && d.axes.length === 1 && d.axes[0] === axis)).toHaveLength(1);
  const sum = (id: string) => LIVING_AXES.reduce((n, a) => n + perMinute(drillOf(id)!, a, one), 0);
  for (const d of HOME_DRILLS) expect(sum(d.id)).toBeCloseTo(sum('pushups'));
  expect(livingAct(h as IncHost, { op: 'home-train', drill: 'overheads' })).toBeNull();
});

it('lets no single direction carry the career', async () => {
  const cleared = async (living: { train?: false; gear?: false }) => (await career(40, 0, living)).at(-1)!.delta;
  const all = await cleared({}), matches = await cleared({ train: false, gear: false }), untrained = await cleared({ train: false }), bare = await cleared({ gear: false });
  expect(all.cleared).toBe(4);
  expect(untrained.cleared).toBeLessThan(all.cleared); expect(bare.cleared).toBe(0); expect(matches.cleared).toBe(0);
  // Closed, yet explained: the two wins are there, and the way out is named.
  expect(bare.localWins).toBeGreaterThanOrEqual(2); expect(canPlayChampion(bare)).toBe(false);
  expect(clubReadiness(bare)).toMatchObject({ ready: false, gear: 0, ask: { gear: 1 } });
});

it('raises the bar step by step on the road after the Crown', async () => {
  const d = (await career(5)).at(-1)!.delta, stages = ['open', 'regional', 'national', 'world', 3, 2, 1] as const;
  for (let i = 1; i < stages.length; i++) { const [a, b] = [stageAsk(stages[i - 1]!), stageAsk(stages[i]!)]; expect(b.body + b.gear).toBeGreaterThan(a.body + a.gear); }
  expect(stageReady(d, 'open')).toBe(false); expect(stageReady({ ...d, livingV1: undefined }, 'open')).toBe(true);
  expect(nextStage({ open: 1 }, 3)).toBe('regional'); expect(nextStage({ open: 1, regional: 1, national: 1, world: 1 }, 2)).toBe(2); expect(nextStage({ open: 1, regional: 1, national: 1, world: 1 }, 0)).toBeUndefined();
});

it('holds a technique at the level the body allows and says what is missing', async () => {
  const rpg = (await career(40)).at(-1)!.rpg!, strong = { ...rpg, ranks: { ...rpg.ranks, control: 9 } };
  const free = techniqueStand(strong, 'soft_angle', undefined).tier!;
  expect(free).toBeGreaterThan(1);
  const held = techniqueStand(strong, 'soft_angle', { level: () => 12 });
  expect(held.tier).toBe(1); expect(held.held).toMatchObject({ tier: 2, needs: [{ have: 12, need: 15 }] });
  expect(techniqueStand(strong, 'soft_angle', { level: () => 30 })).toEqual({ tier: free });
});

it('names the next level on the sheet, stops the running exercise and says which home opens the rest', async () => {
  const on = at((await career(5)).at(-1)!, 'wall'), html = renderToStaticMarkup(<TrainingSheet state={on.delta} inc={on.inc!} act={() => undefined} disabled={false} needed={{ axis: 'control', target: 8, title: 'Club 2' }} />);
  const row = (id: string) => html.split(`lh-drill-${id}`)[1]!.split('</li>')[0]!;
  expect(row('wall')).toMatch(/Control \d+ in .*Stop/); expect(row('rope')).toContain('Switch'); expect(row('rope')).not.toContain('disabled=""');
  expect(row('wall')).toContain('Needed (8)');
  expect(row('rope')).toContain('data-testid="lh-endurance-note"');
  expect(row('overheads')).toContain('Opens in home 7'); expect(row('overheads')).toContain('disabled=""');
  const capped = { ...on.delta, livingV1: { ...on.delta.livingV1!, endurance: { level: 18, effort: 0 } } };
  const capHtml = renderToStaticMarkup(<TrainingSheet state={capped} inc={on.inc!} act={() => undefined} disabled={false} />);
  expect(capHtml).toContain('Court stamina capped at 18');
});

it('turns every missing demand into a button that names the need', async () => {
  const d = (await career(5)).at(-1)!.delta, ready = readiness(d, { body: 30, gear: 30 }), go = () => undefined;
  const html = renderToStaticMarkup(<ReadyCard title="Open Cup" ready={ready} onTrain={go} onGear={go} />);
  expect(ready.body).toBe(Math.min(...LIVING_AXES.map(a => livingLevel(d, a))));
  expect(html).toContain(`${ready.body} of 30. Train it`); expect(html).toContain('to 30'); expect(html).not.toContain('disabled=""');
});

it('tucks the same athlete under the covers of the bed, or a throw on a sofa', () => {
  const room = (tier: number, pose: 'idle' | 'rest') => renderToStaticMarkup(<HomeRoom tier={tier} plate={null} hero={<b>athlete</b>} disabled={false} onGear={() => undefined} onTrain={() => undefined} t={en => en}
    life={{ titles: [], bankCents: 0, living: { pose, part: 0, says: '', kit: null } }} />);
  const over = REST_SPOTS.map((_, tier) => { expect(room(tier, 'rest')).toContain('<b>athlete</b>'); expect(room(tier, 'idle')).not.toMatch(/lh-tucked|lh-cover/); return /bed-cover-\d|--wool:#\w+/g.exec(room(tier, 'rest'))?.[0]; });
  expect(new Set(over).size).toBe(8); expect(over.slice(0, 4)).toEqual([0, 1, 2, 3].map(x => `bed-cover-${x}`)); // A made bed never gets a second blanket.
});
