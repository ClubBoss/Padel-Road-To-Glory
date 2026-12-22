import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { DeltaState } from '../w19/deltaEngine';
import { mirrorReturnCarry, restoreReturnCarry, returnNotice } from './returnCarry';
import { cancelPreparedHomeDrill, preparationOutcome, readPreparationMark, writePreparationMark } from './setPreparation';
import { advanceDevelopment, initializeDevelopment, startHomeProgram } from '../v10c/development';
import { readFileSync } from 'node:fs';
import { ReturnCarryNotice } from './ReturnCarryNotice';
import { NextSetLedger, nextSetLedger } from './NextSetLedger';

import { writePreparationTarget, preparationChoice, sameOrdinaryLivePreparation, editableOrdinaryLivePreparation } from './rematchPreparation';
import { ordinaryTechniquePreparation } from './ordinaryTechniqueReview';
import { matchIntent } from './waveX2Model';
import { createArchiveCareer } from '../v10g/sportFirst';
import { freshRpg } from '../../lib/legacies/progression';
import { decodeCandidate, CANDIDATE_SLOT } from '../liveSettlement/candidateSave';
import { CandidateCareer, type CandidateSnapshot } from '../liveSettlement/candidateCareer';
import { MemoryAuthority } from '../liveSettlement/authority';
import { incExtension } from '../incrementalV02/extension';
import { equipArchiveModel } from '../bplus/archive';
import { preparedLiveSetup } from '../liveSettlement/deltaAdapter';
class Mem implements Storage {
  private m = new Map<string, string>();
  get length() { return this.m.size; }
  clear() { this.m.clear(); }
  getItem(k: string) { return this.m.get(k) ?? null; }
  key(i: number) { return [...this.m.keys()][i] ?? null; }
  removeItem(k: string) { this.m.delete(k); }
  setItem(k: string, v: string) { this.m.set(k, String(v)); }
}
const NS = 'ns';
const prep = { career: 7, seq: 28, frontier: 4, rival: 'Santi & Clara', champion: false, development: 'live', plan: 'net_pressure', side: 'right' } as const;
const state = (over: Partial<DeltaState> = {}) => ({ athlete: { createdAtMs: 7 }, matchSeq: 28, cleared: 4, ...over }) as DeltaState;
const tEn = (en: string) => en;
const tRu = (_: string, ru: string) => ru;

describe('return carry (navigation hints survive closing the app)', () => {
  it('mirrors tab-local hints, restores them only into a fresh session, and forgets cleared ones', () => {
    const tab = new Mem(), durable = new Mem();
    tab.setItem(NS + ':rematch-preparation-v1', JSON.stringify(prep));
    tab.setItem(NS + ':late-earth-review-v1', '{"x":1}');
    tab.setItem(NS + ':unrelated', 'keep-out');
    mirrorReturnCarry(NS, tab, durable);
    const fresh = new Mem();
    expect(restoreReturnCarry(NS, fresh, durable)).toEqual(prep);
    expect(fresh.getItem(NS + ':late-earth-review-v1')).toBe('{"x":1}');
    expect(fresh.getItem(NS + ':unrelated')).toBeNull();
    // An existing tab-local hint is never overwritten.
    const busy = new Mem();
    busy.setItem(NS + ':rematch-preparation-v1', JSON.stringify({ ...prep, rival: 'Bruno & Alba' }));
    expect(restoreReturnCarry(NS, busy, durable)).toBeUndefined();
    expect(JSON.parse(busy.getItem(NS + ':rematch-preparation-v1')!).rival).toBe('Bruno & Alba');
    // Cleared or used: the carry goes too.
    mirrorReturnCarry(NS, new Mem(), durable);
    expect(restoreReturnCarry(NS, new Mem(), durable)).toBeUndefined();
  });

  it('rejects a malformed carry instead of restoring part of it', () => {
    const durable = new Mem();
    durable.setItem(NS + ':return-carry-v1', JSON.stringify({ version: 1, entries: { ':save-slot': 'x' } }));
    const tab = new Mem();
    expect(restoreReturnCarry(NS, tab, durable)).toBeUndefined();
    expect(tab.length).toBe(0);
  });

  it('explains a kept or stale plan once, never for another career', () => {
    expect(returnNotice(state(), prep, true)).toMatchObject({ status: 'kept', rival: 'Santi & Clara', plan: 'net_pressure', side: 'right' });
    expect(returnNotice(state({ matchSeq: 29 }), prep, false)).toMatchObject({ status: 'stale', reason: 'set-played' });
    expect(returnNotice(state({ cleared: 3 }), prep, false)).toMatchObject({ status: 'stale', reason: 'career-moved' });
    expect(returnNotice(state(), prep, false)).toMatchObject({ status: 'stale', reason: 'unavailable' });
    expect(returnNotice(state({ athlete: { createdAtMs: 8 } } as never), prep, false)).toBeUndefined();
    expect(returnNotice(state(), { ...prep, champion: true }, true)).toBeUndefined();
  });

  it('says nothing started, spent or equipped (EN/RU)', () => {
    const kept = renderToStaticMarkup(<ReturnCarryNotice notice={returnNotice(state(), prep, true)!} ru={false} t={tEn} onDismiss={() => {}} />);
    expect(kept).toContain('Still prepared: vs Santi &amp; Clara · Net pressure · receive from the right');
    expect(kept).toContain('Nothing was started, spent or equipped on your return.');
    const stale = renderToStaticMarkup(<ReturnCarryNotice notice={returnNotice(state({ matchSeq: 29 }), prep, false)!} ru t={tRu} onDismiss={() => {}} />);
    expect(stale).toContain('Сохранённый план больше не действует');
    expect(stale).toContain('с тех пор уже сыгран сет');
    expect(stale).toContain('Ничего не запущено, не потрачено и не надето');
  });
});

