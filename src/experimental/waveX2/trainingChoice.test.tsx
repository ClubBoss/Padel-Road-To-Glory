import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { freshRpg } from '../../lib/legacies/progression';
import { advanceDevelopment, startCoach, startHomeProgram, toggleHomeProgram, type EffortCurve } from '../v10c/development';
import { createArchiveCareer } from '../v10g/sportFirst';
import type { WorldBlock } from '../careerWorld/model';
import type { DeltaState } from '../w19/deltaEngine';
import { HomeDrill } from './HomeDrill';
import { completedDrill } from './drillProgress';
import { TrainingChoice, TrainingResult } from './TrainingChoice';
import { clubCoach, drillResult, lessonDrill, trainingAxis, trainingOptions } from './trainingChoiceModel';

const curve: EffortCurve = { requirement: rank => rank < 30 ? 10 + 5 * rank : null, bonus: (_, kind) => kind === 'home' ? 7 : 0 };
const fresh = createArchiveCareer(1000, 'sport-stable'), noop = () => {};
const ids = { pick: { coach: 'p-coach', home: 'p-home', focus: 'p-focus' }, start: { coach: 's-coach', home: 's-home', focus: 's-focus' }, effort: 'effort' };
const view = (state: DeltaState, more: Partial<Parameters<typeof TrainingChoice>[0]> = {}) => renderToStaticMarkup(
  <TrainingChoice axis="power" state={state} rpg={freshRpg()} curve={curve} idle disabled={false} start={noop} ids={ids} {...more} />);
const visits = (n: number): DeltaState => ({ ...fresh, development: { ...fresh.development!, appointments: n, rechargeMs: 20 * 60_000 } });
const lesson = (id: string, drilled: string[] = []) => ({ active: { id, marks: [] }, lessons: [], drilled, rivals: {}, form: [] }) as unknown as WorldBlock;

describe('training choice', () => {
  it('promises exactly what each finished session credits', () => {
    const before = structuredClone(fresh), { options } = trainingOptions(fresh, 'power', curve, 0);
    const real = {
      coach: advanceDevelopment(startCoach(fresh, 'power'), 30_000, false, curve),
      home: advanceDevelopment(startHomeProgram(fresh, 'power'), 60_000, false, curve),
      focus: advanceDevelopment(startHomeProgram(fresh, 'power', true), 600_000, false, curve),
    };
    for (const o of options) {
      expect(o.to, o.kind).toBe(real[o.kind].athlete.axes.power);
      expect(o.left, o.kind).toBe(real[o.kind].development!.effort.power);
    }
    expect(fresh).toEqual(before);
  });
  it('leads with the free coach while a visit saves time, and never when none is left', () => {
    expect(trainingOptions(fresh, 'power', curve, 0).best).toBe('coach');
    const none = trainingOptions(visits(0), 'power', curve, 0);
    expect(none.best).toBe('home');
    expect(none.options[0]!.off).toBe('Back in 40 min');
    expect(view(visits(0))).toMatch(/data-testid="s-home"/);
    expect(view(visits(0))).toMatch(/disabled="" ?[^>]*><span class="tc-face"><img/);
  });
  it('has one start button, names the cost of a visit and keeps every control disabled while blocked', () => {
    const html = view(fresh), coach = clubCoach(fresh).name;
    expect(html.match(/class="tc-start"/g)).toHaveLength(1);
    expect(html).toContain(`Train with ${coach}`);
    expect(html).toContain('Free · 2/2 visits');
    expect(view(fresh, { disabled: true }).match(/disabled=""/g)).toHaveLength(4);
  });
  it('shows only progress while a session runs', () => {
    const html = view(startHomeProgram(fresh, 'power'), { idle: false, pending: 19 });
    expect(html).not.toContain('tc-start');
    expect(html).toContain('+19, then 11 to go');
    expect(html).toContain('Next: Drive');
  });
  it('puts the home drill first when a mentor lesson asks for it, because a coach session does not count there', () => {
    const world = lesson('kiln-3');
    expect(lessonDrill(fresh, world)).toEqual({ axis: 'power', mentor: 'Lucas' });
    expect(trainingOptions(fresh, 'power', curve, 0, world).best).toBe('home');
    expect(view(fresh, { world })).toContain('counts for Lucas’s lesson');
    expect(lessonDrill(fresh, lesson('kiln-3', ['power']))).toBeUndefined();
    expect(trainingAxis(fresh, curve, lesson('slipstream-3'))).toBe('agility');
  });
  it('offers only the coach beside a parked long drill, and leaves that drill as it was', () => {
    const parked = toggleHomeProgram(startHomeProgram({ ...fresh, world: { ...fresh.world, functional: true } } as unknown as DeltaState, 'control', true));
    const html = view(parked, { idle: false, pausedCoach: true });
    expect(html).toContain('home drill stays paused');
    expect(html.match(/class="tc-start"/g)).toHaveLength(1);
    expect(html).not.toContain('tc-more-sessions');
    expect(parked.development!.home!.paused).toBe(true);
  });
  it('keeps the previous screen for a finished attribute', () => {
    const capped = { ...fresh, athlete: { ...fresh.athlete, axes: { power: 30, agility: 30, control: 30 } } };
    const html = renderToStaticMarkup(<HomeDrill noir state={capped} rpg={freshRpg()} completeRpg nextTrainingUx comparePrograms curve={curve} open ru={false} t={en => en}
      disabled={false} onClose={noop} onTrain={noop} onCoach={noop} onToggle={noop} onStop={noop} onOptions={noop} />);
    expect(html).not.toContain('training-choice');
    expect(html).toMatch(/disabled="" data-testid="hd-start"/);
  });
  it('opens on the attribute already under way', () => {
    expect(trainingAxis(fresh, curve)).toBeUndefined();
    expect(trainingAxis(advanceDevelopment(startCoach(fresh, 'control'), 30_000, false, curve), curve)).toBe('control');
  });
});

