import { describe, expect, it } from 'vitest';
import { PracticePoint, RACKET_MANUAL_SERVICE_CAREER_V1, replayPoint } from './simulation';
import { fullStamina } from './unifiedStamina';
import { nearPairRoleLabel, nearPairRoleAtCourt } from './nearPairRole';

const build={power:5,agility:5,control:5,progression:{endurance:0,angle:false},
  techniqueLoadoutV1:{profile:'ordinary-techniques-v1',active:[]}} as const;
const make = (seed: number) => new PracticePoint('serve',seed,undefined,{alex:build},'near',
  {server:'mia',deuce:true,attempt:1},RACKET_MANUAL_SERVICE_CAREER_V1,undefined,
  {version:1,far:['all_rounder','all_rounder']},fullStamina());

describe('local doubles role readout',()=>{
  it('uses a current near-side interception plan only on a legally live incoming ball; never changes the replay',()=>{
    const roles = new Set<string>();
    for(let seed=16;seed<28 && roles.size<2;seed++) {
      const p = make(seed);
      expect(p.nearPairChaser()).toBeUndefined();
      expect(p.waitingForOwnGlassReturn()).toBe(false);
      while(!p.result && p.tick<1800) {
        p.step(null);
        const before=JSON.stringify(p.replayData());
        const chaser=p.nearPairChaser();
        expect(p.waitingForOwnGlassReturn()).toBe(false); // no held human aim
        if(chaser) {
          roles.add(chaser);
          expect(p.ball.hitter).toBe('far');
          expect(p.events.some(e=>e.kind==='surface' && e.surface==='floor' && e.team==='near')).toBe(true);
          const role = [...p.events].reverse().find(e=>e.kind==='coverage');
          expect(role).toMatchObject({kind:'coverage',chaser,cover:chaser==='alex'?'mateo':'alex'});
        }
        expect(JSON.stringify(p.replayData())).toBe(before);
        if(p.ball.hitter==='near' || p.result) expect(chaser).toBeUndefined();
      }
      expect(replayPoint(p.replayData()).events).toEqual(p.events);
    }
    expect([...roles].sort()).toEqual(['alex','mateo']);
  });

  it('does not reveal an assignment while paused, settled, on protected/old profiles, or on a replay-only displayed frame',()=>{
    const read=(input:Partial<Parameters<typeof nearPairRoleAtCourt>[0]>)=>nearPairRoleAtCourt({
      enabled:true,phase:'live',currentFrame:true,chaser:'alex',...input});
    expect(read({})).toBe('alex');
    expect(read({chaser:'mateo'})).toBe('mateo');
    for (const phase of ['ready','paused','ended','loading']) expect(read({phase})).toBeUndefined();
    expect(read({enabled:false})).toBeUndefined();
    expect(read({currentFrame:false})).toBeUndefined();
    expect(read({chaser:undefined})).toBeUndefined();
  });

  it('keeps the controlled athlete identifiable while compactly showing either reciprocal role in both locales',()=>{
    expect(nearPairRoleLabel('Alex',true,'chase','en')).toBe('YOU · Chase');
    expect(nearPairRoleLabel('Mateo Vega',false,'cover','en')).toBe('Mateo · Cover');
    expect(nearPairRoleLabel('Alex',true,'cover','ru')).toBe('ВЫ · Страховка');
    expect(nearPairRoleLabel('Mateo Vega',false,'chase','ru')).toBe('Mateo · К мячу');
  });
});
