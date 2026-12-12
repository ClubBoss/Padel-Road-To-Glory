import { describe, expect, it } from 'vitest';
import { BUILD_PRESETS, PracticePoint, replayPoint, SCENARIOS, type Aim, type Builds } from './simulation';

function play(scenario: typeof SCENARIOS[number], seed: number, aim: (p: PracticePoint) => Aim | null, builds: Builds = {}) {
  const p = new PracticePoint(scenario, seed, undefined, builds);
  while (!p.result && p.tick < 3600) p.step(null, aim(p));
  return p;
}
const alexStrokes = (p: PracticePoint) => p.events.filter(e => e.kind === 'stroke' && e.actor === 'alex') as Extract<PracticePoint['events'][number], { kind: 'stroke' }>[];

describe('optional shot aim', () => {
  it('leaves fully autonomous play untouched when there is no intent', () => {
    const a = play('reach', 5, () => null);
    expect(alexStrokes(a).every(s => s.requested === undefined)).toBe(true);
    expect(replayPoint(a.replayData()).ball).toEqual(a.ball);
  });

  it('records and replays aim input exactly, including a buffered release', () => {
    const p = new PracticePoint('reach', 9);
    while (!p.result && p.tick < 1500) p.step(null, p.tick > 80 && p.tick < 100 ? { x: 0.7, y: -0.8 } : null);
    const record = JSON.parse(JSON.stringify(p.replayData()));
    expect(record.inputs.some((i: { aim?: unknown }) => i.aim)).toBe(true);
    const again = replayPoint(record);
    expect(again.replayData()).toEqual(p.replayData());
    expect(again.athletes).toEqual(p.athletes);
  });

  it('buffers a released intent for the next contact and then forgets it', () => {
    const p = new PracticePoint('reach', 1);
    while (p.tick < 80) p.step(null, null);
    p.step(null, { x: 0.8, y: 0 });
    p.step(null, null);
    expect(p.aimPreview()).not.toBeNull();
    for (let i = 0; i < 130; i += 1) p.step(null, null);
    expect(p.aimPreview()).toBeNull();
  });

  it('treats intent as a request: pressure is downgraded when the contact cannot support it', () => {
    let requested = 0; let downgraded = 0;
    for (const sc of SCENARIOS) for (let seed = 1; seed <= 20; seed += 1) {
      for (const s of alexStrokes(play(sc, seed, () => ({ x: 0, y: -1 })))) {
        if (s.requested === 'pressure') { requested += 1; if (s.resolved !== 'pressure') downgraded += 1; }
      }
    }
    expect(requested).toBeGreaterThan(50);
    expect(downgraded).toBeGreaterThan(0);
    expect(downgraded).toBeLessThan(requested);
  });

  it('only steers Alex: teammates and opponents keep autonomous shot choice', () => {
    const p = play('coverage', 2, () => ({ x: 1, y: -1 }));
    const others = p.events.filter(e => e.kind === 'stroke' && e.actor !== 'alex') as Extract<PracticePoint['events'][number], { kind: 'stroke' }>[];
    expect(others.length).toBeGreaterThan(0);
    expect(others.every(s => s.requested === undefined)).toBe(true);
  });

  it('makes a pressure aim a risk and reward choice, not a free bonus', () => {
    const tally = (aim: (p: PracticePoint) => Aim | null) => {
      let winners = 0, errors = 0;
      for (const sc of SCENARIOS) for (let seed = 1; seed <= 40; seed += 1) {
        const p = play(sc, seed, aim);
        const last = p.events.filter(e => e.kind === 'stroke').at(-1);
        if (p.result?.reason === 'second_bounce' && p.result.winner === 'near') winners += 1;
        else if (p.result?.winner === 'far' && p.result.reason !== 'second_bounce' && last?.kind === 'stroke' && last.actor === 'alex') errors += 1;
      }
      return { winners, errors };
    };
    const open = (p: PracticePoint): Aim => { const r = p.athletes.filter(a => a.team === 'far'); return { x: (r[0].x + r[1].x) / 2 > 0 ? -0.6 : 0.6, y: -0.9 }; };
    const pressured = tally(open), auto = tally(() => null);
    // Fast flat shots cost execution: the aim changes outcomes in both directions and does not manufacture superiority.
    expect(pressured.winners + pressured.errors).not.toBe(auto.winners + auto.errors);
    expect(pressured.winners).toBeLessThanOrEqual(Math.ceil(auto.winners * 1.25) + 3);
  });
});

describe('athlete builds', () => {
  it('are neutral by default and act through movement and execution mechanics', () => {
    const neutral = new PracticePoint('reach', 1, undefined, { alex: BUILD_PRESETS.balanced });
    const plain = new PracticePoint('reach', 1);
    for (let i = 0; i < 200; i += 1) { neutral.step(null); plain.step(null); }
    expect(neutral.athletes[0]).toMatchObject({ x: plain.athletes[0].x, z: plain.athletes[0].z });

    const fast = new PracticePoint('reach', 1, undefined, { alex: BUILD_PRESETS.agility });
    const slow = new PracticePoint('reach', 1, undefined, { alex: { power: 5, agility: 1, control: 5 } });
    for (let i = 0; i < 90; i += 1) { fast.step({ x: -1, z: 0 }); slow.step({ x: -1, z: 0 }); }
    expect(Math.abs(fast.athletes[0].x - (-0.85))).toBeGreaterThan(Math.abs(slow.athletes[0].x - (-0.85)));
  });

  it('Control reduces Alex\'s execution errors (wall, net, out) in identical situations', () => {
    const errors = (builds: Builds) => {
      let n = 0;
      for (const sc of SCENARIOS) for (let seed = 1; seed <= 60; seed += 1) {
        const p = play(sc, seed, () => null, builds);
        const last = p.events.filter(e => e.kind === 'stroke').at(-1);
        if (p.result?.winner === 'far' && p.result.reason !== 'second_bounce' && last?.kind === 'stroke' && last.actor === 'alex') n += 1;
      }
      return n;
    };
    expect(errors({ alex: BUILD_PRESETS.control })).toBeLessThan(errors({ alex: { power: 4, agility: 3, control: 2 } }));
  });
});