it('carries the exact selected ordinary setup when leaving Matchday for techniques or partner review', () => {
  // Existing authorized detours: this is navigation-only, with the already
  // validated target; no newly earned or frozen sporting claim.
  const host=readFileSync(new URL('./WaveX2CareerView.tsx',import.meta.url),'utf8');
  expect(host).toMatch(/const reviewMatchdayTechniques =[\s\S]*?retainOrdinaryReviewPreparation\(ordinaryTechniqueSetup\)[\s\S]*?setTechniqueDetour\(ordinaryTechniqueSetup\)/);
  expect(host).toMatch(/const reviewLivePartner =[\s\S]*?retainOrdinaryReviewPreparation\(partnerReviewTarget\)[\s\S]*?partnerDetour.current = partnerReviewTarget/);
  expect(host).toMatch(/function retainOrdinaryReviewPreparation[\s\S]*?rememberPreparation\(target\)[\s\S]*?mirrorReturnCarry\(preparationNamespace\)[\s\S]*?setChoice\(undefined\)/);
  const original=createArchiveCareer(1796800400000,'sport-stable');
  const intent=matchIntent(original,{kind:'ordinary',name:'Mia & Leo'});
  const rpg={...freshRpg(),sets:1,learnedAngle:true,activeAngle:true,ranks:{power:0,agility:0,control:1,endurance:0}};
  const selected=ordinaryTechniquePreparation(original,rpg,intent,'patient_defense','right')!;
  const partner=editableOrdinaryLivePreparation(original,intent,'patient_defense','right')!;
  expect(sameOrdinaryLivePreparation(selected,partner)).toBe(true);
  const bytes=JSON.stringify(original);
  const tab=new Mem(),durable=new Mem();
  writePreparationTarget(NS,selected,tab);
  mirrorReturnCarry(NS,tab,durable);
  const returned=restoreReturnCarry(NS,new Mem(),durable);
  expect(returned).toEqual(selected);
  expect(preparationChoice(original,returned,true)).toEqual({kind:'ordinary',name:'Mia & Leo'});
  expect(preparationChoice({...original,matchSeq:original.matchSeq+1},returned,true)).toBeUndefined();
  expect(JSON.stringify(original)).toBe(bytes);
});

