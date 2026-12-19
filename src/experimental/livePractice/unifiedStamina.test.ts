import { expect, it } from 'vitest';
import { PracticePoint, replayPoint, RACKET_POWER_V1, RACKET_UNIFIED_STAMINA_V1, RACKET_UNIFIED_STAMINA_V2, reachOf, STEP, type PracticeEvent, type RacketVersion } from './simulation';
import { LiveSet } from './liveSet';
import { advanceBall, type Contact } from './ball';
import { advanceStamina, recoverStamina, fullStamina, staminaFatigue, unifiedStaminaQuery, type StaminaV1 } from './unifiedStamina';
it('uses a single monotonic efficiency lever with no penalties at full strength', () => {
  let low = 1, high = 1;
  for (let i = 0; i < 60; i++) {
    low = advanceStamina(low, 0, 0.016);
    high = advanceStamina(high, 4, 0.016);
  }
  expect(low).toBeLessThan(high);
  expect(staminaFatigue(low)).toBeGreaterThan(staminaFatigue(high));
  expect(recoverStamina(low, 15)).toBeGreaterThan(low);
  expect(staminaFatigue(1)).toBe(0);
});
it('replays the exact versioned in-memory starting reserves', () => {
  const point = new PracticePoint('reach', 42, undefined, {}, 'near', undefined, RACKET_UNIFIED_STAMINA_V1, undefined, undefined, { ...fullStamina(), alex: 0.35 });
  for (let i = 0; i < 450 && !point.result; i++) point.step(null, null);
  const data = point.replayData();
  expect(data).toHaveProperty('unifiedStaminaV1.alex', .35);
  expect(replayPoint(data).replayData()).toEqual(data);
});


it('keeps the experiment out of career, off-loopback and old replay identity', () => {
  expect(unifiedStaminaQuery(new URL('http:'+'//localhost/practice/live?unifiedStamina=4'))).toBe('4');
  for (const url of ['http:'+'//localhost/playtest?unifiedStamina=4','https:'+'//example.com/practice/live?unifiedStamina=4','http:'+'//localhost/practice/live?unifiedStamina=4&entry=career','http:'+'//localhost/practice/live?unifiedStamina=4&unifiedStamina=4']) {
    expect(unifiedStaminaQuery(new URL(url))).toBeUndefined();
  }
  expect(() => new PracticePoint('reach', 1, undefined, {}, 'near', undefined, RACKET_POWER_V1, undefined, undefined, fullStamina())).toThrow();
  expect(() => new PracticePoint('reach', 1, undefined, {}, 'near', undefined, RACKET_UNIFIED_STAMINA_V1)).toThrow();
});

