import { renderToStaticMarkup } from 'react-dom/server';
import { beforeAll, describe, expect, it } from 'vitest';
import { newGame, playCareer } from '../../../scripts/economy-pilot/playable';
import { BASE_SEED } from '../../../scripts/economy-pilot/trace';
import { incExtension, isIncOp, type IncSave } from '../incrementalV02/extension';
import { MemoryAuthority } from '../liveSettlement/authority';
import { CANDIDATE_SLOT, encodeCandidate } from '../liveSettlement/candidateSave';
import { act } from '../incrementalV02/state';
import { ambition, ambitionChoices, careerGoals, chosen } from './ambition';
import { CareerGoal, ResultAmbition } from './CareerWorld';
import { validWorld, type AmbitionId } from './model';
import { spendPlan } from './view';

const saves = new Map<number, IncSave>(), MARKS = [4, 30, 150, 300], t = (en: string) => en;
const ext = incExtension('phase2-200', 2, 'rpg3', true, true, true);
beforeAll(async () => {
  await playCareer(BASE_SEED, 'returning', 'rpg3', 300, 'mixed', (s, n) => { if (MARKS.includes(n)) saves.set(n, s); }, MARKS, .6, 'top', undefined, false, 2, true, false,
    { reputation: true, projects: true, clips: true, world: true, unified: true });
}, 90_000);
const pick = (s: IncSave, id: string | null) => ext.act!(s, { op: 'world-ambition', id }) as IncSave | null;
const goals = (s: IncSave) => careerGoals(s.delta, s.rpg, s.inc, undefined, true);

describe('The player’s own goal', () => {
  it('offers several different open directions early, midway and late, and never the first one by default', () => {
    for (const n of MARKS) {
      const s = saves.get(n)!, career = goals(s), choices = ambitionChoices(career.sources!);
      expect(career.mine).toBeUndefined();
      expect(choices.length).toBeGreaterThanOrEqual(5);
      expect(new Set(choices.map(c => c.name[0])).size).toBe(choices.length);
      for (const c of choices) expect(c.goal!.have).toBeLessThanOrEqual(c.goal!.need);
    }
  });
  it('puts the chosen goal first and changes nothing else in the career', () => {
    for (const n of MARKS) for (const c of ambitionChoices(goals(saves.get(n)!).sources!)) {
      const before = saves.get(n)!, after = pick(before, c.id)!;
      expect(after.delta).toBe(before.delta);
      expect({ ...after.inc!, world: { ...after.inc!.world!, ambition: undefined } }).toEqual({ ...before.inc!, world: { ...before.inc!.world!, ambition: undefined } });
      expect(goals(after).goals[0]).toMatchObject({ mine: true, title: c.goal!.title });
      expect(goals(after).goals.filter(g => g.title[0] === c.goal!.title[0])).toHaveLength(1);
    }
  });
  it('survives a save and reload, can be changed and dropped, and refuses what does not exist', async () => {
    const s = pick(saves.get(30)!, 'skill-power')!, authority = new MemoryAuthority();
    await authority.adopt(CANDIDATE_SLOT, encodeCandidate(s));
    const restored = await newGame(authority, 'rpg3', false, false, 2, true, true, true, true).open(BASE_SEED);
    expect(chosen((restored.save as IncSave).inc)).toBe('skill-power');
    expect(chosen(pick(s, 'home')!.inc)).toBe('home');
    expect(pick(s, null)!.inc!.world).not.toHaveProperty('ambition');
    for (const id of ['skill-power', 'rich', 'rival:Nobody', 'rival:']) expect(pick(s, id)).toBeNull();
    expect(isIncOp({ op: 'world-ambition', id: 5 })).toBe(false);
  });
  it('ignores a damaged value without losing the career memory', () => {
    const w = saves.get(30)!.inc!.world!;
    expect(validWorld({ ...w, ambition: 'something-else' })).toBe(true);
    expect(validWorld({ ...w, ambition: 7 })).toBe(false);
    expect(chosen({ ...saves.get(30)!.inc!, world: { ...w, ambition: 'something-else' } })).toBeUndefined();
  });
  it('ends an answered rivalry instead of counting it on', () => {
    const s = saves.get(150)!, w = s.inc!.world!, row = w.rivals['Jules & Ren']!, at = (run: number) => ambition('rival:Jules & Ren' as AmbitionId, { ...goals(s).sources!, inc: { ...s.inc!, world: { ...w, rivals: { ...w.rivals, 'Jules & Ren': { ...row, run } } } } });
    expect(at(1).goal).toBeUndefined();
    expect(at(-3).goal?.title[0]).toBe('Beat Jules & Ren');
  });
  it('puts the money where the goal is and shows the way to a wing at the last home', () => {
    const s = saves.get(300)!;
    expect(spendPlan(s.delta, s.inc!, [], 'project')[0]!.id).toBe('project');
    expect(spendPlan(s.delta, s.inc!, [], 'home')[0]!.id).toBe('home');
    const last = { ...s.inc!, tier: 7 };
    expect(spendPlan(s.delta, last, [], 'home')[0]).toMatchObject({ id: 'wing', gives: ['Opens Peak IX', 'Открывает пик IX'] });
  });
  it('shows the same goal on Career and on Result, with no goal shown when none was chosen', () => {
    const s = pick(saves.get(300)!, 'project')!, career = goals(s), props = { state: s.delta, inc: s.inc, act: () => true, t, ru: false };
    expect(renderToStaticMarkup(<CareerGoal {...props} career={career} next={career.goals[0]} />)).toContain('My goal');
    expect(renderToStaticMarkup(<ResultAmbition career={career} ru={false} />)).toContain(career.mine!.goal!.title[0]);
    expect(renderToStaticMarkup(<ResultAmbition career={goals(saves.get(300)!)} ru={false} />)).toBe('');
  });
  it('is refused outside a Career World save', () => { const s = saves.get(30)!, { world: _w, ...inc } = s.inc!; expect(act({ ...s, inc } as never, { op: 'world-ambition', id: 'home' })).toBeNull(); });
});
