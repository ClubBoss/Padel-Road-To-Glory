import { describe, expect, it } from 'vitest';
import { alphaAcademyEnabled } from './practiceScenarioGate';
import { scenarioGoal, nextScenarioLevel, scenarioTestEnabled, inScenarioTarget, readAutoGlassDemo, readScenarioAttempt } from './practiceScenarioTest';
import { DEFAULT_SEED, RACKET_COORDINATION_V1, PracticePoint, type PracticeEvent } from './simulation';
import { shotDrillSetup } from './shotDrillSetup';
import { heldAimV2 } from './joystick';
import { forgivingAim } from '../careerWorld/aimGuide';

type Stroke = Extract<PracticeEvent, { kind: 'stroke' }>;
type Attempt = Parameters<typeof readScenarioAttempt>[2];
const hit = (props: Partial<Stroke> = {}): Stroke => ({
  kind: 'stroke', tick: 12, actor: 'alex', x: -1, y: 1, z: 2, action: 'volley_fh',
  offGlass: false, incoming: 10, speed: 12, stretch: .2, reach: 1, requested: 'pressure', resolved: 'pressure',
  target: { x: -3, z: -7 }, ...props,
});
const bounce = (team: 'near' | 'far', z: number, x = -3): PracticeEvent =>
  ({ kind: 'surface', tick: 13, surface: 'floor', team, x, y: 0, z });
const glass: PracticeEvent = { kind: 'surface', tick: 9, surface: 'glass', wall: 'rear_near', team: 'near', x: -3, y: 1, z: 10 };
const result = { winner: 'far', reason: 'second_bounce' } as const;
const attempt = (scenario: PracticePoint['scenario'], events: readonly PracticeEvent[]): Attempt => ({
  scenario, seed: DEFAULT_SEED, racketVersion: RACKET_COORDINATION_V1, receiver: 'near', serve: undefined,
  result, events: [...events, { kind: 'point', tick: 30, ...result }],
});

describe('Unified Alpha Academy admission', () => {
  it('requires the exact real loopback release address, eligible practice and actual Alpha ledger', () => {
    const host = (name: string, path = '/?unifiedAlphaTest=1&lang=en') => ['http:', '', name + path].join('/');
    const url = host('127.0.0.1:5173');
    expect(alphaAcademyEnabled(url, false, true, true)).toBe(true);
    expect(alphaAcademyEnabled(host('[::1]'), false,true,true)).toBe(true);
    expect(alphaAcademyEnabled(url, true, true, true)).toBe(false);
    expect(alphaAcademyEnabled(url, false, false, true)).toBe(false);
    expect(alphaAcademyEnabled(url, false, true, false)).toBe(false);
    for (const unsafe of [host('example.com'), host('localhost.example.com'),host('localhost','/other?unifiedAlphaTest=1'),host('localhost','/?unifiedAlphaTest=1&unifiedAlphaTest=1'),host('localhost','/?unifiedAlphaTest=1&practiceScenariosTest=1'),host('localhost','/?unifiedAlphaTest=1&ratingTest=1'),host('localhost','/?unifiedAlphaTest=invalid'),host('localhost','/?lang=en')]) expect(alphaAcademyEnabled(unsafe,false,true,true)).toBe(false);
  });
});

describe('fair-v4 Academy admission',()=>{
  it('admits exactly the enrolled fair comparable release while refusing earlier comparable and malformed routes',()=>{
    const href=(query:string,host='127.0.0.1:4173',path='/')=>['http:','',host+path+'?'+query].join('/');
    const query='unifiedAlphaTest=1&worldComparableRatingTest=4';
    expect(alphaAcademyEnabled(href(query),false,true,true)).toBe(true);
    expect(alphaAcademyEnabled(href(query+'&lang=en'),false,true,true)).toBe(true);
    expect(alphaAcademyEnabled(href(query),false,true,false)).toBe(false);
    expect(alphaAcademyEnabled(href(query),false,false,true)).toBe(false);
    expect(alphaAcademyEnabled(href(query),true,true,true)).toBe(false);
    for(const bad of [
      ...['1','2','3','5'].map(v=>href('unifiedAlphaTest=1&worldComparableRatingTest='+v)),
      href(query+'&worldComparableRatingTest=4'),href(query+'&worldRatingTest=1'),
      href(query+'&worldLongRatingTest=1'),href(query+'&practiceScenariosTest=1'),
      href(query+'&other=1'),href(query+'&lang=en&lang=en'),href(query+'&lang=invalid'),
      href(query,'example.com'),href(query,'localhost','/other'),href('worldComparableRatingTest=4'),
    ])expect(alphaAcademyEnabled(bad,false,true,true)).toBe(false);
  });
});