it('plays and replays paired lawful short sets without changing the fresh serve', () => {
  const run = (endurance?: number, calibrated = false) => {
    const score = new LiveSet();
    let reserves = endurance === undefined ? undefined : fullStamina();
    let first: PracticeEvent | undefined;
    const minimum = {alex:1,mateo:1,mia:1,leo:1};
    let minAlex = 1;
    let naturalTaxedContacts = 0;
    let naturalModerate = 0, naturalSevere = 0, minAtContact = 1;
    const witnesses: {event: Extract<PracticeEvent,{kind:"stroke"}>; before: number; bounce?: PracticeEvent}[] = [];
    for (let attempt = 0; !score.winner && attempt < 85; attempt++) {
      const serve = score.next();
      const p = new PracticePoint('serve', 16 + attempt*7, undefined, {alex:{power:5,agility:5,control:5,progression:{endurance:endurance ?? 0,angle:false}}}, 'near', serve,
        reserves ? calibrated ? RACKET_UNIFIED_STAMINA_V2 : RACKET_UNIFIED_STAMINA_V1 : RACKET_POWER_V1, undefined, undefined, reserves);
      for (let tick = 0; tick < 4800 && !p.result; tick++) {
        const before = p.athletes[0]!.staminaV1 ?? 1;
        const cursor = p.events.length;
        p.step(null,null);
        for(const actor of p.athletes) minimum[actor.id]=Math.min(minimum[actor.id],actor.staminaV1??1);
        minAlex = minimum.alex;
        const contact=p.events.slice(cursor).find(e=>e.kind==='stroke'&&e.actor==='alex'&&e.incoming>0);
        if(contact?.kind==='stroke') {
          if (before < .78) naturalTaxedContacts++;
          if (before <= .48) naturalModerate++;
          if (before <= .25) naturalSevere++;
          minAtContact=Math.min(before,minAtContact);
          if (attempt < 2) witnesses.push({event:contact,before});
        }
      }
      if (attempt < 2) for (const w of witnesses) {
        const id=p.events.indexOf(w.event);
        if(id<0) continue;
        for (const event of p.events.slice(id+1)) {
          if (event.kind === 'stroke' || event.kind === 'point') break;
          if (event.kind === 'surface' && event.surface === 'floor' && event.team === 'far') { w.bounce=event; break; }
        }
      }
      first ??= p.events.find(e=>e.kind==='serve');
      expect(p.result).toBeDefined();
      expect(replayPoint(p.replayData()).replayData()).toEqual(p.replayData());
      score.record(p.result!,p.hits);
      if (reserves) reserves = Object.fromEntries(p.athletes.map(a=>[a.id,recoverStamina(a.staminaV1!, score.next().attempt === 2 ? 4 : 10)])) as StaminaV1;
    }
    expect(score.winner).toBeDefined();
    return {first,minAlex,minimum,naturalTaxedContacts,naturalModerate,naturalSevere,minAtContact,witnesses,score:score.games};
  };
  const [control,low,high]=[run(),run(0),run(4)];
  expect(low.first).toEqual(control.first);
  expect(high.first).toEqual(control.first);
  expect(high.minAlex).toBeGreaterThan(low.minAlex);
  expect(low.naturalTaxedContacts).toBeGreaterThan(0);
  expect(low.witnesses[0]?.bounce).toEqual(high.witnesses[0]?.bounce);
  expect(low.witnesses[0]?.bounce).toBeDefined();
  const v2low = run(0,true), v2high = run(4,true);
  expect(v2low.first).toEqual(control.first);
  expect(v2high.first).toEqual(control.first);
  expect(v2high.minAlex).toBeGreaterThan(v2low.minAlex);
  expect(v2low.naturalModerate).toBeGreaterThan(0);
  if(process.env.H62_EVIDENCE) process.stdout.write('H62V2-natural '+JSON.stringify([v2low,v2high].map(({witnesses,...value})=>({...value,attempts:witnesses.length,naturalFirst:witnesses.slice(0,3)})))+'\n');

});

it('makes fresh reach identical and meaningfully reduces reach under moderate and severe reserve', () => {
  const make = (alex: number) => new PracticePoint('reach', 42, undefined, {}, 'near', undefined, RACKET_UNIFIED_STAMINA_V2, undefined, undefined, {...fullStamina(),alex});
  const fresh = reachOf(make(1).athletes[0]!);
  expect(fresh).toBe(reachOf(new PracticePoint('reach').athletes[0]!));
  expect(reachOf(make(.48).athletes[0]!)).toBeLessThan(fresh*.94);
  expect(reachOf(make(.18).athletes[0]!)).toBeLessThan(fresh*.86);
});

