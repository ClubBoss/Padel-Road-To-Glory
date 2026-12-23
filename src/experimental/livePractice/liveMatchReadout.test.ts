import { describe, expect, it } from 'vitest';
import { stageSetup } from './careerSetup';
import { physicalBuildsV1 } from './physicalV1';
import { gameOneChangeoverSummary, setSportingDebriefLines, summarizeLivePoints, summarizeLostPoints, pointLossLesson } from './liveMatchReadout';
import { PracticePoint, RACKET_D23_RPG_V2, type PracticeEvent } from './simulation';
import { playLiveSet } from '../liveSettlement/driver';
import { CONVERGENCE_SCALE } from './sportingSetup';
import { reviewClubLiveSet } from '../waveX3/LastSetReplay';

const tEn = (en: string) => en;
const tRu = (_en: string, ru: string) => ru;

describe('D5/D3 live match readout and post-set sporting debrief', () => {
  it('accurately counts real rally actions, hero techniques, and rival profile decisions', () => {
    const events: PracticeEvent[] = [
      { kind: 'stroke', tick: 10, actor: 'alex', action: 'forehand', x: 0, y: 1, z: 7, reach: 0, offGlass: false, speed: 15, stretch: 0, incoming: 0 }, // serve ignored
      { kind: 'stroke', tick: 30, actor: 'mia', action: 'lob', x: 1, y: 1, z: -6, reach: 0.4, offGlass: false, speed: 14, stretch: 0.4, incoming: 15, rivalDecision: 'pressure_lob' },
      { kind: 'stroke', tick: 55, actor: 'alex', action: 'volley_fh', x: 1, y: 1.5, z: 3, reach: 0.3, offGlass: false, speed: 18, stretch: 0.3, incoming: 14, softAngle: { fromDepth: 3.7, toDepth: 3.05 } },
      { kind: 'stroke', tick: 75, actor: 'leo', action: 'forehand', x: -2, y: 0.8, z: -9, reach: 0.6, offGlass: true, speed: 13, stretch: 0.7, incoming: 18, rivalDecision: 'deep_corner' },
      { kind: 'stroke', tick: 95, actor: 'alex', action: 'volley_bh', x: -1, y: 1.4, z: 2.8, reach: 0.3, offGlass: false, speed: 19, stretch: 0.3, incoming: 13, tendency: 'net_attacker' },
      { kind: 'stroke', tick: 115, actor: 'mia', action: 'bandeja', x: 2, y: 2.1, z: -4, reach: 0.4, offGlass: false, speed: 17, stretch: 0.4, incoming: 19, rivalDecision: 'bandeja' },
      { kind: 'stroke', tick: 135, actor: 'alex', action: 'smash', x: 1, y: 2.2, z: 3, reach: 0.3, offGlass: false, speed: 31, stretch: 0.2, incoming: 17, requested: 'pressure', resolved: 'pressure' },
      { kind: 'point', tick: 160, winner: 'near', reason: 'second_bounce', terminal: { kind: 'winner', actor: 'alex', team: 'near', action: 'smash' } },
    ];
    const readout = summarizeLivePoints([{ events }]);
    expect(readout.near).toEqual({
      winners: 1, lobs: 0, smashes: 1, bandejas: 0, glassReturns: 0,
      manualShots: 1, softAngles: 1, netRushes: 1,
    });
    expect(readout.far).toEqual({
      winners: 0, lobs: 1, smashes: 0, bandejas: 1, glassReturns: 1,
      pressureLobs: 1, frontCorners: 0, deepCorners: 1,
    });

    const g1En = gameOneChangeoverSummary(readout, 'Rafa & Bea', tEn)!;
    expect(g1En).toContain('Game 1 read');
    expect(g1En).toContain('Rafa & Bea');
    expect(g1En).toContain('1 lob');
    expect(g1En).toContain('1 bandeja');
    expect(g1En).toContain('1 off glass');

    const g1Ru = gameOneChangeoverSummary(readout, 'Rafa & Bea', tRu)!;
    expect(g1Ru).toContain('Итог 1-го гейма');
    expect(g1Ru).toContain('свечи: 1');

    const debriefEn = setSportingDebriefLines(readout, 'Rafa & Bea', tEn)!;
    expect(debriefEn.own).toContain('Winners: 1');
    expect(debriefEn.own).toContain('Soft Angle: 1');
    expect(debriefEn.own).toContain('Net Rush: 1');
    expect(debriefEn.own).toContain('Manual shots: 1');
    expect(debriefEn.rival).toContain('Lobs: 1');
    expect(debriefEn.rival).toContain('Overheads: 1');
    expect(debriefEn.rival).toContain('Off glass: 1');
  });

  it('returns undefined cleanly for empty or fault-only points', () => {
    const faultOnly: PracticeEvent[] = [
      { kind: 'stroke', tick: 10, actor: 'alex', action: 'forehand', x: 0, y: 1, z: 7, reach: 0, offGlass: false, speed: 15, stretch: 0, incoming: 0 },
      { kind: 'point', tick: 30, winner: 'far', reason: 'service_fault', terminal: { kind: 'service_fault', actor: 'alex', team: 'near', action: 'serve' } },
    ];
    const empty = summarizeLivePoints([{ events: faultOnly }]);
    expect(gameOneChangeoverSummary(empty, 'Mia & Leo', tEn)).toBeUndefined();
    expect(setSportingDebriefLines(empty, 'Mia & Leo', tEn)).toBeUndefined();
  });

  it('produces factual debriefs from real RACKET_D23_RPG_V2 rallies and verified LiveMatchRecord replay', () => {
    const builds = physicalBuildsV1(stageSetup('intermediate').setup);
    const points: { events: readonly PracticeEvent[] }[] = [];
    for (let i = 0; i < 6; i++) {
      const p = new PracticePoint(
        'serve', 301 + i * 11, { near: 'attacking', far: 'defensive' },
        { ...builds, alex: { ...builds.alex!, progression: { endurance: 0, angle: false, tendency: 'net_attacker' } } },
        'near', { server: i % 2 === 0 ? 'alex' : 'mia', attempt: 1, deuce: i % 2 === 0 },
        RACKET_D23_RPG_V2, undefined, { version: 1, far: ['defensive_retriever', 'lob_specialist'] },
      );
      while (!p.result && p.tick < 2400) p.step(null);
      points.push({ events: p.events });
    }
    const readout = summarizeLivePoints(points);
    expect(gameOneChangeoverSummary(readout, 'Nora & Sam', tEn)).toBeTruthy();

    // Verified replay through reviewClubLiveSet includes readout for both ordinary and title sets.
    const setup = { ...stageSetup('early').setup, frontierIndex: 0, champion: false, rivalName: 'Nora & Sam' };
    const record = playLiveSet(setup, CONVERGENCE_SCALE, 'idle');
    const reviewed = reviewClubLiveSet(record, tEn);
    expect(reviewed?.readout).toBeDefined();
    expect(setSportingDebriefLines(reviewed!.readout, 'Nora & Sam', tEn)).toBeDefined();
  });
});


