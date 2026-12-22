import { allocate, availableSp, creditSet, freshRpg, learnAngle, toggleAngle, type RpgState } from "../../lib/legacies/progression";

import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { IncHomePanel } from '../incrementalV02/IncHomePanel';
import { tierCap } from '../incrementalV02/economy';
import { act, configOf, freshInc, incCurve, INC_VERSION_V2, reconcile } from '../incrementalV02/state';
import { createArchiveCareer } from '../v10g/sportFirst';
import { HomeDrill, confirmedHomeDrillStart } from './HomeDrill';
import { advanceDevelopment, creditEffort, effortProgress, homeCredit, startCoach, startHomeProgram } from '../v10c/development';
import { WaveX2Home } from './WaveX2Home';
import { wrapCandidate } from '../liveSettlement/candidateSave';
import { enableExpandedLedgerOnFreshDelta } from '../incrementalV02/ledgerMigration';
import type { IncSave } from '../incrementalV02/extension';

const noop = () => undefined;
const state = createArchiveCareer(1_800_000_000_000, 'sport-stable');
const inc = freshInc(state, 'phase2-200', undefined, INC_VERSION_V2);
const t = (en: string, _ru: string) => en;

const ownedControls = (html: string) => [...html.matchAll(/data-testid="(inc2-(?:buy|max)-[^"]+)"/g)].map(x => x[1]);
const powerPanel = (clubhouse?: boolean) => renderToStaticMarkup(<IncHomePanel state={state} disabled={false} t={t} ru={false}
  clubhouse={clubhouse}
  prop={{cashCents:50_000,act:noop,inc:{...inc, bankCents:250, content:{remainingMs:1000}, last:{kind:'recovered',levelsKept:true,refundCents:0}}}}/>);

describe('Clubhouse Home: optional upgrades, visible current actions', () => {
  it('keeps the exact paid upgrade actions in the native disclosure, not claims, in-progress recording or repairs', () => {
    const html = powerPanel(true);
    const disclosure = html.match(/<details[^>]*data-testid="clubhouse-home-upgrades"[^>]*>[\s\S]*?<\/details>/)?.[0] ?? '';
    expect(disclosure).toContain('<summary');
    expect(disclosure).not.toMatch(/<details[^>]*\sopen(?:\s|=|>)/);
    expect(ownedControls(disclosure).length).toBe(10);
    expect(ownedControls(disclosure)).toEqual(ownedControls(powerPanel(false)));
    expect(disclosure).not.toMatch(/inc2-collect|inc2-clip-cancel|inc2-gain|inc2-move-row/);
    for (const token of ['inc2-collect','inc2-clip-cancel','inc2-gain','inc2-move-row']) expect(html).toContain(token);
    expect(powerPanel()).toBe(powerPanel(false));
  });

  it('leaves a truly available move and free recording outside the optional upgrades', () => {
    const cap = tierCap(configOf(inc),0);
    const full = {power:cap, agility:cap, control:cap, endurance:cap, computer:cap};
    const html = renderToStaticMarkup(<IncHomePanel state={state} disabled={false} t={t} ru={false} clubhouse
      prop={{cashCents:100_000_000, act:noop, inc:{...inc,local:full}}}/>);
    const disclosedEnd = html.indexOf('</details>');
    expect(disclosedEnd).toBeGreaterThan(0);
    expect(html.indexOf('data-testid="inc2-move"')).toBeGreaterThan(disclosedEnd);
    expect(html.indexOf('data-testid="inc2-clip"')).toBeGreaterThan(disclosedEnd);
  });

  it('keeps one next-match action ahead of bench context and a finished drill route outside upgrades', () => {
    const html = renderToStaticMarkup(<WaveX2Home state={state} playtest living experience premium2 clubhouse ru={false} t={t}
      disabled={false} busyPlay={false} onPlay={noop} onOpenMatchday={noop} onOpenWardrobe={noop} onOpenTraining={noop} onUpgradeHome={noop} onCollect={noop}
      drillReceipt={{axis:'control',gain:1,effort:12}} trainingMatch={{rival:'Mia & Leo',open:noop}}
      incremental={{tier:0,tiers:8,panel:<span data-testid="panel-probe" />}}/>);
    expect(html.match(/data-testid="wx-home-play"/g)?.length).toBe(1);
    expect(html.indexOf('data-testid="wx-home-play"')).toBeLessThan(html.indexOf('data-testid="wx-ticket-rival"'));
    expect(html.indexOf('data-testid="training-match-setup"')).toBeGreaterThan(html.indexOf('data-testid="wx-home-play"'));
    expect(html.indexOf('data-testid="training-match-setup"')).toBeLessThan(html.indexOf('data-testid="panel-probe"'));
  });
});