const nativeEvidence=process.env.PADEL_C11_NATIVE_EVIDENCE_ROOT;
it.skipIf(!nativeEvidence)('reopens an authenticated progressed ordinary build with the real changed kit and technique, never a grant', async () => {
  const file=nativeEvidence+'/unified-closed-alpha-0c6a0d6e.JwgiXC/after-final.json';
  const bytes=readFileSync(file,'utf8');
  const fixture=JSON.parse(bytes) as {row:{payload:string}};
  const save=decodeCandidate(fixture.row.payload,true,true,false,true,true,true,true,false,true,3,false)!;
  expect(save.delta.matchSeq).toBe(30);
  expect(save.rpg?.activeAngle).toBe(true);
  const authority=new MemoryAuthority();
  let snapshot:CandidateSnapshot={save,row:await authority.adopt(CANDIDATE_SLOT,fixture.row.payload)};
  const career=new CandidateCareer(authority,true,true,incExtension('phase2-200',2),true,false,{
    integratedRpgV1:true,integratedDepthPilot:true,staminaCareer:true,crownMastery:true,
    equipmentMastery:true,outfitStyles:true,outfitPacing:true,techniqueMastery:true,athleteDevelopment:3,
  });
  const original=save.delta;
  const selected=ordinaryTechniquePreparation(original,save.rpg!,matchIntent(original,{kind:'ordinary',name:'Lina & Hugo'}),'patient_defense','right')!;
  const tab=new Mem(),durable=new Mem();
  writePreparationTarget(NS,selected,tab);
  mirrorReturnCarry(NS,tab,durable);
  expect((await authority.read(CANDIDATE_SLOT))?.payload).toBe(fixture.row.payload);
  const toggle=await career.writeSnapshot(snapshot,{type:'toggle-technique-v1',id:'soft_angle'});
  expect(toggle.status).toBe('applied');
  if(toggle.status!=='applied')throw Error(toggle.status);
  expect(toggle.snapshot.save.rpg?.activeAngle).toBe(false);
  const restore=await career.writeSnapshot(toggle.snapshot,{type:'toggle-technique-v1',id:'soft_angle'});
  if(restore.status!=='applied')throw Error(restore.status);
  const gear=await career.writeSnapshot(restore.snapshot,{type:'develop',change:s=>equipArchiveModel(s,'1:racket:common',s.archive!.revision)});
  if(gear.status!=='applied')throw Error(gear.status);
  snapshot=gear.snapshot;
  const persisted=decodeCandidate(snapshot.row.payload,true,true,false,true,true,true,true,false,true,3,false)!;
  const carried=restoreReturnCarry(NS,new Mem(),durable)!;
  expect(preparationChoice(persisted.delta,carried,true)).toEqual({kind:'ordinary',name:'Lina & Hugo'});
  expect(persisted.delta.matchSeq).toBe(original.matchSeq);
  expect(persisted.delta.archive?.cases).toEqual(original.archive?.cases);
  expect(persisted.delta.archive?.ppHalf).toBe(original.archive?.ppHalf);
  expect(persisted.delta.athlete.selectedPartnerId).toBe(original.athlete.selectedPartnerId);
  expect(persisted.delta.draft).toBeNull();
  expect(persisted.reservation).toBeNull();
  const launched=await career.writeSnapshot({...snapshot,save:persisted},{type:'prepare',args:[false,carried.plan!,undefined,false,carried.rival],courtSideV1:carried.side});
  if(launched.status!=='applied')throw Error(launched.status);
  const frozen=preparedLiveSetup(launched.snapshot.save.delta,launched.snapshot.save.rpg)!;
  expect(frozen).toMatchObject({rivalName:'Lina & Hugo',courtSideV1:'right',styles:{near:'defensive'},
    unifiedAlphaV1:1,techniqueLoadoutV1:{active:[{id:'soft_angle',tier:1}]}});
  expect(frozen.unifiedKitV1).toContainEqual({id:'1:racket:common',level:1});
  expect(frozen.unifiedKitV1).toContainEqual({id:'1:shoes:common',level:2});
  expect(frozen.unifiedKitV1?.length).toBe(6);
  expect(readFileSync(file,'utf8')).toBe(bytes);
});