it('counts only scored lost points, never attributes a legal rival winner to an own-wall error',()=>{
  const terminal=(reason:Extract<PracticeEvent,{kind:'point'}>['reason'],winner:'near'|'far',team:'near'|'far',kind:'winner'|'unforced_error'|'forced_error'|'service_fault'):PracticeEvent=>({
    kind:'point',tick:200,reason,winner,terminal:{actor:team==='near'?'mateo':'mia',team,kind,action:kind==='service_fault'?'serve':'forehand'}
  });
  const points=[
    terminal('direct_wall','far','near','unforced_error'),
    terminal('direct_wall','far','near','forced_error'),
    terminal('net','far','near','unforced_error'),
    terminal('second_bounce','far','far','winner'),
    terminal('direct_wall','near','far','unforced_error'),
    terminal('service_fault','far','near','service_fault')
  ].map((p)=>({events:[p]}));
  const summary=summarizeLostPoints(points);
  expect(summary).toEqual({total:5,directWall:2,net:1,otherOwn:0,service:1,rivalWinner:1,other:0});
  expect(pointLossLesson(summary,tEn)).toMatchObject({kind:'directWall',fact:'2 of 5 lost points: your pair hit the wall or fence before the bounce.'});
  expect(pointLossLesson(summary,tRu)?.fact).toContain('2 из 5');
  expect(pointLossLesson(summarizeLostPoints([{events:[]}]),tEn)).toBeUndefined();
});

it('does not suggest a manual serve in the premium automatic serve profile',()=>{
  const lost={total:3,directWall:0,net:0,service:2,otherOwn:0,rivalWinner:1,other:0};
  expect(pointLossLesson(lost,tEn,true)?.lesson).toContain('The serve is automatic.');
  expect(pointLossLesson(lost,tRu,true)?.lesson).toContain('Подача автоматическая.');
  expect(pointLossLesson(lost,tEn)?.lesson).toContain('When serving manually');
});