// Synthetic event fixtures only, not actual reachability proof.
describe('DEV scenario test isolation', () => {
  it('requires development, actual eligible disposable drill, loopback and a single explicit flag', () => {
    // Assemble synthetic host fixtures without embedding external URL literals.
    const href = (host: string, query = '?practiceScenariosTest=1', protocol = 'http:') =>
      [protocol, '', host, query].join('/');
    const url = href('127.0.0.1:5173');
    expect(scenarioTestEnabled(url, true, true)).toBe(true);
    expect(scenarioTestEnabled(url, false, true)).toBe(false);
    expect(scenarioTestEnabled(url, true, false)).toBe(false);
    for (const unsafe of [href('example.com', undefined, 'https:'), href('localhost.example.com', undefined, 'https:'),
      href('localhost', '?practiceScenariosTest=1&practiceScenariosTest=1'),
      href('localhost', '?practiceScenariosTest=0'), href('localhost', '')]) {
      expect(scenarioTestEnabled(unsafe, true, true)).toBe(false);
    }
  });
  it('fails closed when server/test location has no usable href', () => {
    for (const href of [undefined, null, {}, '', 'undefined', '/relative']) {
      expect(scenarioTestEnabled(href, true, true)).toBe(false);
    }
  });
  it('uses nested court targets, with no nonfinite or out-of-court credit', () => {
    expect(inScenarioTarget(2, { x: 3, z: -7 }, 'volley')).toBe(true);
    expect(inScenarioTarget(3, { x: 3, z: -7 }, 'volley')).toBe(false);
    expect(inScenarioTarget(3, { x: -3, z: -7 }, 'volley')).toBe(true);
    expect(inScenarioTarget(2, { x: -3, z: -3 }, 'volley')).toBe(false);
    expect(inScenarioTarget(3, { x: -7, z: -7 }, 'volley')).toBe(false);
    expect(inScenarioTarget(3, { x: -3, z: -11 }, 'volley')).toBe(false);
    expect(inScenarioTarget(3, { x: NaN, z: -7 }, 'volley')).toBe(false);
    expect([1, 2, 3].map(n => nextScenarioLevel(n as 1 | 2 | 3))).toEqual([2, 3, 1]);
    expect(scenarioGoal(3,'volley')).toContain('back-left');
    expect(scenarioGoal(3,'glass')).toBe('Rival contact: back-left zone');
    expect(inScenarioTarget(3,{x:-2.1,z:-5.2},'glass')).toBe(true);
    expect(inScenarioTarget(3,{x:-2.1,z:-5.2},'lob')).toBe(false);
  });
  it('rejects wrong feed, seed, server, receiver, execution or unfinished attempt', () => {
    const valid = attempt('prep_volley', [hit(), bounce('far', -7)]);
    for (const bad of [{ ...valid, scenario: 'glass' as const }, { ...valid, seed: 99 }, { ...valid, receiver: 'far' as const },
      { ...valid, racketVersion: undefined }, { ...valid, result: undefined }, { ...valid, events: [hit()] },
      { ...valid, serve: { server: 'mia' as const, attempt: 1 as const, deuce: true } }]) {
      expect(readScenarioAttempt('volley', 1, bad).status).toBe('unavailable');
    }
  });
  it('uses the real four current academy predicates; later point loss is not failure', () => {
    expect(readScenarioAttempt('glass', 1, attempt('glass', [bounce('near', 6), glass,
      hit({ action: 'glass_recover_fh', offGlass: true, requested: 'finesse', resolved: 'finesse' }), bounce('far', -7)])).status).toBe('pass');
    expect(readScenarioAttempt('lob', 1, attempt('reach', [bounce('near', 6),
      hit({ action: 'lob', requested: 'finesse', resolved: 'finesse' }), bounce('far', -7)])).status).toBe('pass');
    expect(readScenarioAttempt('volley', 1, attempt('prep_volley', [hit(), bounce('far', -7)])).status).toBe('pass');
    expect(readScenarioAttempt('smash', 1, attempt('prep_attack', [hit({ action: 'smash', y: 2.6 }), bounce('far', -7)])).status).toBe('pass');
  });
  it('requires the actual bounce, not aim marker, for higher levels', () => {
    expect(readScenarioAttempt('volley', 3, attempt('prep_volley', [hit(), bounce('far', -7)])).status).toBe('pass');
    expect(readScenarioAttempt('volley', 3, attempt('prep_volley', [hit(), bounce('far', -7, 3)])).message).toBe('First bounce outside the target.');
    const reply = attempt('prep_volley', [hit(), hit({ actor: 'mia', z: -7 })]);
    expect(readScenarioAttempt('volley', 1, reply).status).toBe('pass');
    expect(readScenarioAttempt('volley', 2, reply).message).toContain('before the bounce');
  });
  it('does not reward a mismatched command, wrong shot or illegal first contact', () => {
    expect(readScenarioAttempt('volley', 1, attempt('prep_volley', [hit({ resolved: 'placed' }), bounce('far', -7)])).message).toContain('Aim not applied');
    expect(readScenarioAttempt('volley', 1, attempt('prep_volley', [hit({ action: 'forehand' }), bounce('far', -7)])).message).toContain('Different shot');
    expect(readScenarioAttempt('volley', 1, attempt('prep_volley', [bounce('near', 3), hit(), bounce('far', -7)])).status).toBe('retry');
    expect(readScenarioAttempt('volley', 1, attempt('prep_volley', [])).status).toBe('retry');
  });
});

