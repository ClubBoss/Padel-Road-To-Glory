import { describe, expect, it } from 'vitest';
import type { LoadedSetup } from './careerSetup';
import { glassReturnActor, glassReturnName, mergeGlassReturnActor } from './glassReturnReadout';
import { clearPriorFlightCueAtContact, clubhouseGlassCue, liveReadoutPriority } from './clubhouseLiveCue';
import type { PracticeEvent } from './simulation';

// Extracted from 6cdae4e ordinary natural 1× EN320 settled trajectory evidence,
// seed 3007800990. Actual adjacent glass/recovery observations, not a rerun.
const observed = [
  {
    "glass": {
      "kind": "surface",
      "tick": 437,
      "x": 3.6103325038716125,
      "y": 0.5371253687750016,
      "z": 9.9672,
      "surface": "glass",
      "team": "near",
      "wall": "rear_near"
    },
    "stroke": {
      "kind": "stroke",
      "tick": 460,
      "actor": "mateo",
      "action": "glass_recover_bh",
      "x": 4.514963422984322,
      "y": 1.2829879050840265,
      "z": 5.547848496533163,
      "reach": 0.7621760948382585,
      "offGlass": true,
      "speed": 13.038715039774443,
      "stretch": 0.7850565875983346,
      "incoming": 11.110110285241293,
      "target": {
        "x": -2.4521004765525576,
        "z": -8.72
      },
      "preparation": 0.16666666666666666,
      "recoveryTicks": 20
    }
  },
  {
    "glass": {
      "kind": "surface",
      "tick": 740,
      "x": -4.9672,
      "y": 0.44021293564244723,
      "z": 7.263026999454866,
      "surface": "glass",
      "team": "near",
      "wall": "side_left"
    },
    "stroke": {
      "kind": "stroke",
      "tick": 753,
      "actor": "alex",
      "action": "glass_recover_fh",
      "x": -2.6622612923224187,
      "y": 1.2989313444929278,
      "z": 8.592044047986787,
      "reach": 0.7004196824919899,
      "offGlass": true,
      "speed": 14.421803523880515,
      "stretch": 0.7180080097037442,
      "incoming": 17.56203272984844,
      "target": {
        "x": 2.395609170064689,
        "z": -8.72
      },
      "preparation": 0.20833333333333331,
      "recoveryTicks": 19
    }
  }
] as const satisfies readonly {glass:PracticeEvent;stroke:PracticeEvent}[];

const setup = {
  source:'career',setup:{rivalName:'Mia & Leo',athletes:[{id:'hero',name:'Alex'},{id:'partner',name:'Mateo Vega'}]},
} as unknown as LoadedSetup;
const en=(english:string)=>english;
const ru=(_:string,russian:string)=>russian;

describe('single ordinary glass-return HUD attribution',()=>{
  it('distinguishes the two actual archived contacts without naming a bounce or an unreturned attempt',()=>{
    const [rear,side]=observed;
    expect(clubhouseGlassCue(rear.glass,false)).toBe('rearGlass');
    expect(clubhouseGlassCue(side.glass,false)).toBe('sideGlass');
    for(const {glass,stroke} of observed) {
      expect(glassReturnActor(glass,true,false)).toBeUndefined();
      expect(glassReturnActor(stroke,false,false)).toBeUndefined();
      expect(glassReturnActor(stroke,true,true)).toBeUndefined();
      expect(glassReturnActor({...stroke,incoming:0},true,false)).toBeUndefined();
      expect(glassReturnActor({...stroke,offGlass:false},true,false)).toBeUndefined();
    }
    const partner=glassReturnActor(rear.stroke,true,false)!;
    const hero=glassReturnActor(side.stroke,true,false)!;
    expect(partner).toBe('mateo');
    expect(hero).toBe('alex');
    expect(glassReturnName(setup,partner,en)).toBe('Mateo Vega');
    expect(glassReturnName(setup,hero,en)).toBe('You');
    expect(glassReturnName(setup,hero,ru)).toBe('Вы');
  });

  it('uses only frozen named participants or a neutral label without a lab-name fallback',()=>{
    expect(glassReturnName(setup,'leo',en)).toBe('Leo');
    const noNames={...setup,setup:{...setup.setup,rivalName:'Another pair'}} as LoadedSetup;
    expect(glassReturnName(noNames,'mia',en)).toBe('Opponents');
    expect(glassReturnName(undefined,'mateo',en)).toBe('Partner');
    expect(glassReturnName(undefined,'leo',ru)).toBe('Соперники');
  });

  it('clears on the next contact, cue overwrite/timeout, pause/new point, and keeps Manual readout priority',()=>{
    const [rear,side]=observed;
    const previous=mergeGlassReturnActor(undefined,{cue:'recovery',glassActor:glassReturnActor(rear.stroke,true,false)});
    expect(previous).toBe('mateo');
    expect(mergeGlassReturnActor(previous,{phase:'live'})).toBe('mateo');
    expect(clearPriorFlightCueAtContact('recovery',side.stroke)).toBe(true);
    for(const next of [{cue:undefined},{cue:'recovery'},{cue:'smash'},{cue:'manualLob'},{phase:'paused'},{phase:'ready'},{phase:'ended'},{phase:'error'}]){
      expect(mergeGlassReturnActor(previous,next)).toBeUndefined();
    }
    expect(mergeGlassReturnActor(previous,{cue:'recovery',glassActor:glassReturnActor(side.stroke,true,false)})).toBe('alex');
    expect(liveReadoutPriority('recovery',true,true)).toBe('aim');
    expect(liveReadoutPriority('manualLob',true,true)).toBe('cue');
  });
});
