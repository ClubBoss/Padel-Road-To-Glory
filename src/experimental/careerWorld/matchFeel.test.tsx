import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { stageSetup } from '../livePractice/careerSetup';
import { PracticePoint, type PracticeEvent, type Terminal } from '../livePractice/simulation';
import type { Finish, PointResult } from '../livePractice/ball';
import type { RoadMark } from '../longTerm/preCrownRoad';
import { LingeringReason, PointReason, SetIntroCard } from './matchFeelView';
import { contactQuality, introKey, introSeen, markIntroSeen, matchFeelTest, pointReasonWord, setIntro, type IntroSetup } from './matchFeel';

const result = (reason: Finish, winner: 'near' | 'far' = 'near'): PointResult => ({ winner, reason });
const terminal = (team: 'near' | 'far'): Terminal => ({ kind: 'forced_error', actor: team === 'near' ? 'alex' : 'mia', team, action: 'forehand' });

describe('Match Feel TEST gate', () => {
  it('is on only under the one exact Unified Alpha mark', () => {
    expect(matchFeelTest(new URLSearchParams('unifiedAlphaTest=1'))).toBe(true);
    for (const q of ['', 'unifiedAlphaTest=0', 'unifiedAlphaTest=1&unifiedAlphaTest=1', 'careerWorld1=1', 'preCrownTest=1']) expect(matchFeelTest(new URLSearchParams(q))).toBe(false);
  });
});

describe('the reason of a point', () => {
  it('names every recorded finish', () => {
    const reasons: Finish[] = ['second_bounce', 'own_floor', 'direct_wall', 'own_mesh', 'net', 'out'];
    expect(reasons.map(r => pointReasonWord(result(r), terminal('far')))).toEqual(['TWO BOUNCES', 'OWN SIDE', 'OUT', 'OWN FENCE', 'NET', 'OUT']);
  });
  it('does not call the winning ball that left the court an error', () => {
    expect(pointReasonWord(result('out', 'near'), terminal('near'))).toBe('BOUNCED OUT');
    expect(pointReasonWord(result('out', 'near'), terminal('far'))).toBe('OUT');
    expect(pointReasonWord(result('out'), undefined)).toBe('OUT');
  });
  it('separates a first fault from a double fault', () => {
    expect(pointReasonWord(result('service_fault'), undefined, 'fault')).toBe('FAULT');
    expect(pointReasonWord(result('service_fault'), undefined, 'double')).toBe('DOUBLE FAULT');
  });
  it('says whose point it was, and nothing of it after a first fault', () => {
    const won = renderToStaticMarkup(<LingeringReason reason={{ word: 'NET', won: true, fault: false }} />);
    expect(won).toContain('Point won');
    expect(renderToStaticMarkup(<LingeringReason reason={{ word: 'FAULT', won: false, fault: true }} />)).not.toContain('Point');
    expect(renderToStaticMarkup(<PointReason reason={{ word: 'OUT', won: false, fault: false }} />)).toContain('data-side="lost"');
  });
});

const stroke = (over: Partial<Extract<PracticeEvent, { kind: 'stroke' }>> = {}): PracticeEvent =>
  ({ kind: 'stroke', tick: 1, actor: 'alex', action: 'forehand', x: 0, y: 1, z: 3, reach: 1, offGlass: false, speed: 15, stretch: .5, incoming: 12, ...over });

describe('how Alex met the ball', () => {
  it('claims only the two ends the kernel itself draws', () => {
    expect(contactQuality(stroke({ stretch: .69 }))).toBe('Clean');
    expect(contactQuality(stroke({ stretch: .7 }))).toBeUndefined();
    expect(contactQuality(stroke({ stretch: .94 }))).toBeUndefined();
    expect(contactQuality(stroke({ stretch: .95 }))).toBe('Stretched');
    expect(contactQuality(stroke({ stretch: .3, incoming: 20 }))).toBeUndefined();
    expect(contactQuality(stroke({ stretch: .99, incoming: 25 }))).toBe('Stretched');
  });
  it('says nothing about a serve, another athlete or another event', () => {
    expect(contactQuality(stroke({ incoming: 0, stretch: 0 }))).toBeUndefined();
    expect(contactQuality(stroke({ actor: 'mateo' }))).toBeUndefined();
    expect(contactQuality({ kind: 'whiff', tick: 1, actor: 'alex', reason: 'unreachable' })).toBeUndefined();
  });
  it('reads a played point without changing it', () => {
    const setup = stageSetup('early');
    const play = (read: boolean) => {
      const point = new PracticePoint('reach', 7, setup.setup.styles, setup.builds);
      for (let i = 0; i < 4000 && !point.result; i++) { point.step({ x: 0, z: 0 }); if (read) point.events.forEach(contactQuality); }
      return JSON.stringify([point.result, point.events]);
    };
    expect(play(true)).toBe(play(false));
  });
});

