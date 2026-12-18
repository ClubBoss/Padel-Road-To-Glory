import { describe, expect, it } from 'vitest';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { advanceBall, driveToCapped, type Ball, type Contact } from './ball';
import { OPPONENT_PROFILE_IDS, type OpponentPolicyV1, type OpponentProfileId } from './opponentPolicyV1';
import {
  d23RivalPolicyForOrdinaryLive, selectD23RivalAlternative,
  type D23RivalAlternative, type D23RivalContact, type D23RivalIntent,
} from './d23RivalAdapter';

const policy = (a: OpponentProfileId, b = a): OpponentPolicyV1 => ({ version: 1, far: [a, b] });
const ordinary = { actor: 'mia', family: 'ground', underPressure: false, rivalsAtNet: false, ordinaryIntent: 'ordinary' } as const;
const contact = (patch: Partial<D23RivalContact>): D23RivalContact => ({ ...ordinary, ...patch });
const choice = (intent: D23RivalIntent, legal = true): D23RivalAlternative<number> => ({ intent, legal, shot: 1 });
const front = choice('front_corner');
const deep = choice('deep_corner');
const lob = choice('pressure_lob');
const smash = choice('smash');
const bandeja = choice('bandeja');

describe('frozen D23 ordinary roster', () => {
  it('reuses every named donor pair, in the canonical frontier and ordered far seats', () => {
    const picks = FRONTIERS.flatMap(f => f.ordinaryRivals.map(r =>
      d23RivalPolicyForOrdinaryLive({ champion: false, rivalName: r.name, frontierIndex: f.index }, true)));
    expect(picks).toEqual([
      policy('all_rounder'), policy('defensive_retriever', 'lob_specialist'),
      policy('net_attacker', 'power_finisher'), policy('lob_specialist', 'control_player'),
      policy('all_rounder', 'net_attacker'), policy('defensive_retriever', 'control_player'),
      policy('power_finisher', 'net_attacker'), policy('control_player', 'power_finisher'),
    ]);
    expect(new Set(picks.flatMap(p => p?.far ?? []))).toEqual(new Set(OPPONENT_PROFILE_IDS));
    expect(Object.isFrozen(picks[1])).toBe(true);
    expect(Object.isFrozen(picks[1]?.far)).toBe(true);
  });

  it('is not admission authority and fails closed for protected, wrong-frontier and unknown pairs', () => {
    const valid = { champion: false, rivalName: 'Nora & Sam', frontierIndex: 0 } as const;
    expect(d23RivalPolicyForOrdinaryLive(valid, false)).toBeUndefined();
    expect(d23RivalPolicyForOrdinaryLive({ ...valid, frontierIndex: 1 }, true)).toBeUndefined();
    expect(d23RivalPolicyForOrdinaryLive({ ...valid, frontierIndex: NaN }, true)).toBeUndefined();
    expect(d23RivalPolicyForOrdinaryLive({ ...valid, rivalName: 'Unmapped' }, true)).toBeUndefined();
    expect(d23RivalPolicyForOrdinaryLive({ ...valid, champion: true }, true)).toBeUndefined();
    expect(d23RivalPolicyForOrdinaryLive({
      ...valid, bo3Leg: { version: 'bo3-rpg-v2', ordinal: 0, first: 'near' },
    }, true)).toBeUndefined();
    expect(d23RivalPolicyForOrdinaryLive(undefined, true)).toBeUndefined();
  });
});