describe('committed home-drill return', () => {
  const mark = { career: 7, seq: 28, rival: prep.rival, kind: 'home', axis: 'control', from: 11, to: 11, position:{ before:0, after:12 } } as const;
  const idle = initializeDevelopment(state({ athlete: { createdAtMs:7, axes:{ power:4, agility:6, control:11 } } as never }));
  const active = startHomeProgram(idle, 'control');
  function prefs() {
    const tab = new Mem(), durable = new Mem();
    tab.setItem(NS + ':rematch-preparation-v1', JSON.stringify(prep));
    writePreparationMark(NS, mark, tab);
    mirrorReturnCarry(NS, tab, durable);
    return { tab, durable };
  }

  it('does not resurrect a finished-training claim after an actually committed Stop and fresh return', async () => {
    const { tab, durable } = prefs();
    let saved = active;
    const cleared = await cancelPreparedHomeDrill(NS, async change => (saved = change(saved)), tab);
    expect(cleared).toBe(true);
    mirrorReturnCarry(NS, tab, durable);
    const fresh = new Mem();
    expect(restoreReturnCarry(NS, fresh, durable)).toEqual(prep);
    expect(readPreparationMark(NS, fresh)).toBeUndefined();
    expect(preparationOutcome(saved, readPreparationMark(NS, fresh))).toBeUndefined();
    expect(saved.athlete).toBe(active.athlete);
    expect(saved.development?.effort).toEqual(active.development?.effort);
    expect(saved.matchSeq).toBe(active.matchSeq);
    expect(saved.development?.home).toBeNull();
  });

  it('does not hide a real pending or already-completed drill on a denied or too-late Stop', async () => {
    const { tab } = prefs();
    expect(await cancelPreparedHomeDrill(NS, async change => { change(active); return undefined; }, tab)).toBe(false);
    expect(preparationOutcome(active, readPreparationMark(NS, tab), undefined, undefined, prep.rival))
      .toMatchObject({phase:'running'});
    const credited = advanceDevelopment(active, 60_000, false);
    expect(await cancelPreparedHomeDrill(NS, async change => change(credited), tab)).toBe(false);
    expect(preparationOutcome(credited, readPreparationMark(NS, tab), undefined, undefined, prep.rival))
      .toMatchObject({phase:'ready',base:11});
    expect(credited.development?.effort.control).toBeGreaterThan(active.development!.effort.control);
  });

  it('preserves the credited first action when stopping an unrelated same-axis second drill', async () => {
    const { tab, durable } = prefs();
    const credited = advanceDevelopment(active, 60_000, false);
    const independent = startHomeProgram(credited, mark.axis);
    expect(credited.athlete.axes.control).toBe(11); // The first action earned effort but no new base rank.
    expect(independent.development?.home?.axis).toBe(mark.axis);
    let after = independent;
    expect(await cancelPreparedHomeDrill(NS, async change => (after = change(after)), tab)).toBe(false);
    mirrorReturnCarry(NS, tab, durable);
    const fresh = new Mem();
    expect(restoreReturnCarry(NS, fresh, durable)).toEqual(prep);
    expect(readPreparationMark(NS, fresh)).toEqual(mark);
    expect(after.development?.home).toBeNull();
    expect(after.development?.effort.control).toBe(12);
    expect(preparationOutcome(after, mark, undefined, undefined, prep.rival)).toMatchObject({phase:'ready',base:11});
    const outdated = {...mark,position:undefined};
    expect(preparationOutcome(after,outdated,undefined,undefined,prep.rival)).toBeUndefined();
    expect(preparationOutcome(idle,mark,undefined,undefined,prep.rival)).toBeUndefined();
  });

  it('leaves real stopping available when navigation storage is unavailable', async () => {
    const unavailable = { getItem: () => { throw Error('blocked preference storage'); }, removeItem: () => {} };
    let saved = active;
    expect(await cancelPreparedHomeDrill(NS, async change => (saved = change(saved)), unavailable)).toBe(false);
    expect(saved.development?.home).toBeNull();
  });

  it('ignores pre-set attribution on an unrelated rival and does not turn unfinished linked training into a promised boost', () => {
    const credited = advanceDevelopment(active, 60_000, false);
    expect(preparationOutcome(credited, mark, undefined, undefined, 'Bruno & Alba')).toBeUndefined();
    expect(preparationOutcome(credited, mark, undefined, undefined, prep.rival)).toMatchObject({ phase:'ready',base:11 });
    const html = renderToStaticMarkup(<ReturnCarryNotice notice={returnNotice(idle, prep, true)!} ru={false} t={tEn} onDismiss={() => {}} />);
    expect(html).not.toContain('any training linked to it apply');
    expect(html).toContain('Unfinished training does not change this set');
  });

  it('keeps the marker of a different progression sequence or a newer saved plan', async () => {
    const { tab } = prefs();
    let different = {...active,matchSeq:29};
    expect(await cancelPreparedHomeDrill(NS, async change => (different = change(different)), tab)).toBe(false);
    expect(readPreparationMark(NS, tab)).toEqual(mark);
    const newer = {...mark,rival:'Bruno & Alba'};
    expect(await cancelPreparedHomeDrill(NS, async change => {
      const result=change(active); writePreparationMark(NS,newer,tab); return result;
    }, tab)).toBe(false);
    expect(readPreparationMark(NS, tab)).toEqual(newer);
  });

  it('uses the same cancellation reconciliation from Home drill and Athlete and binds Matchday attribution to the shown rival', () => {
    const view = readFileSync(new URL('./WaveX2CareerView.tsx', import.meta.url), 'utf8');
    expect(view).toContain('onStop={stopHomeDrill}');
    expect(view).toContain('onCancelHomeProgram={stopHomeDrill}');
    expect(view).toContain('preparationOutcome(state, readPreparationMark(preparationNamespace), liveRecord, convergence?.rpg, matchdayIntent.rivalName, incremental?.curve)');
  });
});

