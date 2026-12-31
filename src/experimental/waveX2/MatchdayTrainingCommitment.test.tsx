import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import { createArchiveCareer } from '../v10g/sportFirst';
import { advanceDevelopment, startHomeProgram } from '../v10c/development';
import { completedDrill } from './drillProgress';
import { freshRpg } from '../../lib/legacies/progression';
import { MatchdayTrainingPayoff } from './MatchdayTrainingCommitment';
import { courtChange } from './trainingChoiceModel';
import { careerWorldUrl } from '../../../scripts/career-world-profile.mjs';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { WaveX2Matchday } from './WaveX2Matchday';
import { nextMatch } from './waveX2Model';
import { CollectionMasteryProvider, earnedRecord } from '../collectionMastery/context';

const raw = createArchiveCareer(1000, 'sport-stable');
const state = { ...raw, athlete: { ...raw.athlete, economy: { ...raw.athlete.economy, ledgerVersion: 2 as const } } };
const noOp = () => {};
function html(saved: typeof state, extra: Partial<Parameters<typeof WaveX2Matchday>[0]> = {}, visual = false) {
  return renderToStaticMarkup(<CollectionMasteryProvider value={visual ? {variant:2,record:earnedRecord('',undefined)} : undefined}><WaveX2Matchday playtest living liveOnly state={saved} intent={nextMatch(saved)}
    plan="balanced" ru={false} t={(en) => en} disabled={false} canPlayLive={false} pending={false}
    onSelectPlan={noOp} onPlay={noOp} onQuick={noOp} onStartLive={noOp} onCanonical={noOp}
    onDiscard={noOp} onRecover={noOp} onStartTour={noOp} onCancelTour={noOp} {...extra} /></CollectionMasteryProvider>);
}

it('shows actual unfinished training on eligible Live and Quick setup without offering another action', () => {
  const saved = startHomeProgram(state,'agility') as typeof state;
  expect(saved.development?.home?.axis).toBe('agility');
  const before = structuredClone(saved);
  const live = html(saved);
  expect(live).toContain('Home drill · Agility ·');
  expect(live).toContain('Set preparation uses saved attributes. Unfinished training is not included.');
  expect(live).toContain('data-testid="wx-play-now"');
  const quick = html({ ...saved, cleared: FRONTIERS.length }, { ru: true, t: (_en,ru) => ru });
  expect(quick).toContain('Домашнее упражнение · Ловкость ·');
  expect(quick).toContain('Незавершённая тренировка не учитывается.');
  expect(quick).toContain('data-testid="wx-play-event"');
  expect(saved).toEqual(before);
});

it('does not turn idle training, invalid or non-V2 routes into invented commitments', () => {
  const saved = startHomeProgram(state,'agility') as typeof state;
  for (const result of [html(state), html(saved,{ intent:null }),html(saved,{liveOnly:false})]) {
    expect(result).not.toContain('data-testid="wx-match-training-commitment"');
  }
});

it('distinguishes manually paused drill from an already prepared set', () => {
  const saved = startHomeProgram(state,'agility') as typeof state;
  const home = saved.development!.home!;
  const paused = { ...saved, development: { ...saved.development!, home: { ...home, paused: true } } };
  expect(html(paused)).toContain('Home drill · Agility · Paused');
  const draft = { ...saved, draft: { plan:'balanced', rivalName:'Mia & Leo' } } as typeof state;
  expect(html(draft)).toContain('This set keeps its prepared attributes.');
  expect(html(draft)).toContain('Paused for match');
});

it('keeps a persisted Earth drill visible on Clubhouse Matchday without changing Play or adding training controls', () => {
  const live = html(state, {clubhouse:true, earthRemainingMs:28_100});
  expect(live).toContain('Endurance drill · 29s');
  expect(live).toContain('Unfinished training is not included.');
  expect(live).toContain('data-testid="wx-play-now"');
  const quick = html({...state, cleared:FRONTIERS.length}, {
    clubhouse:true, earthRemainingMs:28_100, ru:true, t:(_en, ru) => ru,
  });
  expect(quick).toContain('Тренировка выносливости · 29 с');
  expect(quick).toContain('data-testid="wx-play-event"');
  expect(live).not.toContain('data-testid="convergence-earth"');
});

it('reports the saved Earth drill as paused for an existing draft, not finished or credited', () => {
  const draft = { ...state, draft:{plan:'balanced', rivalName:'Mia & Leo'} } as typeof state;
  const live = html(draft, {clubhouse:true, earthRemainingMs:20_000});
  expect(live).toContain('Endurance drill · Paused for match');
  expect(live).toContain('This set keeps its prepared attributes.');
});

