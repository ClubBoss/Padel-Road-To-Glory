import { expect, it } from 'vitest';
import { aimNameplateClip, courtRivalHabit, replayFinish, seenRivalHabit, umpireCall, observedPartnerCall, currentPartnerCall, partnerCall } from './courtLife';
import { liveSetStatus } from './goldenPoint';
import { LiveSet } from './liveSet';
import type { PracticeEvent } from './simulation';

it('calls the score in service order and distinguishes faults, deciding points, and a completed game', () => {
  const set = new LiveSet('far', 'games2');
  const point = { winner: 'far', reason: 'second_bounce' } as const;
  const score = () => liveSetStatus(set);
  const start = score();
  set.record({ winner: 'near', reason: 'service_fault' });
  expect(umpireCall(liveSetStatus(set, 'fault'), start, 'far')).toMatchObject({ text: 'Fault · second serve', speech: 'Fault' });
  set.record({ winner: 'near', reason: 'service_fault' });
  expect(umpireCall(liveSetStatus(set, 'double'), start, 'far')).toMatchObject({ text: 'Double fault · 0–15', speech: 'Double fault. love, 15' });
  expect(umpireCall(score(), start, 'near').speech).toBe('15, love');
  for (let i = 0; i < 3; i++) set.record(point);
  for (let i = 0; i < 2; i++) set.record({ ...point, winner: 'near' });
  expect(umpireCall(score(), start, 'far').text).toBe('40 all · deciding point');
  const tied = score();
  set.record(point);
  expect(umpireCall(score(), tied, 'far').text).toBe('Game · 1–0');
});

const glass: Extract<PracticeEvent, { kind: 'stroke' }> = {
  kind: 'stroke', tick: 13, actor: 'alex', action: 'glass_recover_fh', x: 0, y: 1.2, z: 7,
  reach: 1, offGlass: true, speed: 18, stretch: .4, incoming: 14,
};

it('credits a winning shot only when its hitter wins with an unanswered ball', () => {
  const end = { kind: 'point', tick: 24, winner: 'near', reason: 'second_bounce' } as const;
  expect(replayFinish([glass, end])).toBe('Winning shot · Glass return');
  const missed = { ...glass, actor: 'leo', action: 'smash', offGlass: false } as const;
  expect(replayFinish([glass, missed, { ...end, reason: 'out' }])).toBe('Last shot · Smash');
  const cast = [{id:'alex', displayName:'Elena Ruiz', team:'near' as const}, {id:'leo', displayName:'Victor Vale', team:'far' as const}];
  const confirmed = {...end, terminal:{kind:'winner' as const, actor:'alex' as const, team:'near' as const, action:glass.action}};
  expect(replayFinish([glass, confirmed],cast)).toBe('Winning shot · Elena · Glass return');
  expect(replayFinish([glass, end],cast)).toBe('Winning shot · Glass return');
  expect(replayFinish([glass, {...confirmed,terminal:{...confirmed.terminal,actor:'mateo'}}],cast)).toBe('Winning shot · Glass return');
  expect(replayFinish([glass, confirmed],[{...cast[0]!,team:'far'}])).toBe('Winning shot · Glass return');
  expect(replayFinish([glass, missed, {...end,reason:'out',terminal:{kind:'unforced_error', actor:'leo', team:'far',action:'smash'}}],cast)).toBe('Last shot · Smash');
});

it('describes recorded rival contacts and leaves the player’s own shot out of the scouting line', () => {
  expect(courtRivalHabit('Rafa & Bea', 'defensive').label).toBe('Deep lobbers');
  expect(courtRivalHabit('Generated pair', 'attacking').label).toBe('Net rushers');
  expect(courtRivalHabit('Rafa & Bea', 'attacking', true)).toEqual({ type: 'attacking', label: 'Net rushers' });
  expect(seenRivalHabit(glass, 'balanced')).toBeUndefined();
  expect(seenRivalHabit({ ...glass, actor: 'mia', z: -2, offGlass: false, action: 'volley_fh' }, 'attacking')).toBe('At the net · Volley');
  expect(seenRivalHabit({ ...glass, actor: 'mia', z: -6, offGlass: false, action: 'lob' }, 'defensive')).toBe('Lob from the rivals');
});