it('keeps level and actionable Home rewards outside the optional passive club figures', () => {
  const html = renderToStaticMarkup(<IncHomePanel state={state} disabled={false} t={t} ru={false} clubhouse
    prop={{cashCents:50_000, careerXp:8, act:noop, inc:{...inc, bankCents:200, last:{kind:'recovered',levelsKept:true,refundCents:0}}}}/>);
  const figures = html.match(/<details[^>]*data-testid="clubhouse-home-figures"[^>]*>[\s\S]*?<\/details>/)?.[0] ?? '';
  expect(figures).toContain('Club figures');
  expect(figures).toContain('inc2-income');
  expect(figures).toContain('inc2-fame');
  expect(figures).not.toMatch(/inc2-career-level|inc2-gain|inc2-collect|inc2-clip|inc2-move-row/);
  const visible = html.replace(figures, '');
  for (const token of ['inc2-career-level','inc2-gain','inc2-collect','inc2-clip','inc2-move-row']) expect(visible).toContain(token);
});

it('grounds the first Home scene in the actual athlete rather than a placeholder identity', () => {
  const saved = { ...state, athlete: { ...state.athlete, athleteName: 'Test athlete' } };
  const render = (clubhouse?: boolean) => renderToStaticMarkup(<WaveX2Home state={saved} playtest living experience premium2 clubhouse={clubhouse} ru={false} t={t}
    disabled={false} busyPlay={false} onPlay={noop} onOpenMatchday={noop} onOpenWardrobe={noop} onOpenTraining={noop}
    onUpgradeHome={noop} onCollect={noop}/>);
  expect(render(true)).toContain('data-testid="clubhouse-resident">Test athlete');
  expect(render(false)).not.toContain('data-testid="clubhouse-resident"');
  for (const control of ['wx-home-play','wx-wardrobe-anchor','wx-train-anchor']) expect(render(true)).toContain(control);
});

it('routes the returning Clubhouse player to review their actual active Arena tour, not an apparent next Quick match', () => {
  const active = { ...state, cleared: 4, sportResearch: 'durable-arena' as const,
    tour: { completed: { styles: 0, mastery: 0 }, active: { format: 'styles' as const, rounds: [] } } };
  const render = (props: Partial<Parameters<typeof WaveX2Home>[0]> = {}) =>
    renderToStaticMarkup(<WaveX2Home state={active} playtest living experience clubhouse ru={false} t={t}
      disabled={false} busyPlay={false} intent={{champion: true, rivalName: 'Jules & Ren', rivalStyle: 'Patient', live: false, arenaEvent: 'overhead'}}
      explicitChoice onPlay={noop} onOpenMatchday={noop} onOpenActiveTour={noop} onOpenWardrobe={noop}
      onOpenTraining={noop} onUpgradeHome={noop} onCollect={noop} {...props}/>);
  expect(render()).toContain('Review active Arena tour');
  expect(render()).toContain('Styles tour · 0/3');
  expect(render()).not.toContain('data-testid="wx-ticket-rival"');
  expect(render({ onOpenActiveTour: undefined })).not.toContain('Review active Arena tour');
  expect(render({ clubhouse: false })).not.toContain('Review active Arena tour');
  expect(render({ ru: true, t: (_en, ru) => ru })).toContain('Открыть текущий тур Арены');
  expect(render({ ru: true, t: (_en, ru) => ru })).toContain('Тур стилей · 0/3');
  expect(render({ disabled: true })).not.toContain('Review active Arena tour');
  expect(render({ busyPlay: true })).not.toContain('Review active Arena tour');
  expect(render({ preparedDevelopment: true })).toContain('Continue match setup');
});

