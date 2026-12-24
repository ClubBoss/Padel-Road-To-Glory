import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { newGame } from '../../../scripts/economy-pilot/playable';
import { MemoryAuthority } from '../liveSettlement/authority';
import { advanceCandidate } from '../liveSettlement/candidateCareer';
import { incExtension, type IncSave } from '../incrementalV02/extension';
import { startHomeProgram } from '../v10c/development';
import { DrillQueueCard } from './CareerWorld';
import { spendPlan } from './view';

const single = incExtension('phase2-200', 2, 'rpg3', true, true, true);
const control = incExtension('phase2-200', 2, 'rpg3', true, true);
const begun = async () => single.prepareInitial!((await newGame(new MemoryAuthority(), 'rpg3', false, false, 2, true, true, true).open(6423)).save) as IncSave;
const tick = (s: IncSave, ms = 3_600_000) => single.reconcile(single.advanced(s, advanceCandidate(s, s.delta.clockMs + ms, single.progression!(s)))) as IncSave;
const op = (s: IncSave, obj: unknown) => single.act(s, obj) as IncSave|null;
const start = (s: IncSave, focused: 0|1 = 0) => op(s,{ op:'world-drill', drill:['power', focused] })!;

describe('Unified Career World: one intentional home drill, never a queue', () => {
  it('pins the policy on a fresh save and refuses even a one-item queue at every home', async () => {
    const fresh = await begun();
    expect(single.incompatible!(fresh)).toBe(false);
    expect(control.incompatible!(fresh)).toBe(true);
    const old = { ...fresh, inc: { ...fresh.inc!, world: { ...fresh.inc!.world!, singleDrillOnly: undefined } } };
    expect(single.incompatible!(old)).toBe(true);
    expect(control.act(old,{op:'world-queue',queue:[['power',0]]})).not.toBeNull();
    for (const tier of [0,2,4,6,7]) {
      const s = { ...fresh, inc:{ ...fresh.inc!,tier } };
      for (const q of [[],[['power',0]],[['power',0],['agility',1]]]) {
        expect(op(s,{op:'world-queue',queue:q})).toBeNull();
        expect(op(start(s),{op:'world-queue',queue:q})).toBeNull();
      }
    }
    for(const drill of [[],['agility',-1],['endurance',0],['control',1,['agility',0]]]) expect(op(fresh,{op:'world-drill',drill})).toBeNull();
  });
  it('keeps named effort, trainer, expenses and rewards identical to a deliberately started ordinary drill across reload and absence', async () => {
    const s = await begun(), first = start(s,1);
    expect(first.delta).toEqual(startHomeProgram(s.delta,'power',true));
    expect(op(first,{op:'world-drill',drill:['agility',0]})).toBeNull();
    const reopened = JSON.parse(JSON.stringify(first)) as IncSave;
    expect(single.incompatible!(reopened)).toBe(false);
    const done = tick(reopened), normal = tick({ ...s, delta:startHomeProgram(s.delta,'power',true) });
    expect(done.delta).toEqual(normal.delta);
    expect(done.rpg).toEqual(normal.rpg);
    expect(done.inc!.bonusEffort).toEqual(normal.inc!.bonusEffort);
    expect(done.inc!.world!.drills.power).toBe(1);
    expect(done.inc!.world!.lastDrill).toEqual(['power',1]);
    expect(done.delta.development!.home).toBeNull();
    const idle = tick(done, 12*3_600_000);
    expect(idle.inc!.world!.drills).toEqual(done.inc!.world!.drills);
    expect(idle.delta.development!.effort).toEqual(done.delta.development!.effort);
    const repeated = op(idle,{ op:'world-drill',drill:idle.inc!.world!.lastDrill })!;
    expect(op(repeated,{op:'world-stop'})!.delta.development!.home).toBeNull();
    expect(tick(repeated).inc!.world!.drills.power).toBe(2);
  });
  it('refuses a persisted backlog and never runs it, even if advance is called on a tampered row', async () => {
    const a = start(await begun()), tampered:IncSave = { ...a, inc:{...a.inc!,world:{...a.inc!.world!,queue:[['control',0]]}} };
    expect(single.incompatible!(tampered)).toBe(true);
    const oldEffort = tampered.delta.development!.effort.control;
    const d = tick(tampered);
    expect(d.delta.development!.effort.control).toEqual(oldEffort);
    expect(d.delta.development!.home).toBeNull();
    expect(d.inc!.world!.singleDrillOnly).toBe(true);
  });
  it('shows no slots or promises in either language; repeat and stop are visible in the correct state', async () => {
    const s = await begun(), running = start(s), done = tick(running);
    for (const ru of [false,true]) for (const [save,expected] of [[running,'cw-drill-stop'],[done,'cw-drill-repeat']] as const) {
      const d = {...save.delta, matchSeq:3}, inc={...save.inc!,tier:1};
      const html = renderToStaticMarkup(<DrillQueueCard state={d} inc={inc} act={()=>true} disabled={false} t={(en,r)=>ru?r:en} ru={ru}/>);
      expect(html).toContain(expected);
      expect(html).not.toMatch(/очеред|queue|Free place|Свободное место|data-locked=/i);
      expect(JSON.stringify(spendPlan(d,inc))).not.toMatch(/очеред|queue/i);
    }
  });
});