describe('training result', () => {
  const running = startCoach(fresh, 'power'), saved = advanceDevelopment(running, 30_000, false, curve), receipt = completedDrill(running, saved, curve)!;
  const target = { rival: 'Nora & Sam', mode: 'live' as const, open: noop }, continuation = { remaining: 6, open: noop };
  const again = startHomeProgram(saved, 'power'), ranked = advanceDevelopment(again, 60_000, false, curve), rankReceipt = completedDrill(again, ranked, curve)!;
  it('without a rank says what is saved and offers one next step', () => {
    const result = drillResult(saved, freshRpg(), curve, receipt)!;
    const home = renderToStaticMarkup(<TrainingResult home receipt={receipt} result={result} target={target} continuation={continuation} />);
    expect(home).toContain('+24 effort');
    expect(home).toContain('24/30 · 6 to Power 5');
    expect(home.match(/<button/g)).toHaveLength(1);
    expect(home).toContain('training-review-axis');
    const athlete = renderToStaticMarkup(<TrainingResult receipt={receipt} result={result} target={target} continuation={continuation} />);
    expect(athlete).toContain('aria-label="Match setup: Nora &amp; Sam"');
  });
  it('with a new rank shows the court change and leads to the same rival', () => {
    const result = drillResult(ranked, freshRpg(), curve, rankReceipt)!;
    expect(rankReceipt.gain).toBe(1);
    expect(result.court).toMatch(/^Drive [\d.]+ → [\d.]+ m\/s$/);
    const html = renderToStaticMarkup(<TrainingResult home receipt={rankReceipt} result={result} target={target} continuation={continuation} />);
    expect(html).toMatch(/<button[^>]*data-testid="training-match-setup"/);
    expect(html).not.toContain('data-main="true"');
    const standalone = renderToStaticMarkup(<TrainingResult receipt={rankReceipt} result={result} target={target} continuation={continuation} />);
    expect(standalone).toMatch(/<button[^>]*data-testid="training-match-setup" data-main="true"/);
    expect(html.match(/<button/g)).toHaveLength(1);
  });
});