it('shows the real post-Crown wins prerequisite before offering to choose an Arena cup', () => {
  // Certified predicate-matching fixture only; it does not earn the Crown.
  const crown = {...state, cleared: 4, localWins: 0};
  const render = (overrides: Partial<Parameters<typeof WaveX2Home>[0]> = {}) =>
    renderToStaticMarkup(<WaveX2Home state={crown} playtest living experience clubhouse ru={false} t={t}
      disabled={false} busyPlay={false} onPlay={noop} onOpenMatchday={noop} onOpenWardrobe={noop}
      onOpenTraining={noop} onUpgradeHome={noop} onCollect={noop} {...overrides}/>);
  expect(render()).toContain('Arena wins to unlock cups · 0/2');
  expect(render()).toContain('Champions Arena');
  expect(render()).toContain('Open Arena match setup');
  for (const ru of [false, true]) {
    const prepared = render({
      preparedDevelopment: true, ru, t: (en, local) => ru ? local : en,
      intent: {champion:false, live:false, rivalName:'Santi & Clara', ordinaryName:'Santi & Clara'},
    });
    expect(prepared).toContain(ru ? 'Арена чемпионов' : 'Champions Arena');
    expect(prepared).toContain(ru ? 'Победы до кубков арены · 0/2' : 'Arena wins to unlock cups · 0/2');
    expect(prepared).toContain('data-testid="wx-ticket-rival"');
    expect(prepared).toContain('Santi &amp; Clara');
    expect(prepared.match(/data-testid="wx-home-play"/g)).toHaveLength(1);
  }
  expect(render()).not.toContain('Choose an arena cup');
  expect(render({state:{...crown,localWins:1}})).toContain('Arena wins to unlock cups · 1/2');
  expect(render({state:{...crown,localWins:2}})).toContain('Choose an arena cup');
  expect(render({state:{...crown,sportResearch:'durable-arena'}})).toContain('Choose an arena cup');
  expect(render({ clubhouse: false })).toContain('Choose an arena cup');
});

it('shows and links the restored active Endurance drill once without displacing Play', () => {
  const render = (props: Partial<Parameters<typeof WaveX2Home>[0]> = {}) =>
    renderToStaticMarkup(<WaveX2Home state={state} playtest living experience clubhouse ru={false} t={t}
      disabled={false} busyPlay={false} onPlay={noop} onOpenMatchday={noop} onOpenWardrobe={noop}
      onOpenTraining={noop} onOpenEarthTraining={noop} onUpgradeHome={noop} onCollect={noop} drillStatusButton {...props}/>);
  const live = render({earthRemainingMs: 28_100});
  expect(live).toContain('View Endurance drill');
  expect(live).toContain('Endurance · 29s');
  expect(live).not.toContain('data-testid="hd-home-status"');
  expect(live.match(/data-testid="wx-home-play"/g)).toHaveLength(1);
  const russian = render({earthRemainingMs: 28_100, ru:true, t:(_en, ru) => ru});
  expect(russian).toContain('Открыть тренировку выносливости');
  expect(russian).toContain('Выносливость · 29 с');
  const draft = { ...state, draft: { rivalName: 'Mia & Leo' } as NonNullable<typeof state.draft> };
  const paused = render({earthRemainingMs: 28_100, state:draft, savedSet:'paused'});
  expect(paused).toContain('Endurance · Paused for match');
  expect(paused).toContain('Review paused set');
  expect(render({earthRemainingMs: 28_100, onOpenEarthTraining:undefined})).not.toContain('View Endurance drill');
  expect(render({earthRemainingMs: 0})).not.toContain('View Endurance drill');
  expect(render({earthRemainingMs: 28_100, clubhouse:false})).not.toContain('View Endurance drill');
});

