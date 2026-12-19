import { expect, it } from 'vitest';
import { PracticePoint, replayPoint, RACKET_POWER_V1, RACKET_UNIFIED_STAMINA_V1, type PracticeEvent } from './simulation';
import { LiveSet } from './liveSet';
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

it('plays two lawful short sets without changing the fresh serve', () => {
  const run = (endurance?: number) => {
    const score = new LiveSet();
    let reserves = endurance === undefined ? undefined : fullStamina();
    let first: PracticeEvent | undefined;
    let minAlex = 1;
    let naturalTaxedContacts = 0;
    const witnesses: {event: Extract<PracticeEvent,{kind:"stroke"}>; before: number; bounce?: PracticeEvent}[] = [];
    for (let attempt = 0; !score.winner && attempt < 85; attempt++) {
      const serve = score.next();
      const p = new PracticePoint('serve', 16 + attempt*7, undefined, {alex:{power:5,agility:5,control:5,progression:{endurance:endurance ?? 0,angle:false}}}, 'near', serve,
        reserves ? RACKET_UNIFIED_STAMINA_V1 : RACKET_POWER_V1, undefined, undefined, reserves);
      for (let tick = 0; tick < 4800 && !p.result; tick++) {
        const before = p.athletes[0]!.staminaV1 ?? 1;
        const cursor = p.events.length;
        p.step(null,null);
        minAlex = Math.min(minAlex,p.athletes[0]!.staminaV1 ?? 1);
        const contact=p.events.slice(cursor).find(e=>e.kind==='stroke'&&e.actor==='alex'&&e.incoming>0);
        if(contact?.kind==='stroke') {
          if (before < .78) naturalTaxedContacts++;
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
    return {first,minAlex,naturalTaxedContacts,witnesses,score:score.games};
  };
  const [control,low,high]=[run(),run(0),run(4)];
  expect(low.first).toEqual(control.first);
  expect(high.first).toEqual(control.first);
  expect(high.minAlex).toBeGreaterThan(low.minAlex);
  expect(low.naturalTaxedContacts).toBeGreaterThan(0);
  expect(low.witnesses[0]?.bounce).toEqual(high.witnesses[0]?.bounce);
  expect(low.witnesses[0]?.bounce).toBeDefined();
});