it('changes real capped overhead trajectory at a matched, pre-committed live fixture', () => {
  const witness = (startReserve: number, version = RACKET_UNIFIED_STAMINA_V2 as RacketVersion, manual = false) => {
    const serve = new LiveSet().next();
    const p = new PracticePoint('serve',16,undefined,{alex:{power:5,agility:5,control:5}},'near',serve,version,undefined,undefined,
      version === RACKET_POWER_V1 ? undefined : fullStamina());
    // Follow the unforced, naturally occurring tick-449 Alex smash from the original pilot.
    for (let tick=0;tick<448;tick++) p.step(null,null);
    const alex=p.athletes[0]!;
    if (version !== RACKET_POWER_V1) alex.staminaV1=startReserve;
    if (manual) Object.assign(p,{ aimIntent:{x:-.55,y:-.55}, aimUntil:449 });
    p.step(null,null);
    const stroke = p.events.slice().reverse().find(e=>e.kind==='stroke'&&e.actor==='alex');
    if (stroke?.kind!=='stroke' || stroke.tick!==449) return null;
    const ball={...p.ball};
    let bounce:Contact|undefined;
    for(let i=1;i<180;i++) {
      const result=advanceBall(ball,STEP,c=>{if(!bounce&&c.surface==='floor'&&c.team==='far')bounce=c;});
      if(bounce&&stroke.target) return {stroke,bounce,i,error:Math.hypot(bounce.x-stroke.target.x,bounce.z-stroke.target.z)};
      if(result) break;
    }
    return null;
  };
  const same=witness(1,RACKET_POWER_V1), fresh=witness(1), moderate=witness(.48), severe=witness(.18);
  if(process.env.H62_EVIDENCE) process.stdout.write('H62V2-contact '+JSON.stringify({same,fresh,moderate,severe})+'\n');
  expect(fresh).toEqual(same);
  expect(moderate?.stroke.speed).toBeLessThan(fresh!.stroke.speed - 3);
  expect(severe?.stroke.speed).toBeLessThan(moderate!.stroke.speed - 3);
  const baselineAim=witness(1,RACKET_UNIFIED_STAMINA_V2,true), taxedAim=witness(.48,RACKET_UNIFIED_STAMINA_V2,true), severeAim=witness(.18,RACKET_UNIFIED_STAMINA_V2,true);
  if(process.env.H62_EVIDENCE) process.stdout.write('H62V2-manual-held-aim-reconstruction '+JSON.stringify({baselineAim,taxedAim,severeAim})+'\n');
  expect(baselineAim?.stroke.requested).toBe('pressure');
  expect(taxedAim?.stroke.target).toEqual(baselineAim?.stroke.target);
  expect(severeAim?.stroke.target).toEqual(baselineAim?.stroke.target);
  expect(taxedAim!.error).toBeGreaterThan(baselineAim!.error);
  expect(severeAim!.error).toBeGreaterThan(taxedAim!.error);
  // Observed minimum reserves from the two guaranteed-complete natural V2 sets, same P/A/C.
  // Reconstruct them at the same incoming contact to isolate execution from positioning/score.
  const naturalLow = witness(.29155003204805335), naturalHigh = witness(.4082093865378509);
  if(process.env.H62_EVIDENCE) process.stdout.write('H62V2-observed-reserve-match '+JSON.stringify({naturalLow,naturalHigh})+'\n');
  expect(naturalHigh!.stroke.speed).toBeGreaterThan(naturalLow!.stroke.speed + 1);
  expect(naturalHigh!.i).toBeLessThan(naturalLow!.i);
});

it('reduces actual court distance at matched manual direction, without lockout', () => {
  const run = (initial: number) => {
    const point=new PracticePoint('reach',42,undefined,{},'near',undefined,RACKET_UNIFIED_STAMINA_V2,undefined,undefined,{...fullStamina(),alex:initial});
    while(point.ready) point.step(null,null);
    const alex=point.athletes[0]!, start=alex.travel;
    const reach=reachOf(alex);
    for(let i=0;i<24;i++) point.step({x:1,z:0},null);
    expect(point.authority).toBe('manual');
    return {distance:alex.travel-start,reach,authority:point.authority};
  };
  const fresh=run(1), moderate=run(.48), severe=run(.18);
  if(process.env.H62_EVIDENCE) process.stdout.write('H62V2-movement '+JSON.stringify({fresh,moderate,severe})+'\n');
  expect(moderate.distance).toBeLessThan(fresh.distance*.95);
  expect(severe.distance).toBeLessThan(moderate.distance*.95);
  expect(severe.distance).toBeGreaterThan(fresh.distance*.60);
});

it('records and replays an actual held Manual command through the public point driver', () => {
  const run = (experimental: boolean) => {
    const point=new PracticePoint('reach',42,undefined,{},'near',undefined,
      experimental ? RACKET_UNIFIED_STAMINA_V2 : RACKET_POWER_V1,undefined,undefined,
      experimental ? {...fullStamina(),alex:.48} : undefined);
    for(let i=0;i<1200&&!point.result;i++) {
      const hold=i>=80&&i<205;
      point.step(null,hold?{x:-.35,y:-.65}:null,{held:hold});
    }
    const contact=point.events.find(e=>e.kind==='stroke'&&e.actor==='alex'&&e.requested==='pressure');
    expect(contact).toMatchObject({kind:'stroke',requested:'pressure',resolved:'placed'});
    expect(replayPoint(point.replayData()).replayData()).toEqual(point.replayData());
    const next = point.events.slice(point.events.indexOf(contact!)+1);
    const bounce = next.find(e=>e.kind==='stroke'||e.kind==='point'||(e.kind==='surface'&&e.surface==='floor'&&e.team==='far'));
    return {contact,result:point.result,bounce};
  };
  const ordinary=run(false), calibrated=run(true);
  if(process.env.H62_EVIDENCE) process.stdout.write('H62V2-public-step-aim '+JSON.stringify({ordinary,calibrated})+'\n');
});