it('surfaces a reachable free short session and leaves existing activity controls intact', () => {
  const partial = { ...state, athlete:{...state.athlete,axes:{...state.athlete.axes,power:30}} };
  const capped = {...partial, athlete:{...partial.athlete,axes:{...partial.athlete.axes,agility:30,control:30}}};
  const render = (props: Partial<Parameters<typeof WaveX2Home>[0]> = {}) =>
    renderToStaticMarkup(<WaveX2Home state={partial} playtest living experience clubhouse drillStatusButton ru={false} t={t}
      disabled={false} busyPlay={false} onPlay={noop} onOpenMatchday={noop} onOpenWardrobe={noop}
      onOpenTraining={noop} onUpgradeHome={noop} onCollect={noop} {...props}/>);
  expect(render()).toContain('Training · free drills from 1 min');
  expect(render({ru:true,t:(_en,ru)=>ru})).toContain('Тренировки · бесплатные занятия от 1 мин');
  for(const props of [{state:capped}, {disabled:true}, {busyPlay:true},
    {state:startHomeProgram(partial,'agility')}, {earthRemainingMs:10000,onOpenEarthTraining:noop}, {clubhouse:false}]) {
    expect(render(props)).not.toContain('free drills from 1 min');
  }
  const drill = (snapshot:typeof partial) => renderToStaticMarkup(<HomeDrill state={snapshot} open nextTrainingUx ru={false} t={t}
    disabled={false} onClose={noop} onTrain={noop} onCoach={noop} onToggle={noop} onStop={noop} onOptions={noop}/>);
  expect(drill(partial)).toMatch(/aria-pressed="true" data-testid="hd-axis-agility"/);
  expect(drill(partial)).not.toMatch(/disabled="" data-testid="hd-start"/);
  expect(drill(capped)).toMatch(/disabled="" data-testid="hd-start"/);
  expect(drill(startHomeProgram({...partial,athlete:{...partial.athlete,axes:{...partial.athlete.axes,power:5}}},'power')))
    .toContain('data-testid="hd-timer"');
});

it('keeps primary drill review distinct from Endurance instead of routing both to Earth', () => {
  const state = createArchiveCareer(1000,'sport-stable');
  const rpg = freshRpg();
  const render = (current = state, disabled = false, earthSeconds?: number, canReview = true) => renderToStaticMarkup(<HomeDrill
    state={current} rpg={rpg} completeRpg nextTrainingUx open ru={false} t={en=>en}
    disabled={disabled} earthSeconds={earthSeconds} onClose={noop} onTrain={noop} onCoach={noop} onToggle={noop}
    onStop={noop} onOptions={noop} onReviewPrimary={canReview ? () => true : undefined}/>);
  expect(render()).toContain('Review Power drills');
  expect(render()).toContain('data-testid="hd-options"');
  expect(render()).toContain('Endurance');
  expect(render(state,true)).not.toContain('hd-review-primary');
  expect(render(state,false,20)).not.toContain('hd-review-primary');
  expect(render(state,false,undefined,false)).not.toContain('hd-review-primary');
  expect(render(startHomeProgram(state,'power'))).not.toContain('hd-review-primary');
});

it('acknowledges only the same career’s newly committed requested drill plan', () => {
  const base = createArchiveCareer(1000,'sport-stable');
  const short = startHomeProgram(base,'control');
  const focus = startHomeProgram(base,'control',true);
  const coach = startCoach(base,'control');
  expect(confirmedHomeDrillStart(base,short,'home','control')).toBe(true);
  expect(confirmedHomeDrillStart(base,focus,'home','control',true)).toBe(true);
  expect(confirmedHomeDrillStart(base,coach,'coach','control')).toBe(true);
  for (const invalid of [undefined,base,focus,coach,{...short,matchSeq:1},
    {...short,athlete:{...short.athlete,createdAtMs:1001}},
    {...short,development:{...short.development!,home:{...short.development!.home!,remainingMs:0}}}]) {
    expect(confirmedHomeDrillStart(base,invalid,'home','control')).toBe(false);
  }
  expect(confirmedHomeDrillStart(short,short,'home','control')).toBe(false);
  expect(confirmedHomeDrillStart(base,short,'home','power')).toBe(false);
});

