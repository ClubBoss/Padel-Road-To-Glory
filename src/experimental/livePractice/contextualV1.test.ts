import { describe, expect, it } from 'vitest';
import { contextualBuild, contextualContact, CONTEXTUAL_SCALE, CONTEXTUAL_KERNEL } from './contextualV1';
import { createArchiveCareer } from '../v10g/sportFirst';
import { chooseDeltaPerk, lockDeltaTactic, prepareDeltaMatch } from '../w19/deltaEngine';
import { toggleMinor } from '../v10i/rpg';
import { setupBuilds, sportingSetupFromCareer } from './sportingSetup';
import { PracticePoint } from './simulation';
import { playLiveSet } from '../liveSettlement/driver';
import { verifyLiveRecord, LiveMatchRecorder } from '../liveSettlement/record';
import { restoreCheckpoint } from '../liveSettlement/isolation';
import { settleWithLiveOutcome } from '../liveSettlement/deltaAdapter';
import type { TalentAxis } from '../../core/match/rpgEffects';
const fresh = createArchiveCareer(1796800400000, 'sport-stable');
const regional: typeof fresh = { ...fresh, cleared: 1, titles: 1, localWins: 2, xp: 100,
  athlete: { ...fresh.athlete, axes: { power: 8, agility: 8, control: 8 }, preferredSide: 'right' as const } };
const locked = (s: typeof regional) => lockDeltaTactic(prepareDeltaMatch(s, true, 'balanced'), 'balanced');
const setup = (s: typeof regional) => sportingSetupFromCareer(locked(s))!;
const talent = (a: TalentAxis) => toggleMinor(chooseDeltaPerk(regional, a), a);
describe('contextual sporting contract v1 (experiment only)', () => {
  it('reuses real permanent requirements, capacity, action mapping, possession and cooldown', () => {
    for (const [axis, action] of [['power','volley'],['agility','glass_return'],['control','lob']] as const) {
      const c = contextualBuild(setup(talent(axis)), 4, 0);
      const effect = contextualContact(c, action, 'far', false);
      expect(effect.minor?.axis).toBe(axis);
      expect(effect.minor?.advantage).toBe(.57);
      expect(effect.signature).toBeDefined();
      expect(contextualContact(c, action, 'far', true).signature).toBeUndefined();
      expect(contextualContact(contextualBuild(setup(talent(axis)), 3, 0), action, 'far', false).signature).toBeUndefined();
      expect(contextualContact(c, 'bandeja', 'far', false).minor).toBeUndefined();
      expect(contextualContact(c, 'bandeja', 'far', false).signature).toBeUndefined();
    }
    const control = contextualBuild(setup(talent('control')), 0, -100);
    expect(contextualContact(control, 'lob', 'near', false).minor).toBeUndefined();
    const low = setup({ ...regional, athlete: { ...regional.athlete, axes: { power: 4, agility: 4, control: 4 } } });
    const fake = contextualBuild({ ...low, talents: { ...low.talents, active:['control'], signature:'control' },
      athletes: [{ ...low.athletes[0], effective:{power:20,agility:20,control:20} }, ...low.athletes.slice(1)] as unknown as typeof low.athletes }, 0, -100);
    expect(contextualContact(fake, 'lob', 'far', false).minor).toBeUndefined();
    expect(fake.rpg.signature).toBeUndefined();
  });
  it('uses assigned receiving side and canonical natural/adjusted fit without moving the legacy receiver', () => {
    const right = setup(regional);
    const left = setup({ ...regional, athlete:{...regional.athlete,preferredSide:'left'} });
    const point = (s: typeof right, challenger: boolean) => new PracticePoint('serve', 10, s.styles,
      setupBuilds(s, challenger ? CONTEXTUAL_SCALE : 'pair-relative'), 'near', { server:'mia', attempt:1, deuce:true });
    expect(point(right,true).athletes[0]!.lane).toBe(1);
    expect(point(left,true).athletes[0]!.lane).toBe(-1);
    expect(point(right,false).athletes[0]!.lane).toBe(-1);
    expect(contextualContact(contextualBuild(right,0,-100),null,undefined,false).sideAdvantage).toBe(.15);
    expect(contextualContact(contextualBuild(left,0,-100),null,undefined,false).sideAdvantage).toBe(-.35);
  });
  it('changes actual ball execution at the first matching contact on identical seeds, not earlier', () => {
    const counts: Record<string,number> = {};
    for (const axis of ['power','agility','control'] as const) {
      const active = setup(talent(axis)), inactive = setup(regional);
      let found = false;
      for (let seed=100; seed<160 && !found; seed++) {
        const a = new PracticePoint('serve',seed,active.styles,setupBuilds(active,CONTEXTUAL_SCALE),'near',{server:'mia',attempt:1,deuce:true});
        const b = new PracticePoint('serve',seed,inactive.styles,setupBuilds(inactive,CONTEXTUAL_SCALE),'near',{server:'mia',attempt:1,deuce:true});
        for (let tick=0; tick<7200 && !a.result && !b.result; tick++) {
          a.step(null); b.step(null);
          const event = a.events.at(-1);
          if (event?.kind==='stroke' && event.tick===a.tick && (event.contextual?.minor || event.contextual?.signature)) {
            expect(event.actor==='alex'||event.actor==='mateo').toBe(true);
            expect(b.events.at(-1)).toMatchObject({kind:'stroke', tick:event.tick,actor:event.actor,action:event.action});
            expect(a.ball).not.toEqual(b.ball);
            counts[axis]=seed; found=true; break;
          }
          expect(a.ball).toEqual(b.ball);
        }
      }
      expect(found).toBe(true);
    }
    console.info('Matched contact seeds', counts);
  });
  it('verifies and restores the new contract without accepting it for rewarded settlement', () => {
    const prepared = locked(talent('control'));
    const s = sportingSetupFromCareer(prepared)!;
    const r = playLiveSet(s,CONTEXTUAL_SCALE,'idle');
    expect(r.kernelVersion).toBe(CONTEXTUAL_KERNEL);
    const verified = verifyLiveRecord(r);
    expect(verified.ok).toBe(true);
    if (!verified.ok) throw Error('verification failed');
    expect(verified.points.flatMap(p=>p.events).some(e=>e.kind==='stroke'&&e.contextual?.signature)).toBe(true);
    const recorder = restoreCheckpoint({slot:r.slot,setupDigest:r.setupDigest,attempts:r.attempts.slice(0,-1)},s,CONTEXTUAL_SCALE)!;
    expect(recorder).toBeInstanceOf(LiveMatchRecorder);
    const point = recorder.newPoint();
    while(!point.result && recorder.withinBudget(point)) point.step(null);
    recorder.complete(point);
    expect(recorder.build()).toEqual(r);
    expect(settleWithLiveOutcome(prepared,r,verified.outcome)).toBeNull();
    const legacy = playLiveSet(s,undefined,'idle');
    expect(verifyLiveRecord(legacy).ok).toBe(true);
    expect(verifyLiveRecord({...r,kernelVersion:legacy.kernelVersion})).toMatchObject({ok:false,reason:'kernel_mismatch'});
  });
});