describe('next set ledger', () => {
  it('separates one-set choices, worn gear, permanent growth and running training', () => {
    const s = { athlete: { axes: { power: 4, agility: 6, control: 11 } },
      archive: { equipped: { shoes: '4:shoes:common' } }, development: { home: { axis: 'agility', remainingMs: 41_500, paused: false, effort: 12 }, effort: { power: 0, agility: 5, control: 0 } } } as unknown as DeltaState;
    const rows = nextSetLedger(s, undefined, 'net_pressure', 'right');
    expect(rows.kit.agility).toBeGreaterThan(0);
    expect(rows.training).toMatchObject({ kind: 'home', axis: 'agility', remainingMs: 41_500 });
    const html = renderToStaticMarkup(<NextSetLedger rows={rows} ru={false} t={tEn} />);
    expect(html).toContain('Only this set: Net pressure · receive right');
    expect(html).toContain('Base attributes, permanent: Power 4 · Agility 6 · Control 11');
    expect(html).toContain('42s left');
    expect(html).toContain('then +12 effort (now 5/');
    expect(html).toContain('only a rise before you start counts here');
    const ru = renderToStaticMarkup(<NextSetLedger rows={nextSetLedger({ ...s, development: {} } as DeltaState, undefined, 'balanced')} ru t={tRu} />);
    expect(ru).toContain('Только этот сет: Баланс · обычная сторона');
    expect(ru).toContain('Тренировка не идёт');
    expect(ru).toContain('постоянному базовому очку');
  });
});