describe('D23 contextual rival ranking over existing legal choices', () => {
  it('gives all six a different grounded decision pattern at identical contacts', () => {
    const situations = [
      contact({ family: 'volley' }),
      contact({ family: 'overhead' }),
      contact({ family: 'ground', rivalsAtNet: true }),
      contact({ family: 'ground', underPressure: true }),
      contact({ family: 'glass' }),
    ];
    const shots = [front, deep, lob, smash, bandeja];
    const patterns = OPPONENT_PROFILE_IDS.map(id => situations.map(s =>
      selectD23RivalAlternative(policy(id), s, shots)?.intent ?? null));
    expect(patterns).toEqual([
      ['front_corner', null, null, null, null],
      [null, null, null, 'pressure_lob', 'deep_corner'],
      [null, null, 'pressure_lob', null, null],
      ['deep_corner', 'smash', null, null, null],
      [null, 'bandeja', null, null, 'deep_corner'],
      [null, null, null, null, null],
    ]);
    expect(new Set(patterns.map(p => JSON.stringify(p))).size).toBe(6);
  });

  it('honors the existing far slots and returns the exact existing candidate, not a new shot', () => {
    const setup = policy('net_attacker', 'power_finisher');
    const atNet = contact({ family: 'volley' });
    expect(selectD23RivalAlternative(setup, atNet, [deep, front])).toBe(front);
    expect(selectD23RivalAlternative(setup, { ...atNet, actor: 'leo' }, [deep, front])).toBe(deep);
    expect(selectD23RivalAlternative(setup, { ...atNet, actor: 'alex' }, [deep, front])).toBeUndefined();
    expect(selectD23RivalAlternative(setup, { ...atNet, actor: 'mateo' }, [deep, front])).toBeUndefined();
  });

  it('falls back to the original when the shot is illegal, redundant, unavailable, or inappropriate', () => {
    const attacker = policy('net_attacker');
    const atNet = contact({ family: 'volley' });
    expect(selectD23RivalAlternative(attacker, atNet, [choice('front_corner', false), deep])).toBeUndefined();
    expect(selectD23RivalAlternative(attacker, { ...atNet, ordinaryIntent: 'front_corner' }, [front])).toBeUndefined();
    expect(selectD23RivalAlternative(attacker, { ...atNet, underPressure: true }, [front])).toBeUndefined();
    expect(selectD23RivalAlternative(attacker, { ...atNet, family: 'serve' }, [front])).toBeUndefined();
    expect(selectD23RivalAlternative(undefined, atNet, [front])).toBeUndefined();
    expect(selectD23RivalAlternative({ version: 2, far: attacker.far }, atNet, [front])).toBeUndefined();
    expect(selectD23RivalAlternative({ version: 1, far: ['net_attacker'] }, atNet, [front])).toBeUndefined();
    expect(selectD23RivalAlternative(policy('all_rounder'), atNet, [front])).toBeUndefined();
  });

  it('does not substitute a lob for the existing mandatory post-glass shot family', () => {
    const rival = policy('lob_specialist');
    const glass = contact({ family: 'glass', underPressure: true, rivalsAtNet: true });
    expect(selectD23RivalAlternative(rival, glass, [lob])).toBeUndefined();
    expect(selectD23RivalAlternative(policy('defensive_retriever'), glass, [lob, deep])).toBe(deep);
  });

  it('selects two distinct legal first-bounce landings on the exact same physical volley feed', () => {
    const incoming: Ball = {
      x: -0.9, y: 1.05, z: -2.7, vx: 0, vy: -1, vz: -13, hitter: 'near', bounced: false, offGlass: false,
    };
    const nominate = (intent: D23RivalIntent, z: number): D23RivalAlternative<Contact | undefined> => {
      const ball = { ...incoming };
      let first: Contact | undefined;
      if (driveToCapped(ball, 2.5, z, 0.8, 'far', Infinity)) {
        for (let frame = 0; frame < 144 && !first; frame += 1) {
          const ended = advanceBall(ball, 1 / 60, e => { first ??= e; });
          if (ended) break;
        }
      }
      return { intent, legal: first?.surface === 'floor' && first.team === 'near', shot: first };
    };
    const alternatives = [nominate('front_corner', 3.7), nominate('deep_corner', 8.72)];
    expect(alternatives.map(a => a.legal)).toEqual([true, true]);
    const atNet = contact({ family: 'volley' });
    const shallow = selectD23RivalAlternative(policy('net_attacker'), atNet, alternatives);
    const deeper = selectD23RivalAlternative(policy('power_finisher'), atNet, alternatives);
    expect(shallow).toBe(alternatives[0]);
    expect(deeper).toBe(alternatives[1]);
    expect(deeper!.shot!.z - shallow!.shot!.z).toBeGreaterThan(4);
    expect(incoming.hitter).toBe('near');
  });
});