it('offers only the quoted primary trainer drill, and never a standalone or busy entry', () => {
  const render = (clubhouse: boolean, disabled: boolean) => renderToStaticMarkup(<IncHomePanel
    clubhouse={clubhouse} disabled={disabled} prop={{inc, cashCents:50_000, act:noop}} state={state}
    ru={false} t={t} reviewTrainerDrill={{axis:'agility', open:noop}} />);
  expect(render(true, false).match(/data-testid="inc2-review-drill-[^"]+"/g)).toEqual(['data-testid="inc2-review-drill-agility"']);
  expect(render(false, false)).not.toContain('inc2-review-drill-');
  expect(render(true, true)).not.toContain('inc2-review-drill-');
});

it('leads the eligible first session with one reachable win and retains title progress and Play', () => {
  const render = (change: Partial<Parameters<typeof WaveX2Home>[0]> = {}) =>
    renderToStaticMarkup(<WaveX2Home state={state} playtest living experience clubhouse ru={false} t={t}
      disabled={false} busyPlay={false} onPlay={noop} onOpenMatchday={noop} onOpenWardrobe={noop}
      onOpenTraining={noop} onUpgradeHome={noop} onCollect={noop} {...change}/>);
  expect(render()).toContain('data-testid="wx-first-win-goal">Win your first set');
  expect(render()).toContain('To unlock title set · 0/2');
  expect(render()).toContain('data-testid="wx-home-play"');
  expect(render({ru:true, t:(_en, ru) => ru})).toContain('Выиграйте первый сет');
  for (const change of [{clubhouse:false}, {intent:null}, {busyPlay:true}, {disabled:true},
    {state:{...state, wins:1, localWins:1}}, {state:{...state, archive:undefined}},
    {state:{...state, draft:{rivalName:'Mia & Leo'} as NonNullable<typeof state.draft>}}]) {
    expect(render(change)).not.toContain('wx-first-win-goal');
  }
});

it('makes the held Live rival reachable without starting a drill, only when an exact return is provided', async () => {
  const signed = {rival:'Rafa & Bea', mode:'live' as const, open:noop};
  const render = (change: Partial<Parameters<typeof HomeDrill>[0]> = {}) => renderToStaticMarkup(<HomeDrill
    state={state} open disabled={false} nextTrainingUx ru={false} t={t} onClose={noop}
    onTrain={noop} onCoach={noop} onToggle={noop} onStop={noop} onOptions={noop} practiceReturn={signed} {...change}/>);
  const html = render();
  expect(html).toContain('data-testid="hd-start"');
  expect(html).toMatch(/data-testid="hd-decline-practice"[^>]*>Skip drill · Rafa &amp; Bea/);
  for (const change of [{practiceReturn:undefined}, {disabled:true}, {open:false},
    {state:startHomeProgram(state,'power')}, {state:{...state,draft:{rivalName:signed.rival} as NonNullable<typeof state.draft>}}])
    expect(render(change)).not.toContain('hd-decline-practice');
  const { readFileSync } = await import('node:fs');
  const view = readFileSync(new URL('./WaveX2CareerView.tsx',import.meta.url),'utf8');
  expect(view).toMatch(/practiceReturn === preparation[\s\S]*?preparedIntent\?\.rivalName === practiceReturn.rival/);
  const sheet = readFileSync(new URL('./HomeDrill.tsx',import.meta.url),'utf8');
  expect(sheet).toMatch(/data-testid="hd-decline-practice"[\s\S]*?ref.current\?\.close\(\);[\s\S]*?practiceReturn.open\(event.detail === 0\);/);
});

it('compares current Home time and credit at the point of choice, without counting permanent rank as base', () => {
  const bought = act(reconcile(wrapCandidate(enableExpandedLedgerOnFreshDelta(state)), 'phase2-200', INC_VERSION_V2),
    {op:'buy',track:'power',count:1}, INC_VERSION_V2)! as IncSave;
  const curve = incCurve(configOf(bought.inc!), bought.inc);
  const completed = (long: boolean) => advanceDevelopment(startHomeProgram(bought.delta,'power',long),
    long ? 300_000 : 60_000,false,curve);
  const rpg = {...freshRpg(), ranks:{...freshRpg().ranks,power:1}};
  const render = (change: Partial<Parameters<typeof HomeDrill>[0]> = {}) => renderToStaticMarkup(<HomeDrill
    state={state} curve={curve} rpg={rpg} comparePrograms nextTrainingUx open disabled={false} ru={false} t={t}
    onClose={noop} onTrain={noop} onCoach={noop} onToggle={noop} onStop={noop} onOptions={noop} {...change}/>);
  const html = render();
  expect(html).toContain('Base · Power 4');
  expect(html).toContain('Development +1');
  expect(html).toMatch(/data-testid="hd-short-quote"[^>]*>\+13 effort · 17 to next base rank/);
  expect(html).toContain(`data-testid="hd-focus-quote">+${homeCredit(bought.delta,'power',true,curve)} effort · Base rank 6`);
  expect(effortProgress(completed(false),'power',curve).effort).toBe(13);
  expect(completed(true).athlete.axes.power).toBe(6);
  const coach = advanceDevelopment(startCoach(bought.delta,'power'),30_000,false,curve);
  expect(effortProgress(coach,'power',curve).effort).toBe(24);
  expect(html).toMatch(/data-testid="hd-coach-quote"[^>]*>\+24 effort · 6 to next base rank/);
  expect(html).toContain('Uses 1 free visit');
  const rtl = render({ru:true,t:(_en, ru) => ru});
  expect(rtl).toContain('База · Сила 4');
  expect(rtl).toContain('Развитие +1');
  const nearCap = {...state,athlete:{...state.athlete,axes:{...state.athlete.axes,power:29}}};
  const almost = creditEffort(nearCap,'power',curve.requirement(29)!-1,curve);
  expect(render({state:almost})).toMatch(/data-testid="hd-short-quote"[^>]*>Base rank 30 \(MAX\) · excess not kept/);
  const noCoach = {...state,development:{...state.development!,appointments:0}};
  expect(render({state:noCoach})).not.toContain('hd-coach-quote');
  for (const change of [{comparePrograms:false},{disabled:true},{state:startHomeProgram(state,'power')},
    {state:{...state,athlete:{...state.athlete,axes:{power:30,agility:30,control:30}}}}]) {
    expect(render(change)).not.toContain('hd-short-quote');
    expect(render(change)).not.toContain('hd-focus-quote');
  }
});

it('surfaces truthful Trainer upgrades affordability, Move ready, and passive income summaries on Clubhouse Home', () => {
  const affordable = renderToStaticMarkup(<IncHomePanel state={state} disabled={false} t={t} ru={false} clubhouse
    prop={{cashCents:50_000, act:noop, inc:{...inc, fans:40}}}/>);
  expect(affordable).toContain('data-testid="inc2-upgrades-status">5 affordable · 0/5');
  expect(affordable).toContain('data-testid="inc2-figures-status">40 fans');

  const broke = renderToStaticMarkup(<IncHomePanel state={state} disabled={false} t={t} ru={false} clubhouse
    prop={{cashCents:0, act:noop, inc}}/>);
  expect(broke).not.toContain('inc2-upgrades-status');
  expect(broke).not.toContain('inc2-figures-status');

  const cap = tierCap(configOf(inc), 0);
  const full = {power:cap, agility:cap, control:cap, endurance:cap, computer:cap};
  const moveReady = renderToStaticMarkup(<IncHomePanel state={state} disabled={false} t={t} ru={false} clubhouse
    prop={{cashCents:100_000_000, act:noop, inc:{...inc, local:full}}}/>);
  expect(moveReady).toContain('data-testid="inc2-upgrades-status">Move ready');

  const drafted = renderToStaticMarkup(<IncHomePanel state={{...state, draft:{rivalName:'Mia & Leo'} as NonNullable<typeof state.draft>}}
    disabled={false} t={t} ru={false} clubhouse prop={{cashCents:50_000, act:noop, inc}}/>);
  expect(drafted).not.toContain('affordable');
});

it('shows exact unspent development points and free Soft Angle readiness on Clubhouse Home', () => {
  const withPoint = {...freshRpg(), xp: 12, sets: 1};
  const pointHtml = renderToStaticMarkup(<WaveX2Home state={state} playtest living experience premium2 clubhouse ru={false} t={t}
    disabled={false} busyPlay={false} onPlay={noop} onOpenMatchday={noop} onOpenWardrobe={noop} onOpenTraining={noop}
    onUpgradeHome={noop} onCollect={noop} athleteDevelopment={{rpg: withPoint, open: noop}}/>);
  expect(pointHtml).toContain('Review 1 development point');
  expect(pointHtml).not.toContain('home-soft-angle-ready');

  const angleReady = {...freshRpg(), xp: 12, sets: 1, ranks: {...freshRpg().ranks, control: 1}};
  const angleHtml = renderToStaticMarkup(<WaveX2Home state={state} playtest living experience premium2 clubhouse ru={false} t={t}
    disabled={false} busyPlay={false} onPlay={noop} onOpenMatchday={noop} onOpenWardrobe={noop} onOpenTraining={noop}
    onUpgradeHome={noop} onCollect={noop} athleteDevelopment={{rpg: angleReady, open: noop}}/>);
  expect(angleHtml).toContain('data-testid="home-soft-angle-ready"');
  expect(angleHtml).not.toContain('Review Soft Angle');
});

it('offers the real Soft Angle review handoff only when learning can be reached', () => {
  const rpg = {...freshRpg(), xp: 12, sets: 1, ranks: {...freshRpg().ranks, control: 1}};
  const base = {state, playtest: true, living: true, experience: true, premium2: true, clubhouse: true,
    ru: false, t, disabled: false, busyPlay: false, onPlay: noop, onOpenMatchday: noop, onOpenWardrobe: noop,
    onOpenTraining: noop, onUpgradeHome: noop, onCollect: noop, athleteDevelopment: {rpg, open: noop, reviewSoftAngle: noop}};
  const render = (props = {}) => renderToStaticMarkup(<WaveX2Home {...base} {...props} />);
  expect(render()).toContain('Review Soft Angle · free to learn');
  expect(render()).not.toContain('Choose a drill');
  for (const props of [
    {clubhouse: false},
    {disabled: true},
    {busyPlay: true},
    {state: {...state, draft: {rivalName: 'Mia & Leo'} as NonNullable<typeof state.draft>}},
    {athleteDevelopment: {...base.athleteDevelopment, rpg: {...rpg, sets: 0}}},
    {athleteDevelopment: {...base.athleteDevelopment, rpg: {...rpg, learnedAngle: true}}},
    {athleteDevelopment: {rpg, open: noop}},
  ]) expect(render(props)).not.toContain('home-review-soft-angle');
  const withPoint = render({athleteDevelopment: {...base.athleteDevelopment, rpg: {...rpg, xp: 25}}});
  expect(withPoint).toContain('home-review-soft-angle');
  expect(withPoint).toContain('home-review-points');
});

it('keeps Play next to the optional, actionable Crown series continuation', () => {
  const crown = { ...state, cleared:4, titles:4 };
  const base = { state:crown,playtest:true,living:true,experience:true,clubhouse:true,
    ru:false,t,disabled:false,busyPlay:false,onPlay:noop,onOpenMatchday:noop,onOpenWardrobe:noop,onOpenTraining:noop,
    onUpgradeHome:noop,onCollect:noop, crownSeriesResume:{round:2 as const,rival:'Bruno & Alba',open:noop} };
  const show = (overrides:Partial<Parameters<typeof WaveX2Home>[0]> = {}) =>
    renderToStaticMarkup(<WaveX2Home {...base} {...overrides} />);
  const marker='data-testid="wx-home-crown-series-resume"';
  const html=show();
  expect(html).toContain('data-testid="wx-home-play"');
  expect(html).toContain(marker);
  expect(html).toContain('Club Series · Round 2 vs Bruno &amp; Alba');
  expect(show({crownSeriesResume:{round:1,rival:'Santi & Clara',open:noop}})).toContain('Club Series · Round 1 vs Santi &amp; Clara');
  expect(show({ru:true,t:(_,ru)=>ru})).toContain('Клубная серия · раунд 2 против Bruno &amp; Alba');
  for (const block of [{disabled:true},{busyPlay:true},{clubhouse:false},{living:false},{crownSeriesResume:undefined},
    {state:{...crown,trialPartner:'partner_sofia'}},
    {state:{...crown,draft:{rivalName:'Bruno & Alba'} as NonNullable<typeof crown.draft>}},
  ]) expect(show(block)).not.toContain(marker);
});

it('reuses the Home development row for one reachable technique, without a second goal panel', () => {
  const rpg = {...freshRpg(), xp:12, sets:1, ranks:{...freshRpg().ranks, agility:1}};
  const base = {state, playtest:true, living:true, experience:true, premium2:true, clubhouse:true,
    ru:false, t, disabled:false, busyPlay:false, onPlay:noop, onOpenMatchday:noop, onOpenWardrobe:noop,
    onOpenTraining:noop, onUpgradeHome:noop, onCollect:noop};
  const render = (props = {}, learned = false, locked = false) => renderToStaticMarkup(<WaveX2Home {...base} {...props}
    athleteDevelopment={{rpg:{...rpg,...(learned ? {learnedNetRush:true as const} : {})}, open:noop,
      reviewNetRush:locked ? undefined : noop, showMastery:!locked}} />);
  expect(render()).toContain('Review Net Rush');
  expect(render()).not.toContain('Choose a drill');
  expect(render({busyPlay:true})).not.toContain('home-review-net-rush');
  expect(render({}, false, true)).not.toContain('home-review-net-rush');
  expect(render({}, true)).toContain('Net Rush mastery 2 · Air rank 3');
  expect(render({}, true)).not.toContain('home-review-net-rush');
  expect(render().match(/data-testid="home-athlete-development"/g)).toHaveLength(1);
});


it('uses the existing loss receipt and honest Control budget for a single Home mastery target', () => {
  const base = {state, playtest:true, living:true, experience:true, premium2:true, clubhouse:true,
    ru:false, t, disabled:false, busyPlay:false, onPlay:noop, onOpenMatchday:noop, onOpenWardrobe:noop,
    onOpenTraining:noop, onUpgradeHome:noop, onCollect:noop};
  const show=(rpg:RpgState,elementTraining=false)=>renderToStaticMarkup(<WaveX2Home {...base}
    athleteDevelopment={{rpg,open:noop,showMastery:true,reviewSoftAngle:noop,elementTraining}}/>);
  const loss=creditSet(freshRpg(),{id:'lost-ordinary-1',won:false});
  expect(loss.xp).toBe(10);
  expect(availableSp(loss)).toBe(1);
  expect(show(loss)).toContain('Review 1 development point');
  expect(show(loss)).not.toContain('home-review-soft-angle');
  const control=allocate(loss,'control');
  expect(show(control)).toContain('Review Soft Angle · free to learn');
  const learned=learnAngle(control);
  expect(availableSp(learned)).toBe(0);
  expect(toggleAngle(learned)).toBe(learned);
  expect(show(learned)).toContain('Soft Angle mastery 2 · Water rank 3');
  expect(show(learned)).not.toContain('home-review-soft-angle');
  const anotherLoss=creditSet(learned,{id:'lost-ordinary-2',won:false});
  expect(availableSp(anotherLoss)).toBe(1);
  expect(toggleAngle(anotherLoss).activeAngle).toBe(true);

  const finishedBudget={...learned,xp:160,ranks:{...learned.ranks,control:3,power:5}};
  expect(show(finishedBudget)).not.toContain('home-next-mastery');
  expect(show(finishedBudget)).toContain('home-athlete-development');
  expect(show(finishedBudget,true)).toContain('Soft Angle mastery 3 · Water rank 5');
  const wastedEffort={...finishedBudget,ranks:{...finishedBudget.ranks,control:2,power:6},effort:{...finishedBudget.effort,control:30}};
  expect(show(wastedEffort,true)).not.toContain('home-next-mastery');
});

it('uses the actual competition continuation in place of an unrelated ordinary ticket',()=>{
  const render=(competition?:React.ReactNode)=>renderToStaticMarkup(<WaveX2Home state={state} playtest living experience premium2 clubhouse ru={false} t={t}
      disabled={false} busyPlay={false} onPlay={noop} onOpenMatchday={noop} onOpenWardrobe={noop} onOpenTraining={noop} onUpgradeHome={noop} onCollect={noop}
      activeCompetition={competition} />);
  const html=render(<button data-testid="ranked-cup-play">Continue final</button>);
  expect(html).toContain('data-testid="ranked-cup-play"');
  expect(html).not.toContain('data-testid="wx-next-ticket"');
  expect(html).not.toContain('data-testid="wx-ticket-rival"');
  expect(render()).toContain('data-testid="wx-next-ticket"');
});