const setup = (over: Partial<IntroSetup> = {}): IntroSetup => ({ champion: false, ...over });
const road = (over: Partial<RoadMark> = {}): RoadMark => ({ v: 1, kind: 'open', chapter: 1, edition: 1, round: 0, ...over });

describe('what the set is played for', () => {
  it('promises nothing for an ordinary set', () => {
    expect(setIntro(setup())).toEqual({ event: 'Club set' });
  });
  it('names the round of a bracket and what a win and a loss do', () => {
    expect(setIntro(setup(), undefined, road())).toMatchObject({ event: 'Knockout · Quarter-final', stake: 'Win to reach the semi-final · a loss ends the event' });
    expect(setIntro(setup(), undefined, road({ round: 2 })).stake).toBe('Win to take the Knockout · a loss ends the event');
    expect(setIntro(setup({ champion: true }), 'club-1', road({ kind: 'title', round: 2 }))).toMatchObject({ event: 'Championship · Final', stake: 'Win to take the club title · a loss ends the event' });
  });
  it('names a title, a cup leg and a league set', () => {
    expect(setIntro(setup({ champion: true }), 'club-0')).toMatchObject({ event: 'Title set', stake: 'Win to take the club title' });
    expect(setIntro(setup({ champion: true }))).not.toHaveProperty('stake');
    expect(setIntro(setup({ rankedCupEventV1: { format: 'cup-v1', leg: 0 } }))).toMatchObject({ event: 'Open Cup · Semi-final', stake: 'Win to reach the final' });
    expect(setIntro(setup({ rankedEventV1: { leg: 1 } })).event).toBe('World League · Set 2 of 2');
  });
  it('shows the pairs, the rating only when the career counts one', () => {
    const card = renderToStaticMarkup(<SetIntroCard intro={setIntro(setup())} ours="You & Diego" theirs="Marco & Luis" rating={{ win: 6, loss: -2 }} />);
    expect(card).toContain('You &amp; Diego');
    expect(card).toContain('Marco &amp; Luis');
    expect(card).toContain('Rating: win +6 · loss −2');
    expect(card).not.toContain('<button');
    expect(renderToStaticMarkup(<SetIntroCard intro={setIntro(setup())} ours="a" theirs="b" />)).not.toContain('Rating');
  });
});

describe('one introduction for a set', () => {
  const notes = () => { const kept = new Map<string, string>(); return { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => { kept.set(k, v); } }; };
  it('remembers a set across a reload and forgets only the oldest', () => {
    const store = notes(), first = introKey({ seed: 'career', seq: 1 });
    expect(introSeen(first, store)).toBe(false);
    markIntroSeen(first, store);
    expect(introSeen(first, store)).toBe(true);
    expect(introSeen(introKey({ seed: 'career', seq: 2 }), store)).toBe(false);
    for (let i = 2; i < 20; i++) markIntroSeen(introKey({ seed: 'career', seq: i }), store);
    expect(introSeen(first, store)).toBe(false);
    expect(introSeen(introKey({ seed: 'career', seq: 19 }), store)).toBe(true);
  });
  it('survives a phone that keeps no notes', () => {
    const broken = { getItem: () => { throw new Error('no'); }, setItem: () => { throw new Error('no'); } };
    expect(introSeen('x', broken)).toBe(false);
    expect(() => markIntroSeen('x', broken)).not.toThrow();
  });
});