it('omits the Earth commitment when disabled, invalid, not positive or outside Clubhouse', () => {
  for (const opts of [
    {clubhouse:false, earthRemainingMs:20_000},
    {clubhouse:true, earthRemainingMs:0},
    {clubhouse:true, earthRemainingMs:20_000, disabled:true},
    {clubhouse:true, earthRemainingMs:20_000, intent:null},
  ]) {
    expect(html(state, opts)).not.toContain('Endurance drill');
  }
});


it('only carries the actual committed rank and reference court improvement into the same normal Live route', () => {
  const running = startHomeProgram(state, 'power', true);
  const ranked = advanceDevelopment(running, 600_000, false) as typeof state;
  const receipt = completedDrill(running, ranked)!;
  expect(receipt.gain).toBeGreaterThan(0);
  const rpg = freshRpg(), rival = nextMatch(ranked)!.rivalName;
  const before = structuredClone(ranked);
  const props = { courtNoir:true, clubhouse:true, premiumProgram:true, rivalMemory:()=> <div>Scout</div>, livePairRpg:rpg,
    recentTraining:{rival,receipt} };
  try {
    vi.stubGlobal('window',{location:careerWorldUrl()});
    const rendered = html(ranked,props);
    expect(rendered).toContain('data-testid="wx-match-training-payoff"');
    expect(rendered).toContain(courtChange(ranked,rpg,'power',-receipt.gain,0));
    expect(rendered).toContain('Trained · Power +');
    expect(rendered.match(/data-testid="wx-play-now"/g)).toHaveLength(1);
    expect(rendered.indexOf('wx-play-now')).toBeLessThan(rendered.indexOf('wx-match-training-payoff'));
    for (const extra of [
      { recentTraining:undefined },
      { recentTraining:{rival:'Wrong pair',receipt} },
      { recentTraining:{rival,receipt:{...receipt,gain:0}} },
      { intent:{...nextMatch(ranked)!,live:false} },
      { disabled:true },
      { pending:true },
      { ru:true, t:(_en:string,ru:string)=>ru },
    ]) expect(html(ranked,{...props,...extra})).not.toContain('wx-match-training-payoff');
    const frozen={...ranked,draft:{plan:'balanced',rivalName:rival}} as typeof state;
    expect(html(frozen,props)).not.toContain('wx-match-training-payoff');
    expect(ranked).toEqual(before);
  } finally { vi.unstubAllGlobals(); }
});

it('suppresses uncredited effort, stale RPG, active work, and unsupported Endurance claims', () => {
  const receipt={axis:'power',gain:1,effort:30} as const;
  const rpg=freshRpg();
  for(const props of [
    {state,rpg,receipt:{...receipt,gain:0}},
    {state,rpg:{...rpg,sets:99},receipt},
    {state:startHomeProgram(state,'control'),rpg,receipt},
    {state,rpg,receipt:{...receipt,axis:'endurance' as const}},
  ]) expect(renderToStaticMarkup(<MatchdayTrainingPayoff {...props}/>)).toBe('');
});

it('keeps ordinary enrolled Home match tools ahead of the title readiness card, without changing the Trial layout', () => {
  const props = {courtNoir:true, clubhouse:true, premiumProgram:true, rivalMemory:()=> <div>Scout</div>,
    livePairRpg:freshRpg(), titleQualification:<div data-testid="test-home-readiness">Title readiness</div>};
  try {
    vi.stubGlobal('window',{location:careerWorldUrl()});
    const enrolled=html({...state,livingEnrolledV1:1},props,true);
    const trial=html(state,props,true);
    const index=(s:string,id:string)=>s.indexOf('data-testid="'+id+'"');
    for(const id of ['wx-play-now','cw-rival-open','cw-prepare-open','test-home-readiness']){
      expect(index(enrolled,id)).toBeGreaterThan(-1);
      expect(index(trial,id)).toBeGreaterThan(-1);
    }
    expect(index(enrolled,'wx-play-now')).toBeLessThan(index(enrolled,'cw-rival-open'));
    expect(index(enrolled,'cw-rival-open')).toBeLessThan(index(enrolled,'test-home-readiness'));
    expect(index(enrolled,'cw-prepare-open')).toBeLessThan(index(enrolled,'test-home-readiness'));
    expect(index(trial,'test-home-readiness')).toBeLessThan(index(trial,'cw-rival-open'));
    expect(enrolled.match(/data-testid="test-home-readiness"/g)).toHaveLength(1);
  } finally { vi.unstubAllGlobals(); }
});
