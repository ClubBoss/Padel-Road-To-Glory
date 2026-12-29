import { describe, expect, it } from 'vitest';
import type { LivePoint } from '../livePractice/liveObjectives';
import type { LiveMatchRecord } from '../liveSettlement/record';
import { diagnoseLiveSet, diagnosisOf, rememberDiagnosis, diagnosisAction, verifiedLossFactsOf } from './matchDiagnosis';

const pt = (events: unknown[], net?: { ours: [number, number]; theirs: [number, number] }) =>
  ({ events, result: { winner: 'far', reason: 'net' }, ...(net ? { net } : {}) }) as unknown as LivePoint;

describe('real match weakness diagnosis', () => {
  it('diagnoses repeated failed glass recoveries and routes to Practice', () => {
    const glassFail = pt([
      { kind: 'surface', tick: 30, surface: 'glass', wall: 'back', x: 1, y: 1, z: 10 },
      { kind: 'stroke', tick: 40, actor: 'alex', action: 'backhand', x: 1, y: 0.8, z: 8, speed: 14, stretch: 0.5, offGlass: true, incoming: 12 },
      { kind: 'point', tick: 55, terminal: { actor: 'alex', kind: 'unforced_error' } },
    ]);
    const diag = diagnoseLiveSet([glassFail, glassFail]);
    expect(diag?.kind).toBe('glass');
    expect(diag?.fact).toContain('2 points off the glass');
    expect(diag?.action).toEqual({ kind: 'practice' });
  });

  it('diagnoses late arrival when >= 35% of strokes are stretched and routes to Agility', () => {
    const strokes = Array.from({ length: 6 }, (_, i) => ({
      kind: 'stroke', tick: 10 + i * 15, actor: 'alex', action: 'forehand', x: 0, y: 1, z: 5, speed: 16, stretch: i < 3 ? 0.85 : 0.2, offGlass: false, incoming: 12,
    }));
    const diag = diagnoseLiveSet([pt(strokes)]);
    expect(diag?.kind).toBe('late');
    expect(diag?.fact).toContain('50%');
    expect(diag?.action).toEqual({ kind: 'drill', axis: 'agility' });
  });

  it('diagnoses net errors when errors outpace winners and routes to Control', () => {
    const netMiss = pt([
      { kind: 'stroke', tick: 20, actor: 'alex', action: 'forehand', x: 0, y: 1, z: 4, speed: 16, stretch: 0.2, offGlass: false, incoming: 12 },
      { kind: 'point', tick: 32, terminal: { actor: 'alex', kind: 'unforced_error' } },
    ]);
    const diag = diagnoseLiveSet([netMiss, netMiss]);
    expect(diag?.kind).toBe('errors');
    expect(diag?.action).toEqual({ kind: 'drill', axis: 'control' });
  });

  it('never calls a legal winning out/net ball a mistake or a serve a stretched return', () => {
    const events = Array.from({ length: 10 }, (_, i) => ({
      kind: 'stroke', tick: 20 + i * 10, actor: 'alex', action: 'forehand', speed: 15, stretch: 0.9, incoming: 0, offGlass: false,
    }));
    const p = pt([...events, { kind: 'point', tick: 140, winner: 'near', reason: 'net', terminal: { actor: 'alex', kind: 'forced_error' } }]);
    expect(diagnoseLiveSet([{ ...p, result: { ...p.result, winner: 'near' } }])).toBeUndefined();
  });

  it('does not attribute intervening glass bounces to an ordinary return', () => {
    const p = pt([
      { kind: 'surface', tick: 29, surface: 'glass' },
      { kind: 'stroke', tick: 30, actor: 'alex', action: 'forehand', speed: 14, stretch: 0.2, offGlass: false, incoming: 12 },
      { kind: 'point', tick: 50, terminal: { actor: 'alex', kind: 'unforced_error' } },
    ]);
    expect(diagnoseLiveSet([p,p])?.kind).toBe('errors');
  });

  it('does not advise a weakness in partner shot types from the player alone', () => {
    const events = Array.from({ length: 10 }, (_, i) => ({
      kind: 'stroke', tick: 20 + i * 10, actor: 'alex', action: 'forehand', speed: 15, stretch: 0.1, incoming: 12, offGlass: false,
    }));
    const diag = diagnoseLiveSet([pt(events)]);
    expect(diag?.fact).toBe('You played no lobs or volleys on returns');
  });

  it('offers movement practice after repeated unreturned opponent winners without blaming an individual', () => {
    const wonAtSecondBounce = (actor: 'mia' | 'leo') => ({
      ...pt([
        { kind: 'stroke', tick: 20, actor: 'mateo', action: 'backhand', incoming: 12, stretch: 0.2 },
        { kind: 'stroke', tick: 40, actor, action: 'lob', incoming: 12, stretch: 0.2 },
        { kind: 'surface', tick: 70, surface: 'floor' },
        { kind: 'point', tick: 100, winner: 'far', reason: 'second_bounce', terminal: { actor, team: 'far', kind: 'winner' } },
      ]),
      result: { winner: 'far', reason: 'second_bounce' },
    }) as LivePoint;
    const first = wonAtSecondBounce('mia'), second = wonAtSecondBounce('leo');
    expect(diagnoseLiveSet([first])).toBeUndefined();
    const diag = diagnoseLiveSet([first, second]);
    expect(diag).toMatchObject({
      kind: 'unreturned',
      fact: 'Your pair conceded 2 points on the second bounce',
      action: { kind: 'practice' },
    });
    expect(diag?.cue).toContain('Move');
    // A receiving contact, wrong terminal classification, and a legal own winning ball are not missed returns.
    const touched = { ...first, events: [...first.events.slice(0, -1),
      { kind: 'stroke', tick: 80, actor: 'alex', action: 'forehand', incoming: 12, stretch: 0.2 },
      first.events.at(-1)!] } as unknown as LivePoint;
    const fault = { ...first, result: { winner: 'far', reason: 'service_fault' } } as LivePoint;
    const ownWin = { ...first, result: { winner: 'near', reason: 'second_bounce' } } as LivePoint;
    expect(diagnoseLiveSet([first, touched, fault, ownWin])).toBeUndefined();
    const glassFail = pt([
      { kind: 'stroke', tick: 20, actor: 'alex', action: 'backhand', incoming: 12, stretch: 0.2, offGlass: true },
      { kind: 'point', tick: 40, terminal: { actor: 'alex', kind: 'unforced_error' } },
    ]);
    expect(diagnoseLiveSet([first, second, glassFail, glassFail])?.kind).toBe('glass');
  });

  it('carries the latest verified diagnosis across the encoded/decoded result record, never another match', () => {
    const record = { matchId: 'loss-1', setupDigest: 'setup-1', outcomeDigest: 'outcome-1', slot: 'slot-1', kernelVersion: 'kernel' } as LiveMatchRecord;
    const glassFail = pt([
      { kind: 'stroke', tick: 20, actor: 'alex', action: 'backhand', incoming: 12, stretch: 0.2, offGlass: true },
      { kind: 'point', tick: 40, terminal: { actor: 'alex', kind: 'unforced_error' } },
    ]);
    rememberDiagnosis(record, [glassFail, glassFail]);
    expect(diagnosisOf(structuredClone(record))?.kind).toBe('glass');
    expect(diagnosisOf({ ...record, matchId: 'different-match' })).toBeUndefined();
    expect(diagnosisOf({ ...record, outcomeDigest: 'different-outcome' })).toBeUndefined();
    expect(diagnosisOf({ ...record, setupDigest: 'different-setup' })).toBeUndefined();
    rememberDiagnosis({ ...record, matchId: 'later-match' }, []);
    expect(diagnosisOf(structuredClone(record))).toBeUndefined();
  });

  it('returns undefined when no real weakness threshold was crossed', () => {
    const clean = pt([
      { kind: 'stroke', tick: 20, actor: 'alex', action: 'volley_fh', x: 0, y: 1.2, z: 2, speed: 20, stretch: 0.1, offGlass: false, incoming: 12 },
      { kind: 'point', tick: 35, terminal: { actor: 'alex', kind: 'winner' } },
    ]);
    expect(diagnoseLiveSet([clean])).toBeUndefined();
  });
});