it('cuts the aim dial only where it can cover the translated hero tag', () => {
  const plate = { left: 210, right: 288, top: 450, bottom: 465 };
  expect(aimNameplateClip(plate, { zoom: 1, x: 0, y: 0 }, 270, 455)).toContain('polygon(evenodd');
  expect(aimNameplateClip(plate, { zoom: 1, x: 0, y: 0 }, 150, 455)).toBe('');
});


it('describes only the current middle-ball assignment and leaves the original glass call untouched', () => {
  const incoming = { x:0.2,z:3,vz:8 };
  const base = { chaser:'mateo' as const,ball:incoming,nearGlass:false,ownAim:false };
  expect(observedPartnerCall(base)).toBe('Mine!');
  expect(observedPartnerCall({...base,chaser:'alex'})).toBe('Yours!');
  expect(observedPartnerCall({...base,chaser:'alex',ownAim:true})).toBeUndefined();
  expect(observedPartnerCall({...base,chaser:undefined})).toBeUndefined();
  expect(observedPartnerCall({...base,nearGlass:true})).toBe('Glass!');
  expect(observedPartnerCall({...base,chaser:'alex',nearGlass:true})).toBeUndefined();
  for (const ball of [{...incoming,x:.65},{...incoming,z:0},{...incoming,z:4.5},{...incoming,vz:0},{...incoming,vz:-8}])
    expect(observedPartnerCall({...base,ball,chaser:'alex'})).toBeUndefined();
  expect(partnerCall('Yours!')).toEqual({speaker:'partner',text:'Yours!',speech:''});
  expect(partnerCall('Mine!').speech).toBe('Mine!');
  expect(partnerCall('Glass!').speech).toBe('Glass!');
});

it('removes a directional call as soon as the legal chaser changes, or the point leaves the active display',()=>{
  const base={chaser:'alex' as const,live:true,ownAim:false};
  expect(currentPartnerCall('Yours!',base)).toBe(true);
  for(const override of [{chaser:'mateo' as const},{chaser:undefined},{live:false},{ownAim:true}])
    expect(currentPartnerCall('Yours!',{...base,...override})).toBe(false);
  expect(currentPartnerCall('Mine!',{...base,chaser:'mateo'})).toBe(true);
  expect(currentPartnerCall('Mine!',base)).toBe(false);
  expect(currentPartnerCall('Glass!',{...base,chaser:'mateo',live:false})).toBe(false);
});

it('finds both factual reciprocal calls in an original recorded ordinary set without changing the record', async()=>{
  const { LiveMatchRecorder } = await import('../liveSettlement/record');
  const fixture = (await import('../liveSettlement/smooth-kit-cross-engine.fixture.json')).default.node.record as unknown as import('../liveSettlement/record').LiveMatchRecord;
  const recorder = new LiveMatchRecorder(fixture.setup,fixture.scale,fixture.limits);
  const witnesses = new Set<string>();
  for (const attempt of fixture.attempts) {
    const p = recorder.newPoint();
    expect(attempt.inputs).toEqual([]); // exact existing Auto carrier
    let nearGlass = false, events = 0;
    for (let i=0;i<attempt.ticks;i++) {
      p.step(null);
      nearGlass = p.events.slice(events).some(e=>e.kind==='surface'&&e.surface==='glass'&&e.z>0);
      events=p.events.length;
      const chaser=p.nearPairChaser();
      if(p.hits>=3) {
        const read=observedPartnerCall({chaser,ball:p.ball,nearGlass,ownAim:p.racketCommitment});
        if (read) {
          witnesses.add(read);
          expect(currentPartnerCall(read,{chaser,live:!p.result,ownAim:p.racketCommitment})).toBe(true);
        }
      }
    }
    expect(p.result).toBeDefined();
    recorder.complete(p);
  }
  expect(witnesses).toContain('Mine!');
  expect(witnesses).toContain('Yours!');
  expect(recorder.build()).toEqual(fixture);
});