describe('watch Auto is evidence only', () => {
  const autoReturn = attempt('glass', [bounce('near',6), glass,
    hit({action:'glass_recover_fh',offGlass:true,requested:undefined,resolved:'auto'}), bounce('far',-7)]);
  it('reports actual legal Auto example, but never a manually commanded mastery',()=>{
    expect(readAutoGlassDemo(autoReturn).message).toContain('Auto showed');
    expect(readScenarioAttempt('glass',1,autoReturn).status).toBe('retry');
  });
  it('does not call a manual takeover or missed feed a successful Auto example',()=>{
    const requested = attempt('glass',[bounce('near',6),glass,hit({action:'glass_recover_fh',offGlass:true}),bounce('far',-7)]);
    expect(readAutoGlassDemo(requested).status).toBe('retry');
    expect(readAutoGlassDemo(attempt('glass',[])).status).toBe('retry');
    expect(readAutoGlassDemo({...autoReturn,seed:99}).status).toBe('unavailable');
  });
});


describe('actual fixed-feed stage reachability with real manual intent', () => {
  const routes = [
    ['glass','glass',1,-20,1,'reply'],
    ['lob','reach',1,-40,1,'reply'],
    ['volley','prep_volley',-1,-60,.8,'bounce'],
    ['smash','prep_attack',-1,-45,1,'bounce'],
  ] as const;
  for (const [drill,feed,sign,cornerAngle,cornerPower,kind] of routes) {
    it(drill+' has a real Tutorial, Challenge and Master with shaped thumb input and excludes idle Auto',()=>{
      const {setup,builds}=shotDrillSetup();
      const play=(angle:number,power:number,manual=true)=>{
        const radians=angle*Math.PI/180;
        const held=heldAimV2({x:Math.sin(radians)*power,z:Math.cos(radians)*power*sign},null)!;
        const shaped=forgivingAim({x:held.x,z:held.y},1).aim;
        const aim={x:shaped.x,y:shaped.z};
        const p=new PracticePoint(feed,undefined,setup.styles,builds,'near',undefined,RACKET_COORDINATION_V1);
        while(!p.result&&p.tick<1800)p.step(null,manual?aim:null,manual?{held:true}:undefined);
        expect(p.result).toBeDefined();return p;
      };
      const center=play(0,1),corner=play(cornerAngle,cornerPower),auto=play(0,1,false);
      expect(readScenarioAttempt(drill,1,center).status).toBe('pass');
      expect(readScenarioAttempt(drill,2,center).status).toBe('pass');
      expect(readScenarioAttempt(drill,3,center).status).toBe('retry');
      const master=readScenarioAttempt(drill,3,corner);
      expect(master.status).toBe('pass');
      expect(master.message).toBe(kind==='reply'?'Rival contact inside the target.':'First bounce inside the target.');
      expect(([1,2,3] as const).map(level=>readScenarioAttempt(drill,level,auto).status)).toEqual(['retry','retry','retry']);
    });
  }
});