it('never recommends an unrelated drill below a recorded diagnosis', () => {
  const diagnosis = {kind:'late', fact:'Stretched returns', cue:'Train agility', action:{kind:'drill',axis:'agility'}} as const;
  expect(diagnosisAction(diagnosis,true,true)).toEqual({kind:'drill',axis:'agility'});
  expect(diagnosisAction(diagnosis,false,true)).toEqual({kind:'practice'});
  expect(diagnosisAction(diagnosis,false,false)).toBeUndefined();
});

it('keeps one verified loss observation tied to the exact result, even without a diagnosis', () => {
  const record = { matchId:'loss-observed', setupDigest:'setup', outcomeDigest:'outcome', slot:'slot', kernelVersion:'kernel' } as LiveMatchRecord;
  const partnerOut = pt([{kind:'point',winner:'far',reason:'out',terminal:{actor:'mateo',team:'near',kind:'unforced_error',action:'smash'}}]);
  rememberDiagnosis(record,[partnerOut]);
  expect(diagnosisOf(record)).toBeUndefined();
  expect(verifiedLossFactsOf(structuredClone(record))?.last).toEqual(partnerOut);
  expect(verifiedLossFactsOf(record)?.readout).toMatchObject({total:1,otherOwn:1});
  expect(verifiedLossFactsOf({...record,outcomeDigest:'different'})).toBeUndefined();
});
