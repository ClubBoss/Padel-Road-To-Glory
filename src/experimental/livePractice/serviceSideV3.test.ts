import { describe, expect, it } from 'vitest';
import { PracticePoint, RACKET_SERVICE_RULES_LAB_V3, RACKET_SERVICE_RULES_CAREER_V3, RACKET_SERVICE_FENCE_LAB_V2, RACKET_SERVICE_FENCE_CAREER_V2, RACKET_MANUAL_SERVICE_LAB_V1, type ActorId } from './simulation';
import { fullStamina } from './unifiedStamina';
import { isMirroredServiceRules, serviceSideSign, receivesOpeningServe } from './serviceSideV3';
import { serviceBoxCorners } from '../integratedMatch/venueAtmosphere';

const sources=['alex','mateo','mia','leo'] as const;
const make=(server:ActorId,deuce:boolean,mirrored:boolean,side:'left'|'right'='left',attempt:1|2=1)=>
  new PracticePoint('serve',16,undefined,{alex:{power:5,agility:5,control:5,courtSideV1:side}},'near',
    {server,attempt,deuce},mirrored?RACKET_SERVICE_RULES_LAB_V3:RACKET_SERVICE_FENCE_LAB_V2,undefined,undefined,fullStamina());
describe('FIP6 mirrored service law in the V3 TEST only',()=>{
  it('admits exact new identities, never older execution names or marker values',()=>{
    for(const v of [RACKET_SERVICE_RULES_CAREER_V3,RACKET_SERVICE_RULES_LAB_V3])expect(isMirroredServiceRules(v)).toBe(true);
    for(const v of [undefined,1,2,3,RACKET_SERVICE_FENCE_CAREER_V2,RACKET_SERVICE_FENCE_LAB_V2,RACKET_MANUAL_SERVICE_LAB_V1])expect(isMirroredServiceRules(v)).toBe(false);
  });
  it('mirrors legal starts, opposite receiving slot and exact highlighted box across both attempts',()=>{
    for(const server of sources)for(const deuce of [true,false])for(const attempt of [1,2] as const){
      for(const mirror of [false,true]){
        const p=make(server,deuce,mirror,'left',attempt);
        const s=p.athletes.find(a=>a.id===server)!;
        const r=p.athletes.find(a=>a.team!==s.team&&Math.abs(a.z)===8)!;
        const sign=(deuce?1:-1)*(mirror&&s.team==='far'?-1:1);
        expect(serviceSideSign(server,deuce,mirror)).toBe(sign);
        expect(Math.sign(s.x)).toBe(sign);
        expect(Math.sign(r.x)).toBe(-sign);
        const box=serviceBoxCorners({server,deuce,...(mirror?{serverRelative:true as const}:{})});
        expect(box.every(q=>Math.sign(q.x)===-sign)).toBe(true);
        expect(box.every(q=>Math.sign(q.z)===Math.sign(r.z))).toBe(true);
      }
    }
  });
  it('matches the selected near receiving side in the actual V3 starting formation',()=>{
    for(const side of ['left','right'] as const)for(const deuce of [true,false])for(const mirror of [true,false]){
      const p=make('mia',deuce,mirror,side);
      const r=p.athletes.find(a=>a.team==='near'&&a.z===8)!;
      expect(r.id).toBe((deuce===receivesOpeningServe(side,mirror))?'alex':'mateo');
    }
  });
  it('rotates the same neutral first/second service flight by a half-turn, including its actual first surface',()=>{
    for(const deuce of [true,false])for(const attempt of [1,2] as const){
      const a=make('alex',deuce,true,'left',attempt),b=make('mia',deuce,true,'left',attempt);
      while(a.hits===0&&a.tick<240){a.step(null);b.step(null);}
      expect(a.hits).toBe(1);expect(b.hits).toBe(1);
      const av=a.ball,bv=b.ball;
      expect(bv.x).toBeCloseTo(-av.x,9);expect(bv.z).toBeCloseTo(-av.z,9);
      expect(bv.vx).toBeCloseTo(-av.vx,9);expect(bv.vz).toBeCloseTo(-av.vz,9);
      expect(bv.vy).toBeCloseTo(av.vy,9);
      while(!a.events.some(e=>e.kind==='surface')&&!a.result&&a.tick<600){a.step(null);b.step(null);}
      const sa=a.events.find(e=>e.kind==='surface')!,sb=b.events.find(e=>e.kind==='surface')!;
      expect(sb.surface).toBe(sa.surface);expect(sb.tick).toBe(sa.tick);
      expect(sb.x).toBeCloseTo(-sa.x,9);expect(sb.z).toBeCloseTo(-sa.z,9);
      expect(sb.team).not.toBe(sa.team);
    }
  });
  it('keeps every near serving attempt exactly unchanged apart from explicit replay version',()=>{
    for(const server of ['alex','mateo'] as const)for(const deuce of [true,false])for(const attempt of [1,2] as const){
      const a=make(server,deuce,false,'left',attempt),b=make(server,deuce,true,'left',attempt);
      while(a.hits===0&&a.tick<240){a.step(null);b.step(null);}
      expect(a.events).toEqual(b.events);expect(a.ball).toEqual(b.ball);expect(a.athletes).toEqual(b.athletes);
    }
  });
});
