import { expect, it } from 'vitest';
import type { TechniqueIdV1 } from '../athleteMastery9/techniqueRegistryV1';
import { RACKET_D23_STAMINA_TECHNIQUES } from './simulation';
import { flatDriveContact, playAuthoredContact, type AuthoredContact } from './ordinaryTechniqueContactFixture';

const resetLob: AuthoredContact = {
  seed:16, action:'forehand',
  ball:{ x:-2.61,y:.68,z:7.59,vx:-1.4,vy:1.1,vz:11.4,hitter:'far',bounced:true,offGlass:false },
  places:[{ x:-2,z:8.35 },{ x:2,z:5.5 },{ x:-2.25,z:-2.0 },{ x:1.8,z:-2.3 }],
};
const overheadFinish: AuthoredContact = {
  seed:16, action:'bandeja',
  ball:{ x:-.76,y:2.19,z:3.45,vx:-.8,vy:-1.25,vz:9,hitter:'far',bounced:false,offGlass:false },
  places:[{ x:-.85,z:3.76 },{ x:2.3,z:4.7 },{ x:-2.8,z:-5 },{ x:-.95,z:-5.2 }],
};
const patientBandeja: AuthoredContact = {
  seed:16, action:'smash',
  ball:{ x:-1.67,y:2.15,z:5.08,vx:-.6,vy:-1.4,vz:10,hitter:'far',bounced:false,offGlass:false },
  places:[{ x:-1.8,z:5.53 },{ x:2.4,z:5.1 },{ x:-2.2,z:-5.7 },{ x:1.9,z:-5.3 }],
};
const glassCounter: AuthoredContact = {
  seed:16, action:'glass_recover_fh',
  ball:{ x:-1.75,y:.94,z:8.35,vx:.9,vy:-.25,vz:-9.9,hitter:'far',bounced:true,offGlass:true },
  places:[{ x:-1.82,z:8.2 },{ x:2.25,z:5.9 },{ x:-2.1,z:-1.7 },{ x:1.9,z:-2.1 }],
};
const variants = [
  ['flat_drive', flatDriveContact],
  ['reset_lob', resetLob],
  ['overhead_finish', overheadFinish],
  ['patient_bandeja', patientBandeja],
  ['glass_counter', glassCounter],
] as const;
type Evidence = ReturnType<typeof playAuthoredContact>;
function play(fixture:AuthoredContact, id?:TechniqueIdV1, manual=false) {
  return playAuthoredContact(fixture,RACKET_D23_STAMINA_TECHNIQUES,{
    progression:{endurance:0,angle:false},
    techniqueLoadoutV1:{ profile:'ordinary-techniques-v1',active:id ? [{id,tier:1}] : [] },
  },manual ? { explicit:true,aim:{x:.35,y:-.75} } : undefined);
}
function landed(e:Evidence) {
  expect(e.bounce).toMatchObject({surface:'floor',team:'far'});
  return e.bounce!.tick;
}
for (const [id,fixture] of variants) {
  it(`records real ${id} contact, preserves Manual, and leaves irrelevant contacts ordinary`, () => {
    const off=play(fixture), on=play(fixture,id);
    expect(play(fixture,id,true)).toEqual(play(fixture,undefined,true));
    for (const key of ['tick','x','y','z','reach','stretch','incoming','offGlass'] as const)
      expect(on.own[key]).toEqual(off.own[key]);
    expect(off.own.technique).toBeUndefined();
    expect(on.own.technique).toBe(id);
    const onFirst=landed(on);
    if (id==='flat_drive') {
      expect(on.own.target).not.toEqual(off.own.target);
      expect(on.own.speed).toBeGreaterThan(off.own.speed);
      expect(onFirst).toBeLessThan(landed(off));
      expect(on.reply).toMatchObject({actor:'leo',offGlass:true});
    } else if(id==='overhead_finish') {
      expect(on.own.action).toBe('smash');
      expect(onFirst).toBeLessThan(landed(off));
    } else if(id==='glass_counter') {
      expect(on.own.offGlass).toBe(true);
      expect(on.own.speed).toBeGreaterThan(off.own.speed);
      // The ordinary loft is intercepted before the floor. The driven shot lands
      // legally and takes that opponent overhead away on the same incoming ball.
      expect(off.bounce).toBeUndefined();
      expect(off.reply).toMatchObject({actor:'mia',action:'smash',offGlass:false});
      expect(on.reply).toMatchObject({actor:'mia',offGlass:true});
      expect(on.reply!.tick).toBeGreaterThan(off.reply!.tick);
    } else {
      expect(on.own.action).toBe(id==='reset_lob'?'lob':'bandeja');
      expect(onFirst).toBeGreaterThan(landed(off));
    }
    const irrelevant = id==='flat_drive'?glassCounter:flatDriveContact;
    expect(play(irrelevant,id)).toEqual(play(irrelevant));
  });
}