describe('play now or prepare first', () => {
  const s = { athlete: { axes: { power: 4, agility: 6, control: 11 }, createdAtMs: 7 }, matchSeq: 29, archive: { equipped: {} },
    development: { home: null, coach: null, appointments: 2 } } as unknown as DeltaState;
  const coach = { kind: 'coach', axis: 'control', durationMs: 30_000, from: 11, to: 12, effortAfter: 10, goal: 70, appointments: 2 } as const;
  const home = { kind: 'home', axis: 'control', durationMs: 60_000, from: 11, to: 11, effortAfter: 63, goal: 65 } as const;
  const rows = nextSetLedger(s, undefined, 'patient_defense', 'left');
  it('says which preparation changes this set and which only pays off later (EN/RU)', () => {
    const html = renderToStaticMarkup(<NextSetLedger rows={rows} ru={false} t={tEn} prepare={{ rival: 'Bruno & Alba', choices: { coach, home }, onPrepare: () => {} }} />);
    expect(html).toContain('Before you play Bruno &amp; Alba: play now, or prepare first.');
    expect(html).toContain('Coach session · Control · 30 s · uses 1 of 2 appointments. Control 11 → 12 for this set');
    expect(html).toMatch(/data-testid="next-set-prepare-coach" data-changes="this-set"/);
    expect(html).toContain('Free Home drill · Control · 60 s. Effort 63/65. No change for this set');
    expect(html).toMatch(/data-testid="next-set-prepare-home" data-changes="later"/);
    const none = renderToStaticMarkup(<NextSetLedger rows={rows} ru={false} t={tEn} prepare={{ rival: 'Bruno & Alba', choices: { home } }} />);
    expect(none).toContain('neither preparation below changes this set, so playing now loses nothing');
    expect(none).not.toContain('next-set-prepare-home-start');
    const ru = renderToStaticMarkup(<NextSetLedger rows={rows} ru t={tRu} prepare={{ rival: 'Bruno & Alba', choices: { coach: { ...coach, appointments: 1 } }, onPrepare: () => {} }} />);
    expect(ru).toContain('последняя запись (восстанавливается со временем)');
    expect(ru).toContain('Контроль 11 → 12 в этом сете');
  });
  it('reports what the started preparation did, before and after the set', () => {
    const mark = { career: 7, seq: 29, rival: 'Bruno & Alba', kind: 'home', axis: 'control', from: 11, to: 11 } as const;
    const ready = renderToStaticMarkup(<NextSetLedger rows={rows} ru={false} t={tEn} prepare={{ rival: 'Bruno & Alba',
      outcome: { phase: 'ready', mark, base: 11 } }} />);
    expect(ready).toContain('Control is still 11 for this set.');
    expect(ready).not.toContain('drill finished');
    const played = renderToStaticMarkup(<NextSetLedger rows={rows} ru t={tRu} prepare={{ rival: 'Bruno & Alba',
      outcome: { phase: 'played', mark: { ...mark, kind: 'coach', to: 12 }, base: 12, won: true, score: '4–1', rival: 'Bruno & Alba' } }} />);
    expect(played).toContain('Прошлый сет против Bruno &amp; Alba: победа 4–1. В нём: Контроль 12 (при выборе подготовки — 11)');
  });
});

describe('next set ledger respects the active development session and permanent cap', () => {
  const stateWithAxes = (power: number, agility: number, control: number) => ({
    athlete: { axes: { power, agility, control } }, archive: { equipped: {} }, development: {},
  }) as unknown as DeltaState;
  const home = { kind: 'home', axis: 'control', durationMs: 60_000, from: 11, to: 12, effortAfter: 0, goal: 65 } as const;
  it.each([
    { axis: 'endurance', ru: false, label: 'Endurance training', time: '42s left' },
    { axis: 'control', ru: true, label: 'Тренировка стихии: Контроль', time: 'осталось 42 с' },
  ] as const)('shows pending $axis without a competing preparation or a premature Live gain', ({ axis, ru, label, time }) => {
    const rows = nextSetLedger(stateWithAxes(4, 6, 11), undefined, 'balanced', undefined, undefined, { axis, remainingMs: 41_500 });
    const html = renderToStaticMarkup(<NextSetLedger rows={rows} ru={ru} t={ru ? tRu : tEn}
      prepare={{ rival: 'Bruno & Alba', choices: { home }, onPrepare: () => {} }} />);
    expect(html).toContain(label);
    expect(html).toContain(time);
    expect(html).toContain(ru ? 'Незавершённая тренировка не даёт бонуса' : 'Unfinished training adds nothing');
    expect(html).not.toContain('next-set-prepare-home-start');
    expect(html).not.toContain(ru ? 'Тренировка не идёт' : 'No training running');
  });
  it('does not promise a home drill will raise a fully capped base, but keeps normal valid drill choices', () => {
    const capped = renderToStaticMarkup(<NextSetLedger rows={nextSetLedger(stateWithAxes(30, 30, 30), undefined, 'balanced')} ru={false} t={tEn} />);
    expect(capped).toContain('Base attributes are at their training limit');
    expect(capped).not.toContain('adds effort toward the next permanent base point');
    const open = renderToStaticMarkup(<NextSetLedger rows={nextSetLedger(stateWithAxes(30, 30, 11), undefined, 'balanced')} ru={false} t={tEn}
      prepare={{ rival: 'Bruno & Alba', choices: { home }, onPrepare: () => {} }} />);
    expect(open).toContain('next-set-prepare-home-start');
    expect(open).not.toContain('Base attributes are at their training limit');
  });
});
