import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { allocate, creditSet, freshRpg, learnAngle, learnNetRush, toggleAngle, toggleNetRush, type RpgState } from '../../lib/legacies/progression';
import { incExtension } from '../incrementalV02/extension';
import { setupBuilds, CONVERGENCE_SCALE, physicalExecutionOf } from '../livePractice/sportingSetup';
import { DELTA_ARENA_EVENTS, deltaFrontier, deltaTourAllowedPlans, deltaTourFeatured, lockDeltaTactic, prepareDeltaMatch, startDeltaTour } from '../w19/deltaEngine';

import { PracticePoint } from '../livePractice/simulation';
import { CandidateCareer } from '../liveSettlement/candidateCareer';
import { MemoryAuthority } from '../liveSettlement/authority';
import { preparedLiveSetup } from '../liveSettlement/deltaAdapter';
import { LiveMatchRecorder } from '../liveSettlement/record';
import { useContext } from 'react';
import { KitFittingPanel, MatchdayKitFittingScope } from './KitFittingPanel';
import { applyKitFitting, createKitComparison, createKitFitting, nextComparedKit } from './kitFitting';
import { WaveX2Matchday } from './WaveX2Matchday';
import { ordinaryTechniquePreparation } from './ordinaryTechniqueReview';
import { sameOrdinaryLivePreparation } from './rematchPreparation';
import { matchIntent } from './waveX2Model';

const visualPilot = vi.hoisted(() => ({ on: false }));
vi.mock('../premiumVisualPilot/flag', () => ({ usePremiumVisualPilot: () => visualPilot.on }));

const noop = () => undefined;
const tr = (en: string) => en;
const tRu = (_en: string, ru: string) => ru;
const careerStart = 1796800400000;
const control: RpgState = { ...freshRpg(), xp: 20, effort: { power: 0, agility: 0, control: 90, endurance: 90 } };
const createCareer = async () => {
  const authority = new MemoryAuthority();
  const career = new CandidateCareer(authority, true, true, incExtension('phase2-200', 2), true);
  const fresh = await career.open(careerStart);
  return { authority, career, fresh };
};

function render(props: Partial<Parameters<typeof WaveX2Matchday>[0]> & Pick<Parameters<typeof WaveX2Matchday>[0], 'state'>, rpg?: RpgState) {
  // go-to-route production component; React receives the new prop only on the same existing prototype path.
  const candidate = rpg ? { livePairRpg: rpg } : {};
  return renderToStaticMarkup(<WaveX2Matchday playtest living liveOnly disabled={false} pending={false}
    canPlayLive={Boolean(props.state.draft)} plan="net_pressure" ru={false} t={tr}
    formation={{ side:'right', select:noop }}
    onSelectPlan={noop} onPlay={noop} onQuick={noop} onStartLive={noop} onCanonical={noop}
    onDiscard={noop} onRecover={noop} onStartTour={noop} onCancelTour={noop} {...props} {...candidate} />);
}

describe('Live Matchday pair plan', () => {
  it('keeps ordinary tactics and one Play outside optional pilot preparation', async () => {
    const { fresh } = await createCareer();
    const state = fresh.save.delta;
    const intent = matchIntent(state, {kind:'ordinary',name:'Mia & Leo'})!;
    const props = {state,intent,clubhouse:true,premiumProgram:true,
      matchdayKit:<div data-testid="test-earned-kit">Owned kit</div>,
      ru:true,t:tRu};
    expect(render(props)).not.toContain('pv-match-prepare');
    try {
      visualPilot.on = true;
      const html = render(props);
      expect(html).toContain('data-premium-matchday="true"');
      expect(html.indexOf('data-testid="wx-plan-net_pressure"')).toBeLessThan(html.indexOf('data-testid="pv-match-prepare"'));
      expect(html.indexOf('data-testid="test-earned-kit"')).toBeGreaterThan(html.indexOf('data-testid="pv-match-prepare"'));
      expect(html.indexOf('data-testid="wx-first-live-help"')).toBeGreaterThan(html.indexOf('data-testid="pv-match-prepare"'));
      expect(html.indexOf('data-testid="wx-opponent-selector"')).toBeGreaterThan(html.indexOf('data-testid="pv-match-prepare"'));
      expect(html.match(/data-testid="wx-opponent-selector"/g)).toHaveLength(1);
      expect(html).toContain('Соперники, состав и комплект');
      expect(html).toContain('Старайтесь занять позицию у сетки.');
      const titleState = {...state,localWins:3};
      const title = matchIntent(titleState,{kind:'title'});
      expect(title).toBeTruthy();
      const titleHtml = render({...props,state:titleState,intent:title});
      expect(titleHtml).toContain('pv-title-prepare');
      expect(titleHtml.indexOf('data-testid="wx-plan-net_pressure"')).toBeLessThan(titleHtml.indexOf('data-testid="wx-opponent-selector"'));
      expect(titleHtml).toContain('wx-play-now');
      expect(html).toMatch(/<details class="pv-panel pv-disclosure pv-match-prepare" data-testid="pv-match-prepare">/);
      expect(html.match(/data-testid="wx-play-now"/g)).toHaveLength(1);
      expect(html.indexOf('data-testid="wx-play-now"')).toBeGreaterThan(html.indexOf('data-testid="wx-play-actions"'));
      const protectedState = {...state, cleared:4};
      const locked = matchIntent(protectedState,{kind:'cup',event:'glass'});
      expect(render({...props,state:protectedState,intent:locked})).not.toContain('pv-match-prepare');
    } finally { visualPilot.on = false; }
  });

  it('finds closed optional first-set help in the match header before preparation without duplicating Play', async () => {
    const { fresh, authority } = await createCareer();
    const state = fresh.save.delta;
    const intent = matchIntent(state, { kind:'ordinary', name:'Mia & Leo' })!;
    const onPlay = vi.fn();
    const props = { state, intent, clubhouse:true, premiumProgram:true, canPauseAndLeave:true, onPlay,
      nextSetLedger:<div data-testid="advanced-preparation">Detailed advanced preparation</div> };
    const marker = 'data-testid="wx-first-live-help"';
    const html = render(props);
    expect(html).toContain(marker);
    expect(html).toMatch(/<details[^>]*data-testid="wx-first-live-help"[^>]*>/);
    expect(html).not.toMatch(/<details[^>]*data-testid="wx-first-live-help"[^>]*open/);
    expect(html.match(/data-testid="wx-play-now"/g)).toHaveLength(1);
    expect(html).toMatch(/data-testid="wx-match-program"(?:(?!<\/header>)[\s\S])*data-testid="wx-first-live-help"/);
    expect(html.indexOf(marker)).toBeLessThan(html.indexOf('data-testid="wx-plan-balanced"'));
    expect(html.indexOf('data-testid="advanced-preparation"')).toBeGreaterThan(html.indexOf(marker));
    expect(html).toContain('New to Live? Quick guide');
    expect(render({ ...props, ru:true, t:tRu })).toContain('Первый сет на корте?');
    expect(render({ ...props, state:{ ...state, matchSeq:1 } })).not.toContain(marker);
    expect(render({ ...props, state:prepareDeltaMatch(state,false,'balanced') })).not.toContain(marker);
    expect(render({ ...props, intent:{ ...intent, live:false } })).not.toContain(marker);
    expect(render({ ...props, intent:{ ...intent, champion:true } })).not.toContain(marker);
    expect(render({ ...props, pending:true })).not.toContain(marker);
    expect(render({ ...props, disabled:true })).not.toContain(marker);
    expect(onPlay).not.toHaveBeenCalled();
    expect(await authority.read(fresh.row.careerId)).toEqual(fresh.row);
  });

  it('keeps Closed Alpha scouting optional without changing Play or the sporting read', async () => {
    const {fresh, authority} = await createCareer();
    const state = fresh.save.delta;
    const intent = matchIntent(state, {kind:'ordinary', name:'Mia & Leo'})!;
    const props = {state, intent, clubhouse:true, premiumProgram:true};
    expect(render(props, control)).not.toContain('wx-tactic-details');
    try {
      vi.stubGlobal('window', {location:{pathname:'/playtest', hostname:'127.0.0.1', search:'?closedAlpha1=1&world7=1&career8=1'}});
      const alpha = render(props, control);
      expect(alpha).toMatch(/<details class="alpha-matchup-details" data-testid="wx-tactic-details">/);
      expect(alpha).toContain('wx-live-matchup-read');
      expect(alpha.match(/data-testid="wx-play-now"/g)).toHaveLength(1);
      expect(render({...props, t:tRu, ru:true}, control)).toContain('Разбор пары и тактики');
      expect(render({...props, intent:{...intent, champion:true}}, control)).not.toContain('wx-tactic-details');
    } finally { vi.unstubAllGlobals(); }
    expect(await authority.read(fresh.row.careerId)).toEqual(fresh.row);
  });

  it('applies the cosmetic identity to Alex only without changing the prepared opponent or launch action', async () => {
    const {fresh,authority}=await createCareer();
    const state=fresh.save.delta;
    const props={state,intent:matchIntent(state,{kind:'ordinary',name:'Mia & Leo'}),clubhouse:true,premiumProgram:true};
    const view=render({...props,athleteDisplayName:'<Elmar>',athleteKitColor:'sunset'});
    expect(view).toContain('wx-matchday-athlete-name">&lt;Elmar&gt;');
    expect(view).toContain('data-athlete-kit-color="sunset"');
    expect(view).toContain('wx-selected-rival-name">Mia &amp; Leo');
    expect(view).toContain('data-testid="wx-play-now"');
    expect(await authority.read(fresh.row.careerId)).toEqual(fresh.row);
  });

  it('keeps the goal opponent an explicit ordinary setup choice without changing Play, title or saved set', async () => {
    const {fresh, authority} = await createCareer();
    const state = fresh.save.delta;
    const choose=vi.fn();
    const clubGoalChoice={rival:'Nora & Sam', select:choose};
    const props={state, intent:matchIntent(state,{kind:'ordinary',name:'Mia & Leo'}),
      clubhouse:true, premiumProgram:true, clubGoalChoice};
    const marker='data-testid="wx-matchday-club-goal-choice"';
    const html=render(props);
    expect(html).toContain(marker);
    expect(html).toContain('Club goal: prepare vs Nora &amp; Sam');
    expect(html).toContain('data-testid="wx-play-now"');
    expect(render({...props,pending:true})).not.toContain(marker);
    expect(render({...props,intent:{...props.intent!, champion:true}})).not.toContain(marker);
    expect(render({...props,state:prepareDeltaMatch(state,false,'balanced')})).not.toContain(marker);
    expect(choose).not.toHaveBeenCalled();
    expect(await authority.read(fresh.row.careerId)).toEqual(fresh.row);
  });

  it('prioritizes checked ordinary Crown Live while keeping Quick and all other routes intact', async () => {
    const { fresh, authority } = await createCareer();
    const state = { ...fresh.save.delta, cleared: 4, titles: 4, localWins: 0 };
    const ordinary = matchIntent(state, { kind: 'ordinary', name: 'Bruno & Alba' })!;
    const intent = { ...ordinary, postCrownOrdinaryLive: true as const };
    const props = { state, intent, clubhouse: true, premiumProgram: true, integratedSporting: true };
    const live = 'data-testid="wx-post-crown-live"';
    const html = render(props);
    expect(html).toContain(live);
    expect(html).toContain('Play Live set');
    const quick = 'data-testid="wx-play-event"';
    expect(html).toContain(quick);
    expect(html.indexOf(live)).toBeLessThan(html.indexOf(quick));
    expect(html).toMatch(/<button[^>]*class="x2-cta is-block"[^>]*data-testid="wx-post-crown-live"/);
    expect(html).toMatch(/<button[^>]*class="x2-btn is-quiet"[^>]*data-testid="wx-play-event"/);
    expect(render({...props,intent:ordinary})).toMatch(/<button[^>]*class="x2-cta is-block"[^>]*data-testid="wx-play-event"/);
    expect(html).toContain('A win in either mode counts toward Arena qualification.');
    expect(html).toMatch(/data-testid="wx-side-right"[^>]*aria-pressed="true"/);
    const liveButton = html.match(/data-testid="wx-post-crown-live"[^>]*>(.*?)<\/button>/)?.[1];
    const quickButton = html.match(/data-testid="wx-play-event"[^>]*>(.*?)<\/button>/)?.[1];
    expect(liveButton).toContain('Receive right');
    expect(quickButton).not.toContain('Receive');
    expect(render({ ...props, ru:true, t:tRu, formation:{side:'left', select:noop} })).toContain('Приём слева');
    expect(render({ ...props, formation:undefined })).not.toContain('data-testid="wx-side-right"');
    expect(render({ ...props, intent:ordinary })).not.toContain('data-testid="wx-side-right"');
    expect(render({ ...props, intent:{...intent,champion:true} })).not.toContain('data-testid="wx-side-right"');
    expect(render({ ...props, pending: true })).toMatch(/data-testid="wx-post-crown-live"[^>]*disabled/);
    expect(render({ ...props, intent: ordinary })).not.toContain(live);
    expect(render({ ...props, intent: { ...intent, champion: true } })).not.toContain(live);
    expect(render({ ...props, intent: { ...intent, arenaEvent: 'glass' } })).not.toContain(live);
    expect(render({ ...props, state: { ...state, trialPartner: 'partner_sofia' } })).not.toContain(live);
    expect(render({ ...props, state: prepareDeltaMatch(state, false, 'balanced', undefined, false, 'Bruno & Alba') })).not.toContain(live);
    expect(await authority.read(fresh.row.careerId)).toEqual(fresh.row);
  });

  it('exposes deliberate save and restore only on fresh editable Matchday', async () => {
    const { fresh, authority } = await createCareer();
    const state = fresh.save.delta;
    const props = {state, intent:matchIntent(state,{kind:'ordinary',name:'Nora & Sam'}),
      clubhouse:true,premiumProgram:true};
    const save=vi.fn(), select=vi.fn();
    const standaloneControls={save,restore:{rival:'Mia & Leo',select}};
    const html=render({...props,standaloneControls},control);
    expect(html).toContain('wx-standalone-save');
    expect(html).toContain('Restore vs Mia &amp; Leo');
    expect(render({...props,standaloneControls,pending:true},control)).not.toContain('wx-standalone-save');
    expect(render({...props,standaloneControls,state:prepareDeltaMatch(state,false,'balanced')},control)).not.toContain('wx-standalone-save');
    expect(save).not.toHaveBeenCalled();
    expect(select).not.toHaveBeenCalled();
    expect(await authority.read(fresh.row.careerId)).toEqual(fresh.row);
  });

  it('restores an ordinary Live bookmark explicitly from a neutral title-ready Crown landing', async () => {
    const {fresh,authority} = await createCareer();
    const state = {...fresh.save.delta,cleared:4,titles:4,localWins:3};
    const select=vi.fn();
    const card={lateLive:true,neutralRestore:true,restore:{rival:'Santi & Clara',select}};
    const props={state,clubhouse:true,premiumProgram:true,integratedSporting:true,
      intent:matchIntent(state,undefined,true),standaloneControls:card};
    expect(props.intent?.champion).toBe(true);
    const html=render(props,control);
    expect(html).toContain('Saved ordinary Live plan');
    expect(html).toContain('Restore Live plan vs Santi &amp; Clara');
    expect(html).not.toContain('wx-standalone-save');
    expect(render({...props,standaloneControls:{...card,neutralRestore:false}},control)).not.toContain('wx-standalone-restore');
    expect(render({...props,disabled:true},control)).not.toContain('wx-standalone-restore');
    expect(render({...props,intent:{...props.intent!,arenaEvent:'glass'}},control)).not.toContain('wx-standalone-restore');
    expect(select).not.toHaveBeenCalled();
    expect(await authority.read(fresh.row.careerId)).toEqual(fresh.row);
  });

  it('offers the training detour only for fresh editable ordinary Live preparation', async () => {
    const { fresh, authority } = await createCareer();
    const state = fresh.save.delta;
    const onReviewTraining = vi.fn();
    const props = {state, intent:matchIntent(state,{kind:'ordinary',name:'Nora & Sam'}),
      clubhouse:true,premiumProgram:true};
    const marker = 'data-testid="wx-matchday-review-training"';
    expect(render({...props,onReviewTraining},control)).toContain(marker);
    expect(render(props,control)).not.toContain(marker);
    expect(render({...props,onReviewTraining,pending:true},control)).not.toContain(marker);
    expect(render({...props,onReviewTraining,intent:{...props.intent!,champion:true}},control)).not.toContain(marker);
    expect(render({...props,onReviewTraining,state:prepareDeltaMatch(state,false,'balanced')},control)).not.toContain(marker);
    expect(onReviewTraining).not.toHaveBeenCalled();
    expect(await authority.read(fresh.row.careerId)).toEqual(fresh.row);
  });

  it('mounts owned gear fitting inside ordinary Live setup, not on legacy, frozen or title routes', async () => {
    const { fresh, authority } = await createCareer();
    const state = fresh.save.delta;
    const props = {state, intent:matchIntent(state,{kind:'ordinary',name:'Nora & Sam'}),
      clubhouse:true,premiumProgram:true};
    const payload = <details><summary>Owned fitting</summary></details>;
    const marker = 'data-testid="wx-matchday-kit"';
    expect(render({...props,matchdayKit:payload},control)).toContain(marker);
    expect(render(props,control)).not.toContain(marker);
    expect(render({...props,matchdayKit:payload,intent:{...props.intent!, champion:true}},control)).not.toContain(marker);
    expect(render({...props,matchdayKit:payload,state:prepareDeltaMatch(state,false,'balanced')},control)).not.toContain(marker);
    expect(await authority.read(fresh.row.careerId)).toEqual(fresh.row);
  });

  it('fits and reverses a single owned racket change without losing Matchday setup', async () => {
    const {fresh,authority} = await createCareer();
    const base = fresh.save.delta;
    // Component and preparation fixture only: no award, purchase, or match.
    const worn = '1:racket:common';
    const alternate = '1:racket:rare';
    const state = {...base,archive:{...base.archive!,owned:[worn,alternate],equipped:{racket:worn}}} as typeof base;
    const rival = 'Mia & Leo';
    const select = vi.fn();
    const confirm = vi.fn(async () => true);
    const payload = <KitFittingPanel state={state} disabled={false} ru={false} t={tr} confirm={confirm} />;
    const intent = matchIntent(state,{kind:'ordinary',name:rival})!;
    const props = {state,intent,matchdayKit:payload,clubhouse:true,premiumProgram:true,formation:{side:'right' as const,select}};
    const marker='data-testid="wx-kit-fit-racket"';
    expect(render(props,control)).toContain(marker);
    expect(render(props,control)).toContain('Compare owned rackets');
    expect(render(props,control)).toMatch(/data-testid="wx-side-right"[^>]*aria-pressed="true"/);
    expect(renderToStaticMarkup(payload)).not.toContain(marker);
    expect(render({...props,intent:{...intent,champion:true}},control)).not.toContain(marker);
    const fitting = createKitFitting(state,{racket:alternate})!;
    const pair = createKitComparison(state,fitting)!;
    const fitted = applyKitFitting(state,fitting);
    const prepared = prepareDeltaMatch(fitted,false,'net_pressure',undefined,false,rival);
    expect(prepared.draft).toMatchObject({rivalName:rival,archiveLoadout:{racket:alternate}});
    expect(render({...props,state:prepared},control)).not.toContain(marker);
    expect(applyKitFitting(fitted,nextComparedKit(fitted,pair)!.fitting).archive?.equipped.racket).toBe(worn);
    expect(fitted).toEqual({...state,archive:{...state.archive,revision:state.archive!.revision+1,equipped:{racket:alternate}}});
    expect(confirm).not.toHaveBeenCalled();
    expect(select).not.toHaveBeenCalled();
    expect(await authority.read(fresh.row.careerId)).toEqual(fresh.row);
  });

  it('allows first owned gear and a single non-racket swap directly on editable ordinary Matchday',async()=>{
    const {fresh,authority}=await createCareer();
    const base=fresh.save.delta,rival='Mia & Leo';
    const verify=(state:typeof base,slot:'racket'|'shoes',expected:string)=>{
      const confirm=vi.fn(async()=>true);
      const payload=<KitFittingPanel state={state} disabled={false} ru={false} t={tr} confirm={confirm}/>;
      const props={state,intent:matchIntent(state,{kind:'ordinary',name:rival})!,matchdayKit:payload,
        clubhouse:true,premiumProgram:true};
      const html=render(props,control);
      const marker=`data-testid="wx-kit-fit-${slot}"`;
      expect(html).toContain(marker);
      expect(html).toContain('Fit owned gear');
      expect(html).toContain(expected);
      expect(renderToStaticMarkup(payload)).not.toContain(marker);
      expect(render({...props,state:{...state,draft:{} as NonNullable<typeof state.draft>}},control)).not.toContain(marker);
      expect(confirm).not.toHaveBeenCalled();
    };
    // Pure model fixture: no unlock, settlement, claim or spend.
    const first = {...base,archive:{...base.archive!,owned:['1:racket:common' as const],equipped:{}}};
    verify(first,'racket','Keep starter');
    const firstFit=createKitFitting(first,{racket:'1:racket:common'})!;
    expect(createKitComparison(first,firstFit)).toBeUndefined(); // Starting empty is not a reversible owned item.
    const fitted=applyKitFitting(first,firstFit);
    expect(fitted).toEqual({...first,archive:{...first.archive,equipped:{racket:'1:racket:common'},revision:first.archive.revision+1}});
    const shoes={...base,archive:{...base.archive!,owned:['1:shoes:common','1:shoes:rare'] as ('1:shoes:common'|'1:shoes:rare')[],
      equipped:{shoes:'1:shoes:common' as const}}};
    verify(shoes,'shoes','Keep:');
    const shoesFit=createKitFitting(shoes,{shoes:'1:shoes:rare'})!;
    const comparison=createKitComparison(shoes,shoesFit)!;
    const swapped=applyKitFitting(shoes,shoesFit);
    expect(applyKitFitting(swapped,nextComparedKit(swapped,comparison)!.fitting).archive?.equipped).toEqual(shoes.archive.equipped);
    expect(await authority.read(fresh.row.careerId)).toEqual(fresh.row);
  });

  it('only adds owned-kit practice inside the existing own-warmup opt-in', async () => {
    const {fresh} = await createCareer();
    const base = fresh.save.delta;
    const state = {...base,cleared:1,matchSeq:1};
    const intent = matchIntent(state,{kind:'ordinary',name:'Lina & Hugo'})!;
    function Probe() {
      const scope = useContext(MatchdayKitFittingScope);
      return <span data-test-warmup={scope?.warmup ? 'enabled' : 'off'} />;
    }
    const props = {state,intent,matchdayKit:<Probe/>,clubhouse:true,premiumProgram:true};
    try {
      for (const search of ['', '?ownWarmup1=1&ownWarmup1=1','?ownWarmup1=1&proof=1',
        '?ownWarmup1=1&offline=1','?ownWarmup1=1&mode=set']) {
        vi.stubGlobal('location',{search});
        expect(render(props,control)).toContain('data-test-warmup="off"');
      }
      vi.stubGlobal('location',{search:'?ownWarmup1=1'});
      expect(render(props,control)).toContain('data-test-warmup="enabled"');
    } finally { vi.unstubAllGlobals(); }
  });

  it('offers two deliberate detached roles for the actual selected Mateo only', async () => {
    const { fresh,authority } = await createCareer();
    const base = fresh.save.delta;
    // Component projection only; no asserted earned receipt or qualification.
    const state={...base,cleared:1,matchSeq:1,archive:{...base.archive!,owned:['1:racket:rare' as const],
      equipped:{racket:'1:racket:rare' as const}}};
    const props={state,intent:matchIntent(state,{kind:'ordinary',name:'Lina & Hugo'}),clubhouse:true,premiumProgram:true};
    const rpg={...control,sets:1};
    try {
      for (const search of ['', '?partnerWarmup1=0','?partnerWarmup1=1&partnerWarmup1=1',
        '?partnerWarmup1=1&offline=1','?partnerWarmup1=1&proof=1']) {
        vi.stubGlobal('location',{search});
        expect(render(props,rpg)).not.toContain('wx-partner-warmup-return');
      }
      vi.stubGlobal('location',{search:'?partnerWarmup1=1'});
      const html=render(props,rpg);
      expect(html).toContain('wx-partner-warmup-return');
      expect(html).toContain('wx-partner-warmup-cover');
      expect(html).not.toContain('wx-own-warmup-dialog');
      expect(render({...props,state:{...state,trialPartner:'partner_sofia'}},rpg)).not.toContain('wx-partner-warmup-return');
      expect(render({...props,state:{...state,athlete:{...state.athlete,selectedPartnerId:'partner_sofia'}}},rpg))
        .not.toContain('wx-partner-warmup-return');
      expect(render({...props,disabled:true},rpg)).not.toContain('wx-partner-warmup-return');
      expect(render({...props,pending:true},rpg)).not.toContain('wx-partner-warmup-return');
    } finally { vi.unstubAllGlobals(); }
    expect(await authority.read(fresh.row.careerId)).toEqual(fresh.row);
  });
  it('opens the existing glass rehearsal inside the same unstarted ordinary matchup only after the read-only visit', async () => {
    const {fresh}=await createCareer();
    const state=fresh.save.delta;
    const props={state,intent:matchIntent(state,{kind:'ordinary',name:'Nora & Sam'}),clubhouse:true,premiumProgram:true};
    const guided=render({...props,academyPractice:true,academyRematchCue:true},control);
    expect(guided).toMatch(/<details[^>]* open=""[^>]*data-testid="wx-optional-shot-rehearsal"/);
    expect(guided).toContain('wx-academy-rematch-cue');
    expect(guided).toContain('wx-glass-academy-link');
    expect(guided).toContain('Nora &amp; Sam');
    expect(render({...props,academyPractice:false,academyRematchCue:true},control)).not.toContain('wx-academy-rematch-cue');
    expect(render({...props,academyPractice:true,academyRematchCue:true,pending:true},control)).not.toContain('wx-academy-rematch-cue');
    expect(render({...props,academyPractice:true,academyRematchCue:true,intent:matchIntent(state,{kind:'title'})},control))
      .not.toContain('wx-academy-rematch-cue');
  });
  it('opens only the optional glass Academy without transporting career or save data', async () => {
    const { fresh } = await createCareer();
    const state = fresh.save.delta;
    const props = {state, intent:matchIntent(state, {kind:'ordinary', name:'Nora & Sam'}), clubhouse:true, premiumProgram:true};
    const link = (render({...props, academyPractice:true}, control).match(/<a href="([^"]+)" target="_blank" rel="noopener noreferrer" data-testid="wx-glass-academy-link"/) ?? [])[1];
    expect(link).toBeDefined();
    const [path, query] = link!.replaceAll('&amp;', '&').split('?');
    expect(path).toBe('/practice/live');
    expect(Object.fromEntries(new URLSearchParams(query))).toEqual({
      wave3:'physical-v1', setup:'intermediate', capability:'2', mode:'scenario', rehearsal:'glass', lang:'en', academy1:'1',
    });
    expect(render({...props, academyPractice:false}, control)).not.toContain('wx-glass-academy-link');
    expect(render({...props, academyPractice:true, pending:true}, control)).not.toContain('wx-glass-academy-link');
    expect(render({...props, academyPractice:true, intent:matchIntent(state, {kind:'title'})}, control)).not.toContain('wx-glass-academy-link');
  });

  it('can open each unrewarded warm-up separately without carrying match or save authority', async () => {
    const { career, authority, fresh } = await createCareer();
    const state = fresh.save.delta;
    const intent = matchIntent(state, {kind:'ordinary', name:'Nora & Sam'});
    const props = {state, intent, clubhouse:true, premiumProgram:true};
    const marker = 'data-testid="wx-optional-shot-rehearsal"';
    for (const [lang, t] of [['en', tr], ['ru', tRu]] as const) {
      const html = render({...props, ru:lang === 'ru', t}, control);
      expect(html).toContain(marker);
      const drillLinks = [...html.matchAll(/<a [^>]*href="([^"]*rehearsal=[^"]*)"[^>]*>/g)];
      expect(drillLinks).toHaveLength(3);
      for (const [index, drill] of ['volley', 'glass', 'overhead'].entries()) {
        const link = drillLinks[index]!;
        const [path, query] = link[1]!.replaceAll('&amp;', '&').split('?');
        expect(path).toBe('/practice/live');
        expect(Object.fromEntries(new URLSearchParams(query))).toEqual({
          wave3:'physical-v1', setup:'intermediate', capability:'2', mode:'scenario', rehearsal:drill, lang,
        });
        expect(link[0]).toContain('target="_blank"');
        expect(link[0]).toContain('rel="noopener noreferrer"');
      }
    }
    for (const alternate of [
      {clubhouse:false}, {premiumProgram:false}, {pending:true}, {disabled:true}, {earthRemainingMs:1000}, {intent:null},
      {intent:matchIntent(state, {kind:'title'})}, {intent:{...intent!,live:false}},
    ]) expect(render({...props,...alternate},control)).not.toContain(marker);
    try {
      for (const pin of ['offline', 'localoffline']) {
        vi.stubGlobal('location', {search:`?complete=1&${pin}=1234567890abcdef`});
        expect(render(props, control)).not.toContain(marker);
      }
    } finally { vi.unstubAllGlobals(); }
    expect(await authority.read(fresh.row.careerId)).toEqual(fresh.row);
    expect(await career.write(fresh, {type:'prepare',args:[false,'balanced',undefined,false,'Nora & Sam']})).toBe('applied');
    const draft = (await career.open()).save.delta;
    expect(render({...props,state:draft},control)).not.toContain(marker);
  });

  it('uses the original Municipal study only on Clubhouse and keeps the Wave X fallback unflagged', async () => {
    const { fresh } = await createCareer();
    expect(render({state:fresh.save.delta, clubhouse:true})).toContain('municipal-club-original-study.svg');
    const off = render({state:fresh.save.delta, clubhouse:false});
    expect(off).not.toContain('municipal-club-original-study.svg');
    expect(off).toContain('/assets/wave-x/matchday-backdrop.webp');
    expect(off).not.toContain('--x2-match-underlay');
  });

  it('groups the real venue and selected pairs before actions only for a known Clubhouse club', async () => {
    const { authority, fresh } = await createCareer();
    const state = fresh.save.delta;
    const intent = matchIntent(state, {kind:'ordinary', name:'Nora & Sam'});
    const props = {state, intent, clubhouse:true, premiumProgram:true};
    for (const [ru, t] of [[false, tr], [true, tRu]] as const) {
      const markup = render({...props, ru, t});
      expect(markup).toContain('--x2-match-underlay:url(/assets/wave-x/matchday-backdrop.webp)');
      const program = markup.indexOf('data-testid="wx-venue-program"');
      const heading = markup.indexOf('data-testid="wx-format-title"');
      const pairs = markup.indexOf('data-testid="wx-vs-stage"');
      const opponentControls = markup.indexOf('data-testid="wx-opponent-selector"');
      expect(program).toBeGreaterThan(0);
      expect(heading).toBeGreaterThan(program);
      expect(pairs).toBeGreaterThan(heading);
      expect(opponentControls).toBeGreaterThan(pairs);
      expect(markup).toContain('data-testid="wx-selected-rival-name">Nora &amp; Sam');
      expect(markup.match(/data-testid="wx-play-now"/g)).toHaveLength(1);
    }
    for (const outside of [
      render({...props, clubhouse:false}), render({...props, premiumProgram:false}),
      render({...props, intent:null}), render({...props, state:{...state, cleared:4}}),
    ]) expect(outside).not.toContain('data-testid="wx-venue-program"');
    expect(await authority.read(fresh.row.careerId)).toEqual(fresh.row);
  });

  it('relates actual selected plan and named rival to the unlocked athlete and partner strengths, without a recommendation', async () => {
    const { authority, fresh } = await createCareer();
    const state = fresh.save.delta;
    const stored = await authority.read(fresh.row.careerId);
    expect(stored).toEqual(fresh.row);
    const intent = matchIntent(state, { kind:'ordinary', name:'Nora & Sam' });
    expect(intent?.rivalName).toBe('Nora & Sam');
    const html = render({ state, intent }, control);
    expect(html).toContain('data-testid="wx-live-pair-style"');
    expect(html).toContain('Nora &amp; Sam tend to set up deeper');
    expect(html).toContain('Your pair tends to position closer to the net');
    expect(html).toContain('data-testid="wx-live-pair-strengths"');
    expect(html).toContain('You: placement');
    expect(html).toContain('Mateo Vega: attacking pace');
    expect(html).not.toContain('Endurance');
    expect(html).not.toContain('guaranteed');
    expect(render({state,intent}, { ...control, effort:{...control.effort,endurance:0} })).toBe(html);
    expect(await authority.read(fresh.row.careerId)).toEqual(stored);
  });

  it('gives each selected approach a concrete rally read against the same named opponent without affecting Quick', async () => {
    const { authority, fresh } = await createCareer();
    const state = fresh.save.delta;
    const intent = matchIntent(state, { kind:'ordinary', name:'Nora & Sam' });
    const props = { state, intent, clubhouse:true };
    const net = render({ ...props, plan:'net_pressure' }, control);
    expect(net).toContain('Watch the first lob:');
    expect(net).toContain('Mateo Vega: attacking pace');
    expect(net).toContain('Nora &amp; Sam tend to set up deeper');
    const defense = render({ ...props, plan:'patient_defense' }, control);
    expect(defense).toContain('Both pairs tend to play deeper.');
    expect(defense).not.toContain('Watch the first lob:');
    expect(render({ ...props, ru:true, t:tRu }, control)).toContain('Следите за первой свечой');
    expect(render({ ...props, intent:{ ...intent!, live:false } }, control)).not.toContain('wx-live-matchup-read');
    expect(render({ ...props, clubhouse:false }, control)).not.toContain('wx-live-matchup-read');
    expect(await authority.read(fresh.row.careerId)).toEqual(fresh.row);
  });

  it('offers the equipped Soft Angle shot choice only before an eligible Live set', async () => {
    const { career, fresh } = await createCareer();
    const state = fresh.save.delta;
    const intent = matchIntent(state, { kind:'ordinary', name:'Nora & Sam' });
    const equipped = { ...control, sets:1, learnedAngle:true, activeAngle:true };
    const marker = 'data-testid="wx-live-soft-angle"';
    expect(render({state,intent},equipped)).toContain(marker);
    expect(render({state,intent,ru:true,t:tRu},equipped)).toContain('короткий диагональный удар с лёта');
    expect(render({state,intent},{...equipped,activeAngle:false})).not.toContain(marker);
    expect(render({state,intent},{...equipped,sets:0})).not.toContain(marker);
    expect(render({state,intent:{...intent!,live:false}},equipped)).not.toContain(marker);
    expect(render({state,intent,pending:true},equipped)).not.toContain(marker);
    expect(await career.write(fresh, {type:'prepare',args:[false,'balanced',undefined,false,'Nora & Sam']})).toBe('applied');
    const draft = (await career.open()).save.delta;
    expect(preparedLiveSetup(draft,equipped)?.progression?.angle).toBe(true);
    expect(render({state:draft},equipped)).not.toContain(marker);
  });

  it('lets Clubhouse inspect the named worn racket and the legal technique without adding a play action', async () => {
    const { career, fresh } = await createCareer();
    const raw = fresh.save.delta;
    const state = { ...raw, archive: { ...raw.archive!, equipped:{racket:'1:racket:rare' as const} } };
    const intent = matchIntent(state, { kind:'ordinary', name:'Nora & Sam' });
    const equipped = { ...control, sets:1, learnedAngle:true, activeAngle:true };
    const props = { state, intent, clubhouse:true };
    const html = render(props,equipped);
    expect(html).toContain('My Live setup');
    expect(html).toContain('Items worn for this setup');
    expect(html).toContain('data-slot="racket" data-model="1:racket:rare"');
    expect(html).toContain('/assets/wave-x3/equipment/equip-backyard-racket.webp');
    expect(html).toContain('look for a short cross-court volley near the net');
    expect(render({...props, ru:true, t:tRu},equipped)).toContain('Надетые предметы для этого сета');
    expect(render(props,{ ...equipped, activeAngle:false })).not.toContain('wx-live-soft-angle');
    expect(render({...props,intent:{...intent!,live:false}},equipped)).not.toContain('wx-live-kit');
    expect(render({...props,pending:true},equipped)).not.toContain('wx-live-kit');
    expect(await career.write(fresh, {type:'prepare',args:[false,'balanced',undefined,false,'Nora & Sam']})).toBe('applied');
    expect(render({state:(await career.open()).save.delta,clubhouse:true},equipped)).not.toContain('wx-live-kit');
  });

  it('compares the latest recorded Quick loss with the chosen Live tactic only for the same pairs', async () => {
    const { fresh } = await createCareer();
    const base = fresh.save.delta;
    const intent = matchIntent(base, {kind:'ordinary',name:'Nora & Sam'})!;
    const props = {clubhouse:true, intent, latestSetCredit:'quick:2'};
    const match = {
      seed: base.athlete.createdAtMs + ':delta:2', sportingEngine:'causal_v4',
      opponentName: intent.rivalName, partnerName:'Mateo Vega', winner:'opponent_pair',
      plan:'balanced', tacticalShift:'patient_defense',
      finalScore:{gamesPlayer:2,gamesOpponent:4,setsWonPlayer:0,setsWonOpponent:1},
    } as const;
    // Rendering fixture only: does not represent an earned outcome.
    const state = {...base,matchSeq:2,last:{match,champion:false,cashCents:20}} as typeof base;
    const shown = (plan:'net_pressure'|'patient_defense', other = state) => render({...props,state:other,plan},control);
    expect(shown('net_pressure')).toContain('Last Quick set: lost 2–4 · Defend. This Live plan is different.');
    expect(shown('patient_defense')).toContain('Last Quick set: lost 2–4 · Defend. Same plan, now in Live.');
    expect(render({...props,state,ru:true,t:tRu},control)).toContain('Последний быстрый сет: поражение 2–4');
    for (const rejected of [
      {...state,matchSeq:3},
      {...state,last:{...state.last!,champion:true}},
      {...state,last:{...state.last!,match:{...state.last!.match,partnerName:'Someone else'}}},
      {...state,last:{...state.last!,match:{...state.last!.match,opponentName:'Mia & Leo'}}},
    ]) expect(shown('net_pressure',rejected)).not.toContain('wx-live-quick-recall');
    expect(render({...props,state,intent:{...intent,live:false}},control)).not.toContain('wx-live-quick-recall');
    for (const latestSetCredit of [undefined, 'quick:1', 'live-match-2']) {
      expect(render({...props,state,latestSetCredit},control)).not.toContain('wx-live-quick-recall');
    }
  });

  it('updates both sides of the same plan without adding another action or changing serve rotation', async () => {
    const { fresh } = await createCareer();
    const state = fresh.save.delta;
    const intent = matchIntent(state, { kind:'ordinary', name:'Mia & Leo' });
    const left = render({ state, intent, plan:'patient_defense', formation:{ side:'left', select:noop } }, control);
    expect(left).toContain('You on the left, Mateo Vega on the right');
    expect(left).toContain('Serve rotation stays the same');
    expect(left).toContain('Your pair tends to cover from deeper');
    expect(left).toContain('Mia &amp; Leo adjust their depth');
    const right = render({ state, intent, ru:true, t:tRu }, control);
    expect(right).toContain('Приём и возврат на позицию');
    expect(right).toContain('Вы справа, Mateo Vega слева');
    expect(right).toContain('Порядок подачи не меняется');
    expect(right).toContain('Вы: точность ударов');
  });

  it('keeps the chosen Live preparation in place while the court is opening', async () => {
    const { fresh } = await createCareer();
    const state = fresh.save.delta;
    const intent = matchIntent(state, {kind:'ordinary',name:'Mia & Leo'})!;
    const props = {clubhouse:true, premiumProgram:true, state, intent};
    const button = (markup:string,id:string) => markup.match(new RegExp('<button[^>]*data-testid="' + id + '"[^>]*>'))?.[0];
    for (const key of ['wx-rival-Mia &amp; Leo','wx-plan-net_pressure','wx-side-right','wx-play-now']) {
      expect(button(render({...props,pending:true},control),key)).toContain('disabled=""');
      expect(button(render(props,control),key)).not.toContain('disabled=""');
    }
    // A missing selection must not trap the player: choosing a legal rival is the recovery.
    expect(button(render({...props,intent:null},control),'wx-rival-Mia &amp; Leo')).not.toContain('disabled=""');
  });

  it('offers a partner review only from editable ordinary Live setup', async () => {
    const { career, fresh } = await createCareer();
    const state = {...fresh.save.delta, cleared:1};
    const intent = matchIntent(state, {kind:'ordinary',name:deltaFrontier(state).ordinaryRivals[0]!.name})!;
    expect(intent?.live).toBe(true);
    const props = {state, intent, clubhouse:true, premiumProgram:true, onReviewPartner:noop};
    expect(render(props,control)).toContain('wx-matchday-review-partner');
    expect(render({...props,ru:true,t:tRu},control)).toContain('Посмотреть напарников');
    // Render a known committed selection to verify the setup derives the lineup,
    // not the partner that used to be there when the link was opened.
    const changed = render({...props,plan:'patient_defense',state:{...state,athlete:{...state.athlete,selectedPartnerId:'partner_sofia'}}},control);
    expect(changed).toContain('data-partner-id="partner_sofia"');
    expect(changed).toContain(intent.rivalName.replaceAll('&','&amp;'));
    expect(changed).toContain('Defend · Receive right');

    for (const other of [
      {...props,pending:true}, {...props,disabled:true}, {...props,intent:{...intent,live:false}},
      {...props,state:fresh.save.delta}, {...props,clubhouse:false},
      {...props,intent:{...intent,champion:true}},
    ]) expect(render(other,control)).not.toContain('wx-matchday-review-partner');
    await career.write(fresh,{type:'prepare',args:[false,'balanced']});
    expect(render({...props,state:(await career.open()).save.delta},control)).not.toContain('wx-matchday-review-partner');
  });

  it('keeps partner review attached to ordinary Crown Live, never its Quick or protected sibling', async () => {
    const { fresh } = await createCareer();
    const state = {...fresh.save.delta,cleared:4,titles:4,localWins:0};
    const ordinary = matchIntent(state,{kind:'ordinary',name:'Bruno & Alba'})!;
    const intent = {...ordinary,postCrownOrdinaryLive:true as const};
    const props = {state,intent,clubhouse:true,premiumProgram:true,integratedSporting:true,onReviewPartner:noop};
    const marker='wx-matchday-review-partner';
    const html=render(props,control);
    expect(html).toContain(marker);
    expect(html).toContain('Review partners for Live');
    expect(html.indexOf('match-program-partner-action')).toBeGreaterThan(html.indexOf('wx-selected-rival-name'));
    expect(html).not.toContain('wx-quick-only-reason');
    expect(html).toContain('wx-post-crown-live');
    expect(html).toContain('wx-play-event');
    for(const other of [{...props,intent:ordinary},{...props,pending:true},
      {...props,intent:{...intent,champion:true}}, {...props,integratedSporting:false}])
      expect(render(other,control)).not.toContain(marker);
  });

  it('keeps the current tactic and receiving choice next to the single Live launch', async () => {
    const { fresh } = await createCareer();
    const state = fresh.save.delta;
    const intent = matchIntent(state, {kind:'ordinary',name:'Mia & Leo'})!;
    const props = {clubhouse:true, premiumProgram:true, state, intent};
    const getLaunch = (markup:string) => markup.match(/<button[^>]*data-testid="wx-play-now"[^>]*>[\s\S]*?<\/button>/)?.[0];
    expect(getLaunch(render({...props, plan:'net_pressure'},control))).toContain('Net pressure · Receive right');
    const left = getLaunch(render({...props, ru:true, t:tRu,plan:'patient_defense',formation:{side:'left',select:noop}},control));
    expect(left).toContain('Защита · Приём слева');
    expect(getLaunch(render({...props,plan:'balanced',formation:{select:noop}},control))).toContain('>Balanced</small>');
    expect(getLaunch(render({...props,pending:true},control))).not.toContain('wx-play-receive');
    expect(getLaunch(render({...props,clubhouse:false},control))).not.toContain('Net pressure');
    expect(render({...props,intent:{...intent,live:false}},control)).not.toContain('wx-play-receive');
  });

  it('identifies the first return position for either explicit receiving side without predicting the return', async () => {
    const { fresh } = await createCareer();
    const state = fresh.save.delta;
    const intent = matchIntent(state,{kind:'ordinary',name:'Mia & Leo'})!;
    const props = {state,intent,clubhouse:true,premiumProgram:true};
    for (const side of ['left','right'] as const) {
      const earlyReturn = new PracticePoint('serve',101,{near:'balanced',far:'balanced'},{alex:{power:5,agility:5,control:5,courtSideV1:side}},'near',
        {server:'mia',attempt:1,deuce:true},physicalExecutionOf(CONVERGENCE_SCALE));
      const returner = earlyReturn.athletes.find(a => a.team === 'near' && a.z === 8);
      expect(returner?.id).toBe(side === 'left' ? 'alex' : 'mateo');
      const html = render({...props,formation:{side,select:noop}},control);
      expect(html).toContain(side === 'left' ? 'First return position in their service games: You.' : 'First return position in their service games: Mateo Vega.');
      const corrected = render({...props,mirroredServiceCareer:true,formation:{side,select:noop}},control);
      expect(corrected).toContain(side === 'right' ? 'First return position in their service games: You.' : 'First return position in their service games: Mateo Vega.');
    }
    expect(render({...props,ru:true,t:tRu},control)).toContain('На первом приёме в геймах соперников: Mateo Vega.');
    expect(render({...props,formation:{select:noop}},control)).not.toContain('wx-first-return-position');
    expect(render({...props,intent:{...intent,live:false}},control)).not.toContain('wx-first-return-position');
    expect(render({...props,clubhouse:false},control)).not.toContain('wx-first-return-position');
  });

  it('describes the prepared match, not a conflicting uncommitted plan, partner or side', async () => {
    const { career, fresh } = await createCareer();
    expect(await career.write(fresh, {type:'prepare', args:[false,'patient_defense',undefined,false,'Nora & Sam'],courtSideV1:'left'})).toBe('applied');
    const frozen = (await career.open()).save;
    const setup = preparedLiveSetup(frozen.delta, control)!;
    const builds = setupBuilds(setup,CONVERGENCE_SCALE);
    expect(setup.styles).toEqual({near:'defensive',far:'defensive'});
    expect(setup.partnerId).toBe('partner_mateo');
    expect(setup.courtSideV1).toBe('left');
    expect(setup.athletes[0].effective).toEqual({power:4, agility:6, control:7});
    expect(setup.athletes[1].effective).toEqual({power:8, agility:5, control:4});
    expect(setup.progression?.endurance).toBe(2);
    const point = new PracticePoint('serve', 101, setup.styles, builds, 'near', {server:'mia',attempt:1,deuce:true}, physicalExecutionOf(CONVERGENCE_SCALE));
    expect(point.athletes[0]!.x).toBeLessThan(0);
    expect(point.athletes[1]!.x).toBeGreaterThan(0);
    const state = { ...frozen.delta, draft:{ ...frozen.delta.draft!, plan:'balanced' as const },
      trialPartner:'partner_sofia', athlete:{ ...frozen.delta.athlete, selectedPartnerId:'partner_lucas' } };
    const html = render({ state, plan:'net_pressure', formation:{side:'right',select:noop} }, control);
    expect(html).toContain('Your pair tends to cover from deeper');
    expect(html).toMatch(/aria-checked="true"[^>]*data-testid="wx-plan-patient_defense"/);
    expect(html).toContain('You: placement');
    expect(html).toContain('You on the left, Mateo Vega on the right');
    expect(html).not.toContain('Trial partner');
    expect(render({ state, clubhouse:true }, control)).not.toContain('wx-live-matchup-read');
    expect(html).not.toContain('wx-opponent-selector');
    expect(html).not.toContain('Tap again');
    expect(render({state:{...state,draft:{...state.draft,seq:state.draft.seq+1}}},control)).not.toContain('data-testid="wx-live-pair-style"');
  });

  it('asks before abandoning the exact ordinary Live preparation even without a saved attempt', async () => {
    const { career, fresh } = await createCareer();
    await career.write(fresh,{type:'prepare',args:[false,'patient_defense',undefined,false,'Nora & Sam'],courtSideV1:'left'});
    const { delta: state } = (await career.open()).save;
    const props = {state,clubhouse:true,premiumProgram:true,safeDraftExit:true};
    const modal = (html:string) => html.match(/<dialog[^>]*data-testid="wx-discard-dialog"[^>]*>[\s\S]*?<\/dialog>/)?.[0];
    const en = modal(render(props,control));
    expect(en).toContain('Nora &amp; Sam · Defend · Receive left');
    expect(en).toContain('No point attempts are recorded.');
    expect(en).toContain('wx-discard-keep');
    expect(en).toContain('wx-discard-confirm');
    const emptyCheckpoint = {slot:'view-fixture',setupDigest:'first-rally',attempts:[]};
    const possibleFirstRally = modal(render({...props,checkpoint:emptyCheckpoint},control));
    expect(possibleFirstRally).toContain('wx-discard-confirm');
    expect(possibleFirstRally).not.toContain('never been entered');

    expect(modal(render({...props,liveCheckpointProblem:true},control))).not.toContain('No point attempts are recorded.');
    expect(modal(render({...props,canPlayLive:false},control))).toBeUndefined();
    expect(modal(render({...props,clubhouse:false},control))).toBeUndefined();
    expect(modal(render({...props,ru:true,t:tRu},control))).toContain('Nora &amp; Sam · Защита · Приём слева');
  });

  it('shows one saved Live decision instead of editable-looking choices after returning', async () => {
    const { career, fresh } = await createCareer();
    const props = { clubhouse:true, premiumProgram:true };
    expect(render({ ...props, state:fresh.save.delta }, control)).not.toContain('wx-frozen-live-preparation');
    expect(await career.write(fresh, { type:'prepare', args:[false,'patient_defense',undefined,false,'Nora & Sam'] })).toBe('applied');
    const { delta: state } = (await career.open()).save;
    const saved = render({ ...props, state }, control);
    expect(saved).toContain('wx-frozen-live-preparation');
    expect(saved).toContain('Saved for this set');
    expect(saved).toContain('Default receiving formation');
    expect(saved).not.toContain('wx-plan-net_pressure');
    expect(saved).not.toContain('wx-side-right');
    const ru = render({ ...props, state:{ ...state, draft:{...state.draft!,courtSideV1:'left'} }, ru:true, t:tRu }, control);
    expect(ru).toContain('План закреплён на этот сет');
    expect(ru).toContain('Вы слева, Mateo Vega справа');
    expect(ru).not.toContain('Обычная расстановка на приёме');
    for (const outside of [
      render({ ...props, state, clubhouse:false }, control),
      render({ ...props, state, canPlayLive:false }, control),
    ]) expect(outside).not.toContain('wx-frozen-live-preparation');
  });

  it('omits comparative strengths for a tied athlete and never guesses the default receiving lanes', async () => {
    const { fresh } = await createCareer();
    // One Control rank ties the actual initial 6 Agility before the next Control threshold.
    const tied: RpgState = { ...control, effort:{...control.effort,control:30} };
    const html = render({state:fresh.save.delta,formation:{select:noop} }, tied);
    expect(html).toContain('data-testid="wx-live-pair-style"');
    expect(html).not.toContain('data-testid="wx-live-pair-strengths"');
    expect(html).toContain('Default formation');
    expect(html).not.toContain('You on the left');
    expect(html).not.toContain('You on the right');
  });

  it('uses a queued eligible trial in an ordinary setup, never on a title setup', async () => {
    const { fresh } = await createCareer();
    // In-memory post-title fixture with an already queued trial; not an earned set.
    const state = { ...fresh.save.delta, cleared:1, localWins:2, trialPartner:'partner_sofia' };
    const name = 'Lina & Hugo';
    const ordinary = matchIntent(state, { kind:'ordinary', name });
    expect(ordinary?.rivalName).toBe(name);
    expect(render({state,intent:ordinary},control)).toContain('Sofia Navarro: court coverage');
    const title = matchIntent(state, { kind:'title' });
    expect(title?.champion).toBe(true);
    const html = render({state,intent:title},control);
    expect(html).toContain('Mateo Vega: attacking pace');
    expect(html).not.toContain('Sofia Navarro');
  });

  it('fails closed for stale, disabled, legacy, and post-title Quick paths', async () => {
    const { fresh } = await createCareer();
    const state = fresh.save.delta;
    const fakeRival = { champion:false, live:true, rivalName:'Unknown pair', ordinaryName:'Unknown pair' };
    const flagsOff = render({state});
    expect(flagsOff).not.toContain('data-testid="wx-live-pair-style"');
    expect(flagsOff).toContain('Receive right. Tap again to reset.');
    for (const props of [{ state, intent:null },{ state, intent:fakeRival },{ state, disabled:true },{ state, pending:true },
      { state:{...state,cleared:4}, intent:{champion:true,live:false,rivalName:'Quick final'} }]) {
      expect(render(props, control)).not.toContain('data-testid="wx-live-pair-style"');
    }
  });
});

it('maps each supported Clubhouse receiving side to the actual named pair, without assuming a default lane', async () => {
  const { fresh, authority } = await createCareer();
  const state = fresh.save.delta;
  const intent = matchIntent(state, { kind: 'ordinary', name: 'Mia & Leo' });
  const core = { state, intent, clubhouse: true };
  const before = await authority.read(fresh.row.careerId);
  const markup = (side?: 'left' | 'right') => render({ ...core, formation: { side, select: noop } }, control);
  const membership = (html: string, side: 'left' | 'right') =>
    html.match(new RegExp('data-testid="wx-side-' + side + '"[^>]*>(.*?)</button>'))?.[1];
  expect(membership(markup('left'), 'left')).toContain('>You</span>');
  expect(membership(markup('left'), 'right')).toContain('>Mateo Vega</span>');
  expect(membership(markup('right'), 'left')).toContain('>Mateo Vega</span>');
  expect(membership(markup('right'), 'right')).toContain('>You</span>');
  expect(markup('right')).toContain('Serve rotation stays the same');
  expect(markup()).not.toContain('data-testid="wx-receive-occupant"');
  for (const html of [render({ ...core, clubhouse: false }, control),
    render({ ...core, intent: { ...intent!, live: false } }, control),
    render({ ...core, intent: null }, control)]) expect(html).not.toContain('data-testid="wx-receive-occupant"');
  const ru = render({ ...core, ru: true, t: tRu }, control);
  expect(ru).toContain('>Вы</span>');
  expect(await authority.read(fresh.row.careerId)).toEqual(before);
});

it('explains if the currently selected Arena plan can advance the Styles Tour without restricting normal play', async () => {
  const { fresh, authority } = await createCareer();
  // This fixture exercises the real tour admission/plan contract, not earned progression.
  const state = startDeltaTour({ ...fresh.save.delta, cleared: 4, sportResearch: 'durable-arena', arenaMedals: [...DELTA_ARENA_EVENTS] }, 'styles');
  const cup = deltaTourFeatured(state.tour!);
  const allowed = deltaTourAllowedPlans(state.tour!, cup.event);
  const intent = matchIntent(state, { kind: 'cup', event: cup.event });
  expect(intent?.arenaEvent).toBe(cup.event);

  expect(allowed).not.toContain(cup.usualPlan);
  const before = await authority.read(fresh.row.careerId);
  const make = (plan: typeof cup.usualPlan, extra: Partial<Parameters<typeof WaveX2Matchday>[0]> = {}) =>
    render({ state, intent, plan, clubhouse: true, ...extra }, control);
  const counts = make(allowed[0]!);
  const practice = make(cup.usualPlan);
  expect(counts).toContain('Win with this plan to advance the Styles Tour.');
  expect(practice).toContain('You can play this set, but a win with this plan won’t count toward the Styles Tour.');
  expect(practice).toMatch(/data-testid="wx-play-event"[^>]*>[^]*Quick · classic rules/);
  expect(practice).not.toMatch(/data-testid="wx-play-event"[^>]*disabled/);
  expect(make(cup.usualPlan, { ru: true, t: tRu })).toContain('победа с этим планом не засчитается в Тур стилей');
  expect(make(cup.usualPlan, { clubhouse: false })).not.toContain('data-testid="wx-tour-plan-consequence"');
  expect(make(cup.usualPlan, { intent: matchIntent(state, { kind: 'ordinary', name: matchIntent(state)!.rivalName }) }))
    .not.toContain('data-testid="wx-tour-plan-consequence"');
  for (const override of [{ disabled: true }, { pending: true }, { intent: null },
    { intent: { ...intent!, rivalName: 'Wrong event' } }, { intent: { ...intent!, elite: true } }]) {
    expect(make(cup.usualPlan, override)).not.toContain('data-testid="wx-tour-plan-consequence"');
  }
  const recorded = { ...state, tour: { ...state.tour!, active: { ...state.tour!.active!,
    rounds: [{ event: cup.event, tactic: allowed[0]!, seq: state.matchSeq }] } } };
  expect(make(cup.usualPlan, { state: recorded })).toContain('This event already counts toward the Styles Tour.');
  expect(await authority.read(fresh.row.careerId)).toEqual(before);
});

describe('Clubhouse match stakes', () => {
  it('separates a qualifying win, optional first win, a repeat and the actual title launch', async () => {
    const { fresh, authority } = await createCareer();
    const unqualified = { ...fresh.save.delta, localWins: 1 };
    const ready = { ...unqualified, localWins: 2, world: { ...unqualified.world!, rivals: {
      ...unqualified.world?.rivals, 'Mia & Leo': { played: 2, won: 1 },
    } } };
    const before = await authority.read(fresh.row.careerId);
    const card = (state: typeof ready, pick: Parameters<typeof matchIntent>[1], extra = {}) =>
      render({ state, intent: matchIntent(state, pick), clubhouse: true, ...extra }, control);
    const played = { kind: 'ordinary', name: 'Mia & Leo' } as const;
    const newPair = { kind: 'ordinary', name: 'Nora & Sam' } as const;
    const title = { kind: 'title' } as const;
    expect(card(unqualified as typeof ready, played)).toContain('A win here unlocks the title set.');
    const repeat = card(ready, played);
    expect(repeat).toContain('Optional practice · The title set is already available.');
    expect(repeat).not.toMatch(/data-testid="wx-play-now"[^>]*disabled/);
    // In the Beta live dock the existing CSS spans a sole button across both
    // columns. The explanatory copy must be preceding flow, not its sibling.
    const stakesStart = repeat.indexOf('data-testid="wx-club-match-stakes"');
    const dockStart = repeat.indexOf('data-testid="wx-play-actions"');
    expect(stakesStart).toBeGreaterThan(repeat.indexOf('data-testid="wx-format-title"'));
    expect(stakesStart).toBeLessThan(repeat.indexOf('</header>'));
    expect(stakesStart).toBeLessThan(repeat.indexOf('data-testid="wx-vs-stage"'));
    expect(stakesStart).toBeLessThan(dockStart);
    expect(repeat.slice(dockStart)).toMatch(/^data-testid="wx-play-actions"><button[^>]*aria-describedby="wx-club-match-stakes"/);

    expect(card(ready, newPair)).toContain('Optional · A win would be your first recorded against this pair.');
    expect(card(ready, title)).toContain('Win this set to earn the title and advance to the next stage.');
    expect(card({ ...ready, world: { ...ready.world, finishImportedSeries: true, series: { won: 0, lost: 1 } } }, title))
      .toContain('Win this set to stay in the title series. Two set wins earn the title.');
    expect(card({ ...ready, world: { ...ready.world, finishImportedSeries: true, series: { won: 1, lost: 1 } } }, title))
      .toContain('This is the deciding set. A win earns the title.');
    expect(card(ready, played, { ru: true, t: tRu })).toContain('Необязательная практика · Титульный сет уже доступен.');
    for (const opts of [{ clubhouse: false }, { disabled: true }, { pending: true }, { intent: null }]) {
      expect(card(ready, played, opts)).not.toContain('data-testid="wx-club-match-stakes"');
    }
    expect(await authority.read(fresh.row.careerId)).toEqual(before);
  });
});

it('keeps completed receipts, saved live points and unplayed preparation distinct without writing or replaying a match', async () => {
  const { career, fresh, authority } = await createCareer();
  expect(await career.write(fresh, { type: 'prepare', args: [false, 'balanced'] })).toBe('applied');
  const persisted = await career.open();
  const state = persisted.save.delta;
  // Presentation-only markers exercise the shape consumed from an already-verified
  // read. These do not stand in for a real checkpoint or earned result.
  const checkpoint: NonNullable<Parameters<typeof WaveX2Matchday>[0]['checkpoint']> = { slot: 'test', setupDigest: 'test',
    attempts: [{ spec: { server: 'mia', deuce: true, attempt: 1 }, ticks: 100, inputs: [] }] };
  const finished = {} as NonNullable<Parameters<typeof WaveX2Matchday>[0]['finished']>;
  const view = (opts: Partial<Parameters<typeof WaveX2Matchday>[0]> = {}) =>
    render({ state, clubhouse: true, ...opts }, control);
  expect(view()).toContain('Set prepared. No points recorded yet.');
  expect(view({ checkpoint })).toContain('Played points and serve attempts are saved. The current point restarts.');
  expect(view({ checkpoint })).toContain('Resume live set');
  const settled = view({ checkpoint, finished });
  expect(settled).toContain('Set finished. Recover its result without replaying.');
  expect(settled).toContain('data-testid="wx-recover-live"');
  expect(settled).not.toContain('active point restarts');
  expect(settled).not.toContain('data-testid="wx-play-live"');
  expect(view({ checkpoint, finished, ru: true, t: tRu })).toContain('Сет завершён. Восстановите результат без повторной игры.');
  expect(view({ clubhouse: false, checkpoint, finished })).not.toContain('data-testid="wx-saved-set-status"');
  expect(await authority.read(fresh.row.careerId)).toEqual(persisted.row);
});

it('never promises that a failed Live checkpoint can resume or is fresh setup, even if no saved attempts exist', async () => {
  const { career, fresh, authority } = await createCareer();
  expect(await career.write(fresh, { type: 'prepare', args: [false, 'balanced'] })).toBe('applied');
  const persisted = await career.open();
  const validShape: NonNullable<Parameters<typeof WaveX2Matchday>[0]['checkpoint']> = {
    slot: 'view-fixture', setupDigest: 'failed-restore-fixture',
    attempts: [{ spec: { server: 'mia', deuce: true, attempt: 1 }, ticks: 100, inputs: [] }],
  };
  for (const checkpoint of [validShape, { ...validShape, attempts: [] }]) {
    const draft = render({ state: persisted.save.delta, clubhouse: true, liveCheckpointProblem: true, checkpoint }, control);
    expect(draft).toContain('Saved set could not be resumed.');
    expect(draft).toContain('Try resuming live set');
    expect(draft).not.toContain('current point restarts');
    expect(draft).not.toContain('No points recorded yet');
    expect(draft).not.toContain('data-testid="wx-canonical-result"');
  }
  const done = render({ state: persisted.save.delta, clubhouse: true, liveCheckpointProblem: true,
    checkpoint: validShape, finished: {} as NonNullable<Parameters<typeof WaveX2Matchday>[0]['finished']> }, control);
  expect(done).toContain('Set finished. Recover its result without replaying.');
  expect(done).not.toContain('Saved set could not be resumed.');
  expect(await authority.read(fresh.row.careerId)).toEqual(persisted.row);
});

it('offers the existing confirmed discard instead of a dead retry only for a known blocked ordinary recorded checkpoint', async () => {
  const authority = new MemoryAuthority();
  const career = new CandidateCareer(authority, true, true, incExtension('phase2-200', 2), true, false,
    { integratedRpgV1: true, integratedDepthPilot: true, staminaCareer: true });
  const fresh = await career.open(careerStart);
  expect(await career.write(fresh, { type: 'prepare', args: [false, 'balanced'], courtSideV1: 'right' })).toBe('applied');
  const persisted = await career.open();
  const state = persisted.save.delta;
  expect(state.draft).toMatchObject({ champion: false, heroMasteryV1: 6, staminaCareerV1: 1 });
  const checkpoint: NonNullable<Parameters<typeof WaveX2Matchday>[0]['checkpoint']> = {
    slot: 'view-fixture', setupDigest: 'failed-restore-fixture',
    attempts: [{ spec: { server: 'alex', deuce: true, attempt: 1 }, ticks: 1, inputs: [] }],
  };
  const view = (props: Partial<Parameters<typeof WaveX2Matchday>[0]> = {}) =>
    render({ state, clubhouse: true, premiumProgram: true, safeDraftExit: true, integratedSporting: true,
      checkpoint, ...props }, persisted.save.rpg);
  expect(view()).toContain('Resume live set');
  for (const lang of [{}, { ru: true, t: tRu }]) {
    const failed = view({ liveCheckpointProblem: true, ...lang });
    expect(failed).not.toContain('data-testid="wx-play-live"');
    expect(failed).not.toContain('data-testid="wx-canonical-result"');
    expect(failed).toContain('data-testid="wx-discard-dialog"');
    expect(failed).toContain('data-testid="wx-discard-keep"');
    expect(failed).toContain('data-testid="wx-discard-confirm"');
  }
  expect(view({ integratedSporting: false, liveCheckpointProblem: true })).toContain('Try resuming live set');
  const done = view({ liveCheckpointProblem: true, finished: {} as NonNullable<Parameters<typeof WaveX2Matchday>[0]['finished']> });
  expect(done).toContain('data-testid="wx-recover-live"');
  expect(done).not.toContain('data-testid="wx-discard-dialog"');
  expect(await authority.read(persisted.row.careerId)).toEqual(persisted.row);
});

it('shows actual Arena cup lock progress ahead of the qualifying ordinary Quick action, never an unsupported cup', async () => {
  const { fresh } = await createCareer();
  const crown = {...fresh.save.delta,cleared:4,localWins:0,sportResearch:undefined};
  const show = (props: Partial<Parameters<typeof WaveX2Matchday>[0]> = {}) =>
    render({state:crown, intent:matchIntent(crown), clubhouse:true, ...props});
  expect(show()).toContain('Arena wins to unlock cups · 0/2');
  expect(show()).toMatch(/data-testid="wx-play-event"[^>]+aria-describedby="wx-arena-win-progress"/);
  expect(show()).not.toContain('data-testid="wx-arena-drawer"');
  expect(show({ru:true,t:tRu})).toContain('Победы до кубков арены · 0/2');
  expect(show({ intent:null })).not.toContain('wx-arena-win-progress');
  expect(show({clubhouse:false})).not.toContain('wx-arena-win-progress');
  const ready = {...crown,localWins:2};
  expect(show({state:ready,intent:matchIntent(ready)})).not.toContain('wx-arena-win-progress');
});

it('explains the real Styles and Mastery commitments only when the Clubhouse player can choose, then preserves the active tour', async () => {
  const { fresh } = await createCareer();
  const state = { ...fresh.save.delta, cleared: 4, localWins: 2, sportResearch: 'durable-arena' as const,
    arenaMedals: [...DELTA_ARENA_EVENTS] };
  const options = render({state, clubhouse:true});
  expect(options).toContain('aria-describedby="wx-tour-brief-styles"');
  expect(options).toContain('Win each cup with a different plan.');
  expect(options).toContain('meet its own sporting objective');
  const locked = render({state:{...state, arenaMedals: ['glass'] }, clubhouse:true, ru:true, t:tRu});
  expect(locked).toContain('Выиграйте все три кубка арены');
  expect(locked).not.toContain('wx-tour-brief-styles');
  expect(locked).toMatch(/data-testid="wx-tour-styles" disabled/);
  const active = startDeltaTour(state, 'mastery');
  expect(active.tour?.active?.format).toBe('mastery');
  const continued = render({state:active, clubhouse:true, ru:true, t:tRu});
  expect(continued).toContain('Победите и выполните игровую цель этого кубка');
  expect(continued).toContain('wx-tour-cancel');
  expect(continued).not.toContain('wx-tour-brief-styles');
  expect(render({state, clubhouse:false})).not.toContain('wx-tour-brief-styles');
});

it('reconnects an active Styles player to saved rounds and a still-legal named next round, without changing selection', async () => {
  const { fresh } = await createCareer();
  const initial = startDeltaTour({ ...fresh.save.delta, cleared: 4, localWins: 2, sportResearch: 'durable-arena',
    arenaMedals: [...DELTA_ARENA_EVENTS] }, 'styles');
  const tour = initial.tour!;
  const tactic = deltaTourAllowedPlans(tour, 'glass')[0]!;
  const state = { ...initial, tour: { ...tour, active: { ...tour.active!, rounds: [{ event: 'glass' as const, tactic, seq: 25 }] } } };
  const before = structuredClone(state);
  const intent = matchIntent(state, {kind:'cup', event:'glass'});
  const html = render({state, clubhouse:true, intent});
  expect(html).toContain('This Arena round uses Quick result; court play is unavailable here.');
  expect(html).toMatch(/<button[^>]*data-testid="wx-play-event"[^>]*aria-describedby="[^"]*wx-quick-only-reason/);
  expect(html).not.toContain('wx-play-now');
  expect(render({state,clubhouse:true,intent,ru:true,t:tRu})).toContain('Этот раунд Арены проходит в быстром режиме');
  expect(html).toContain('Rounds won in this tour');
  expect(html).toContain('An available next round');
  expect(html).toContain('Win with an eligible plan');
  expect(html).not.toContain('Selected round can count');
  expect(html).toContain('wx-tour-cancel');
  expect(state).toEqual(before);
});

it('names the first-win case, not its contents, only for the ready ordinary Live set', async () => {
  const {fresh} = await createCareer();
  const state = fresh.save.delta;
  const intent = matchIntent(state, {kind:'ordinary', name:'Nora & Sam'})!;
  const html = (props: Partial<Parameters<typeof WaveX2Matchday>[0]> = {}) => render({state, intent, clubhouse:true, ...props}, control);
  expect(html()).toContain('Your first win earns a gear case; its contents vary.');
  expect(html()).toContain('aria-describedby="wx-club-match-stakes"');
  expect(html({ru:true,t:tRu})).toContain('За первую победу — кейс экипировки; содержимое случайное.');
  for (const change of [{clubhouse:false}, {pending:true}, {disabled:true}, {intent:{...intent, live:false}},
    {state:{...state, wins:1, localWins:1}}, {state:{...state, equipment:undefined}},
    {state:{...state, archive:{...state.archive!, cases:[{kind:'earned' as const,milestone:'milestone:first-win',seq:1,tier:1 as const,ppHalf:0,cashCents:0,draws:[]}]}}}]) {
    expect(html(change)).not.toContain('its contents vary');
  }
});

it('sets the short-session expectation on the same eligible ordinary Play action without implying a new mode', async () => {
  const {authority, career, fresh} = await createCareer();
  const state = fresh.save.delta;
  const intent = matchIntent(state, {kind:'ordinary',name:'Nora & Sam'});
  const props = {state, intent, clubhouse:true, premiumProgram:true, canPauseAndLeave:true};
  const en = render(props);
  expect(en).not.toContain('wx-pace-3');
  const pace = render({...props,sessionPace:true});
  expect(pace).toMatch(/data-testid="wx-pace-1" aria-pressed="true"/);
  expect(pace).toMatch(/data-testid="wx-pace-3" aria-pressed="false"/);
  expect(pace.match(/data-testid="wx-play-now"/g)).toHaveLength(1);
  expect(en).toContain('Pause and leave to continue later from the saved score.');
  expect(en).toMatch(/data-testid="wx-play-now"[^>]*aria-describedby="[^"]*wx-live-session-note"/);
  expect(en).toContain('wx-club-match-stakes');
  expect(en.match(/data-testid="wx-play-now"/g)).toHaveLength(1);
  expect(render({...props,ru:true,t:tRu})).toContain('Поставьте сет на паузу и выйдите, чтобы потом продолжить с сохранённого счёта.');
  for (const none of [
    {canPauseAndLeave:false}, {clubhouse:false}, {premiumProgram:false}, {disabled:true}, {pending:true}, {intent:null},
    {intent:intent && {...intent,live:false}}, {intent:intent && {...intent,champion:true}}, {intent:intent && {...intent,arenaEvent:'glass' as const}},
    {intent:intent && {...intent,ordinaryName:'Not a current opponent'}},
  ]) {
    const blocked = render({...props,sessionPace:true,...none});
    expect(blocked).not.toContain('wx-live-session-note');
    expect(blocked).not.toContain('wx-pace-3');
  }
  expect(await authority.read(fresh.row.careerId)).toEqual(fresh.row);
  expect(await career.write(fresh,{type:'prepare',args:[false,'net_pressure',undefined,false,'Nora & Sam']})).toBe('applied');
  const retained = await career.open();
  const resumed = render({...props,sessionPace:true,state:retained.save.delta,intent:matchIntent(retained.save.delta)});
  expect(resumed).not.toContain('wx-live-session-note');
  expect(resumed).not.toContain('wx-pace-3');
});

it('distinguishes the worn build, earned ranks and only a real one-set preparation before ordinary Live', async () => {
  const {authority,fresh} = await createCareer();
  const stable = fresh.save.delta;
  const worn = '1:shoes:common' as const, unworn = '3:jersey:rare' as const;
  const state = {...stable, archive:{...stable.archive!,owned:[worn,unworn],equipped:{shoes:worn}}};
  const intent = matchIntent(state, {kind:'ordinary',name:'Nora & Sam'})!;
  const rpg = {...freshRpg(), ranks:{...freshRpg().ranks,control:1}};
  const html = (change: Partial<Parameters<typeof WaveX2Matchday>[0]> = {}) => render({state,intent,clubhouse:true,...change},rpg);
  expect(html()).toContain('data-testid="wx-live-worn-input"');
  expect(html()).toContain('data-testid="wx-live-developed-input"');
  expect(html()).toContain('Control +1');
  expect(html()).not.toContain(unworn);
  expect(html()).not.toContain('wx-live-one-set-input');
  expect(html({ru:true,t:tRu})).toContain('Постоянное развитие');
  expect(html({pending:true})).not.toContain('wx-live-developed-input');
  expect(html({intent:{...intent,live:false}})).not.toContain('wx-live-worn-input');
  expect(html({state:{...state,preparedAxis:'agility'}})).not.toContain('wx-live-one-set-input');
  // Isolated setup fixture through the real scoped prepare/apply path.
  const freeze = (value: typeof stable, opponent: string, ranks: RpgState) =>
    preparedLiveSetup(lockDeltaTactic(prepareDeltaMatch(value, false, 'balanced', undefined, false, opponent), 'balanced'), ranks)!
      .athletes[0]!.effective;
  const noKit = freeze({...state,archive:{...state.archive,equipped:{shoes:undefined}}},intent.rivalName,freshRpg());
  const next = freeze(state,intent.rivalName,rpg);
  expect(next.agility).toBeGreaterThan(noKit.agility);
  expect(next.control - freeze(state,intent.rivalName,freshRpg()).control).toBeCloseTo(1);
  const regional = {...state,cleared:1,preparedAxis:'agility' as const};
  const regionalIntent = matchIntent(regional,{kind:'ordinary',name:'Lina & Hugo'})!;
  expect(html({state:regional,intent:regionalIntent})).toContain('data-testid="wx-live-one-set-input"');
  expect(freeze(regional,regionalIntent.rivalName,rpg).agility).toBeGreaterThan(
    freeze({...regional,preparedAxis:undefined},regionalIntent.rivalName,rpg).agility,
  );
  expect(await authority.read(fresh.row.careerId)).toEqual(fresh.row);
});

it('shows saved Head-to-Head record on Matchday only for rivals with recorded sets and exposes frozen draft pair/kit', async () => {
  const { fresh } = await createCareer();
  const base = fresh.save.delta;
  const withHistory = {
    ...base,
    world: { ...base.world!, rivals: { ...base.world!.rivals, 'Mia & Leo': { played: 2, won: 1 } } },
  };
  const miaIntent = matchIntent(withHistory, { kind: 'ordinary', name: 'Mia & Leo' })!;
  const noraIntent = matchIntent(withHistory, { kind: 'ordinary', name: 'Nora & Sam' })!;
  const miaHtml = render({ state: withHistory, intent: miaIntent, clubhouse: true });
  expect(miaHtml).toContain('data-testid="wx-matchday-h2h" data-tone="level"');
  expect(miaHtml).toContain('Level at 1–1 in recorded sets');
  expect(render({ state: withHistory, intent: noraIntent, clubhouse: true })).not.toContain('wx-matchday-h2h');
  expect(render({ state: withHistory, intent: miaIntent, clubhouse: false })).not.toContain('wx-matchday-h2h');

  // Frozen Live draft shows exact saved partner & locked kit item count
  const equipped = { ...base, archive: { ...base.archive!, owned: ['1:shoes:common' as const], equipped: { shoes: '1:shoes:common' as const } } };
  const drafted = lockDeltaTactic(prepareDeltaMatch(equipped, false, 'balanced', undefined, false, 'Mia & Leo'), 'balanced');
  const changedRoster = { ...drafted, athlete: { ...drafted.athlete, selectedPartnerId: 'partner_lucas' }, trialPartner: 'partner_sofia' };
  const frozenHtml = render({ state: changedRoster, intent: matchIntent(drafted), clubhouse: true, premiumProgram: true });
  expect(frozenHtml).toContain('data-partner-id="partner_mateo"');
  expect(frozenHtml).toMatch(/data-testid="wx-frozen-lineup"[^>]*>[^<]*Mateo Vega/);
  expect(frozenHtml).toContain('1 gear item locked');
});

it('scopes clay atmosphere to unopened, ordinary, reached Regional Matchday without replacing Play', async()=>{
  const {fresh}=await createCareer();
  const state={...fresh.save.delta,cleared:1};
  const ordinary=matchIntent(state,{kind:'ordinary',name:'Lina & Hugo'});
  const props={state,intent:ordinary,clubhouse:true,premiumProgram:true};
  const markup=render(props);
  expect(markup).toContain('data-regional-ordinary="true"');
  expect(markup.match(/data-testid="wx-play-now"/g)).toHaveLength(1);
  const champion={...state,localWins:2};
  for (const alternate of [
    {...props, pending:true}, {...props,clubhouse:false}, {...props,intent:null},
    {...props,state:fresh.save.delta},
    {...props,state:prepareDeltaMatch(state,false,'balanced',undefined,false,'Lina & Hugo')},
    {...props,state:champion,intent:matchIntent(champion,{kind:'title'})},
  ]) expect(render(alternate)).not.toContain('data-regional-ordinary');
});

it('offers recorded ordinary H2H and a Career profile jump without exposing protected or unrecorded choices', async () => {
  const { fresh, authority } = await createCareer();
  const base = fresh.save.delta;
  const state = { ...base, world: { ...base.world!, functional: { storyRead: 0 }, rivals: {
    'Mia & Leo': { played: 3, won: 1 },
    'Nora & Sam': { played: 2, won: 3 }, // malformed rows do not look like a valid record
  } } };
  const intent = matchIntent(state, { kind: 'ordinary', name: 'Mia & Leo' })!;
  const onInspectRival = vi.fn();
  const props = { state, intent, clubhouse: true, premiumProgram: true, onInspectRival };
  const html = render(props);
  const jump = /<button[^>]*data-testid="wx-matchday-h2h"/;
  const pill = 'data-testid="wx-rival-h2h-pill"';
  expect(html).toMatch(jump);
  expect(html).toContain('Recorded sets: 1 won, 2 lost');
  expect(html.match(/data-testid="wx-rival-h2h-pill"/g)).toHaveLength(1);
  // A past pair's 1–2 can be mistaken for the score of the selected
  // forthcoming set. The compact EN picker must say wins/losses.
  const nextRival = matchIntent(state, {kind:'ordinary',name:'Nora & Sam'})!;
  const noir = render({...props,courtNoir:true,intent:nextRival});
  expect(noir).toMatch(/data-testid="wx-rival-h2h-pill"[^>]*>1W · 2L<\/span>/);
  expect(noir).toMatch(/data-testid="wx-rival-Nora &amp; Sam"[^>]*aria-pressed="true"/);
  expect(render({...props,courtNoir:false})).toMatch(/data-testid="wx-rival-h2h-pill"[^>]*>1–2<\/span>/);

  expect(html).toContain('Open rival profile in Career');
  expect(html).toContain('data-testid="wx-play-now"');
  expect(render({ ...props, pending: true })).not.toMatch(jump);
  expect(render({ ...props, disabled: true })).not.toMatch(jump);
  expect(render({ ...props, onInspectRival: undefined })).not.toMatch(jump);
  for (const guarded of [
    { ...props, intent: null },
    { ...props, intent: { ...intent, champion: true } },
    { ...props, intent: { ...intent, arenaEvent: 'glass' as const } },
    { ...props, intent: { ...intent, live: false } },
    { ...props, state: { ...state, trialPartner: 'partner_sofia' } },
    { ...props, state: prepareDeltaMatch(state, false, 'balanced', undefined, false, 'Mia & Leo') },
    { ...props, clubhouse: false },
  ]) {
    expect(render(guarded)).not.toMatch(jump);
    expect(render(guarded)).not.toContain(pill);
  }
  const unrecorded = matchIntent(state, { kind: 'ordinary', name: 'Nora & Sam' })!;
  expect(render({ ...props, intent: unrecorded })).not.toMatch(jump);
  expect(onInspectRival).not.toHaveBeenCalled();
  expect(await authority.read(fresh.row.careerId)).toEqual(fresh.row);
});

it('opens the existing technique review only from editable ordinary Live setup', async () => {
  const {fresh} = await createCareer();
  const state = fresh.save.delta;
  const intent = matchIntent(state,{kind:'ordinary',name:'Mia & Leo'});
  const props = {state, intent, clubhouse:true, premiumProgram:true, onReviewTechniques:noop};
  const marker='data-testid="wx-matchday-review-techniques"';
  const html = render(props, control);
  expect(html).toContain(marker);
  expect(html).toContain('Review techniques');
  expect(render({...props,ru:true,t:tRu},control)).toContain('Проверить приёмы');
  expect(render({...props,onReviewTechniques:undefined},control)).not.toContain(marker);
  expect(render({...props,pending:true},control)).not.toContain(marker);
  expect(render({...props,intent:{...intent!,champion:true}},control)).not.toContain(marker);
  expect(render({...props,state:prepareDeltaMatch(state,false,'balanced')},control)).not.toContain(marker);
});


it('keeps the exact opponent, plan and side after unequipping, not after a different or frozen setup', async () => {
  const {fresh} = await createCareer();
  const state = fresh.save.delta;
  const named = (name: string) => matchIntent(state,{kind:'ordinary',name});
  const learned: RpgState = {...freshRpg(),sets:1, learnedNetRush:true, activeNetRush:true,
    ranks:{power:0,agility:1,control:0,endurance:0}};
  const target = ordinaryTechniquePreparation(state,learned,named('Mia & Leo'),'net_pressure','right')!;
  expect(target).toMatchObject({rival:'Mia & Leo',plan:'net_pressure',side:'right',development:'live'});
  const unequipped = toggleNetRush(learned);
  expect(sameOrdinaryLivePreparation(target,
    ordinaryTechniquePreparation(state,unequipped,named('Mia & Leo'),'net_pressure','right'))).toBe(true);
  expect(sameOrdinaryLivePreparation(target,
    ordinaryTechniquePreparation(state,unequipped,named('Nora & Sam'),'net_pressure','right'))).toBe(false);
  expect(sameOrdinaryLivePreparation(target,
    ordinaryTechniquePreparation(state,unequipped,named('Mia & Leo'),'balanced','right'))).toBe(false);
  expect(ordinaryTechniquePreparation(state,{...learned,ranks:{...learned.ranks,agility:0}},
    named('Mia & Leo'),'net_pressure','right')).toBeUndefined();
  expect(ordinaryTechniquePreparation(prepareDeltaMatch(state,false,'balanced'),learned,
    named('Mia & Leo'),'net_pressure','right')).toBeUndefined();
});

it('keeps the learned-technique review tied to an explicit lawful ordinary Crown Live setup', async () => {
  const {fresh,authority}=await createCareer();
  const state={...fresh.save.delta,cleared:4,titles:4,localWins:0};
  const intent=matchIntent(state,{kind:'ordinary',name:'Bruno & Alba'},true)!;
  const rpg={...control,sets:1,learnedAngle:true,activeAngle:true};
  const project=(s=state,i=intent,explicit=true,r=rpg)=>ordinaryTechniquePreparation(s,r,i,'patient_defense','left',explicit);
  const exact=project();
  expect(exact).toMatchObject({rival:'Bruno & Alba',plan:'patient_defense',side:'left',development:'live',frontier:4});
  expect(sameOrdinaryLivePreparation(exact!,project(state,intent,true,{...rpg,activeAngle:false}))).toBe(true);
  expect(project(state,intent,false)).toBeUndefined();
  expect(project(state,{...intent,postCrownOrdinaryLive:undefined})).toBeUndefined();
  expect(project(state,{...intent,champion:true})).toBeUndefined();
  expect(project(state,{...intent,elite:true})).toBeUndefined();
  expect(project(state,{...intent,arenaEvent:'glass'})).toBeUndefined();
  expect(project(state,{...intent,rivalName:'Mia & Leo',ordinaryName:'Mia & Leo'})).toBeUndefined();
  expect(project({...state,trialPartner:'partner_sofia'})).toBeUndefined();
  expect(project(prepareDeltaMatch(state,false,'balanced',undefined,false,'Bruno & Alba'))).toBeUndefined();
  expect(project(state,intent,true,{...rpg,learnedAngle:false})).toBeUndefined();
  const props={state,intent,clubhouse:true,premiumProgram:true,integratedSporting:true,onReviewTechniques:noop};
  const marker='data-testid="wx-matchday-review-techniques"';
  expect(render(props,rpg)).toContain(marker);
  expect(render({...props,ru:true,t:tRu},rpg)).toContain('Проверить приёмы');
  for(const blocked of [
    {...props,onReviewTechniques:undefined},
    {...props,pending:true},
    {...props,disabled:true},
    {...props,intent:{...intent,postCrownOrdinaryLive:undefined}},
    {...props,intent:{...intent,champion:true}},
    {...props,intent:{...intent,arenaEvent:'glass' as const}},
  ]) expect(render(blocked,rpg)).not.toContain(marker);
  expect(await authority.read(fresh.row.careerId)).toEqual(fresh.row);
});


it('offers equipped Net Rush practice only on the exact local ready Crown Net Pressure setup', async () => {
  const {fresh,authority}=await createCareer();
  const state={...fresh.save.delta,cleared:4,titles:4,matchSeq:5,localWins:0};
  const intent=matchIntent(state,{kind:'ordinary',name:'Santi & Clara'},true)!;
  const earned=[1,2,3,4,5].reduce((s,id)=>creditSet(s,{id:String(id),won:false}),freshRpg());
  const learned=learnNetRush([1,2,3].reduce(s=>allocate(s,'agility'),earned));
  const equipped=toggleNetRush(learned);
  const props={state,intent,clubhouse:true,premiumProgram:true,integratedSporting:true,onReviewTechniques:noop};
  const local='http:'+'//localhost/playtest?staminaCareer1=1&rpgLive1=1&rpgDepth1=1';
  const practice='data-testid="wx-net-rush-practice"';
  try {
    vi.stubGlobal('location',new URL(local));
    const ready=render(props,equipped);
    expect(ready).toContain(practice);
    expect(ready).toContain('data-testid="wx-post-crown-live"');
    expect(ready).not.toContain('wx-own-warmup-dialog');
    expect(render(props,learned)).not.toContain(practice);
    expect(render({...props,plan:'balanced'},equipped)).not.toContain(practice);
    expect(render({...props,pending:true},equipped)).not.toContain(practice);
    expect(render({...props,intent:{...intent,postCrownOrdinaryLive:undefined}},equipped)).not.toContain(practice);
    for(const url of [local+'&proof=1',local.replace('localhost','example.test'), local.split('?')[0]!]){
      vi.stubGlobal('location',new URL(url));
      expect(render(props,equipped)).not.toContain(practice);
    }
  } finally { vi.unstubAllGlobals(); }
  expect(await authority.read(fresh.row.careerId)).toEqual(fresh.row);
});

it('reads a Crown Live plan with the actual earned technique and first return role, without preparing or promising contact', async () => {
  const {fresh,authority}=await createCareer();
  const state={...fresh.save.delta,cleared:4,titles:4,matchSeq:5,localWins:0};
  const earned=[1,2,3,4,5].reduce((s,id)=>creditSet(s,{id:String(id),won:false}),freshRpg());
  const rush=toggleNetRush(learnNetRush([1,2,3].reduce(s=>allocate(s,'agility'),earned)));
  const angle=toggleAngle(learnAngle(allocate(earned,'control')));
  const selected=matchIntent(state,{kind:'ordinary',name:'Santi & Clara'},true)!;
  const other=matchIntent(state,{kind:'ordinary',name:'Bruno & Alba'},true)!;
  const onPlay=vi.fn(), onStartLive=vi.fn();
  const props={state,intent:selected,clubhouse:true,premiumProgram:true,integratedSporting:true,onPlay,onStartLive};
  const cue='data-testid="wx-crown-equipped-technique"';
  const santi=render(props,rush), bruno=render({...props,intent:other},rush);
  expect(santi).toContain('volleys and smashes on any short lob');
  expect(bruno).toContain('front-corner volleys');
  expect(santi).toContain(cue);
  expect(santi).toContain('Net Rush II');
  expect(santi).toContain('only while both rivals stay back');
  expect(santi).toContain('First return position in their service games: Mateo');
  expect(render({...props,formation:{side:'left',select:noop}},rush)).toContain('First return position in their service games: You');
  const safe=render({...props,plan:'patient_defense'},rush);
  expect(safe).toContain('placement duels');
  expect(safe).toContain('A deeper start leaves more court to cover before the volley');
  const control=render({...props,plan:'balanced'},angle);
  expect(control).toContain('Soft Angle');
  expect(control).toContain('prepared short cross-court volley');
  expect(render({...props,ru:true,t:tRu},rush)).toContain('только если оба соперника остались в глубине');
  for(const blocked of [
    {...props,pending:true}, {...props,disabled:true}, {...props,integratedSporting:false},
    {...props,intent:{...selected,postCrownOrdinaryLive:undefined}},
    {...props,intent:{...selected,champion:true}},
    {...props,intent:{...selected,arenaEvent:'glass' as const}},
  ]) expect(render(blocked,rush)).not.toContain(cue);
  expect(render(props,learnNetRush(allocate(earned,'agility')))).not.toContain(cue);
  expect(render(props,{...rush,sets:0})).not.toContain(cue);
  expect(onPlay).not.toHaveBeenCalled();
  expect(onStartLive).not.toHaveBeenCalled();
  expect(await authority.read(fresh.row.careerId)).toEqual(fresh.row);
});

it('offers a real alternate opening for a named Unified opponent, without exposing it in protected preparations', async () => {
  const newCareer=(a:MemoryAuthority)=>new CandidateCareer(a,true,true,incExtension('phase2-200',2),true,false,{
    integratedRpgV1:true,integratedDepthPilot:true,staminaCareer:true,crownMastery:true,
    equipmentMastery:true,outfitStyles:true,outfitPacing:true,techniqueMastery:true,athleteDevelopment:3,
  });
  const a = new MemoryAuthority();
  const career = newCareer(a);
  const fresh = await career.open(careerStart);
  const state = fresh.save.delta;
  const intent=matchIntent(state,{kind:'ordinary',name:'Nora & Sam'})!;
  const onSelectPlan=vi.fn(), onPlay=vi.fn();
  const props = {state,intent,clubhouse:true,premiumProgram:true,integratedSporting:true,onSelectPlan,onPlay};
  const marker='data-testid="wx-use-alternate-opening"';
  try {
    vi.stubGlobal('window', {location:{pathname:'/playtest', hostname:'127.0.0.1', search:'?closedAlpha1=1&world7=1&career8=1'}});
    const read = render(props,fresh.save.rpg);
    expect(read).toContain(marker);
    expect(read).toContain('Use Defend');
    expect(read).toContain('Both pairs tend to play deeper');
    expect(read).toContain('more front court to cover');
    expect(read.match(/data-testid="wx-play-now"/g)).toHaveLength(1);
    const ru = render({...props,ru:true,t:tRu},fresh.save.rpg);
    expect(ru).toContain(marker);
    expect(ru).toContain('Выбрать: Защита');
    expect(render({...props,plan:'patient_defense'},fresh.save.rpg)).toContain('Use Net pressure');
    for (const update of [{pending:true}, {disabled:true}, {intent:null},
      {intent:{...intent,champion:true}},{intent:{...intent,elite:true}},
      {intent:{...intent,live:false}}, {integratedSporting:false},
      {intent:matchIntent(state,{kind:'ordinary',name:'Mia & Leo'})!}])
      expect(render({...props,...update},fresh.save.rpg)).not.toContain(marker);
    expect(render(props,control)).not.toContain(marker);
  } finally { vi.unstubAllGlobals(); }
  expect(onPlay).not.toHaveBeenCalled();
  expect(onSelectPlan).not.toHaveBeenCalled();
  expect(await a.read(fresh.row.careerId)).toEqual(fresh.row);
  expect(await career.write(fresh,{type:'prepare',args:[false,'patient_defense',undefined,false,'Nora & Sam'],courtSideV1:'right'})).toBe('applied');
  const saved=await career.open();
  const setup=preparedLiveSetup(saved.save.delta,saved.save.rpg)!;
  expect(setup).toMatchObject({unifiedAlphaV1:1,rivalName:'Nora & Sam',styles:{near:'defensive'},
    opponentPolicyV1:{far:['defensive_retriever','lob_specialist']}});
  expect(render({...props,state:saved.save.delta,intent:matchIntent(saved.save.delta)},saved.save.rpg)).not.toContain(marker);

  // Hold serve, rival, athlete, partner and explicit side constant. Only the
  // existing tactic changes what the actual Auto partner covers.
  const keep = newCareer(new MemoryAuthority());
  const keepFresh = await keep.open(careerStart);
  expect(await keep.write(keepFresh,{type:'prepare',args:[false,'net_pressure',undefined,false,'Nora & Sam'],courtSideV1:'right'})).toBe('applied');
  const keepSaved = await keep.open();
  const baseline=preparedLiveSetup(keepSaved.save.delta,keepSaved.save.rpg)!;
  expect(baseline.seed).toBe(setup.seed);
  expect(baseline.athletes).toEqual(setup.athletes);
  expect(baseline.opponentPolicyV1).toEqual(setup.opponentPolicyV1);
  const deeper=new LiveMatchRecorder(setup,CONVERGENCE_SCALE).newPoint();
  const closer=new LiveMatchRecorder(baseline,CONVERGENCE_SCALE).newPoint();
  expect(deeper.serve).toEqual(closer.serve);
  let maxDepthDelta=0;
  for(let i=0;i<240&&!deeper.result&&!closer.result;i++){
    deeper.step(null);
    closer.step(null);
    maxDepthDelta=Math.max(maxDepthDelta,Math.abs(deeper.athletes[1]!.z)-Math.abs(closer.athletes[1]!.z));
  }
  expect(maxDepthDelta).toBeGreaterThan(0.25);
});

it('offers a direct launch in the existing ordinary or title match preparation sheet only when the same court action exists', async () => {
  const {fresh} = await createCareer();
  const state = fresh.save.delta;
  const intent = matchIntent(state,{kind:'ordinary',name:'Mia & Leo'})!;
  const props = { state,intent,clubhouse:true,premiumProgram:true,courtNoir:true,rivalMemory:()=> <div>Scout</div> };
  try {
    visualPilot.on=true;
    vi.stubGlobal('window',{location:{pathname:'/playtest',hostname:'127.0.0.1',search:'?manualServiceCareer1=6&collectionMastery1=2&visualPilot1=1&unifiedPremiumTestV1=1&careerReputation1=1&authoredKitMotion1=1&racketRolesV1=1&rarityOverlapV1=1&regionalRotation1=1&worldDraw1=1&careerWorld1=1&unifiedCareerWorldV1=1&club4ChangeoverV1=1'}});
    const en=render(props);
    expect(en).toContain('data-testid="road11-prep-play"');
    expect(en.match(/data-testid="wx-play-now"/g)).toHaveLength(1);
    expect(render({...props,disabled:true})).toMatch(/data-testid="road11-prep-play"[^>]*disabled/);
    expect(render({...props,pending:true})).toMatch(/data-testid="road11-prep-play"[^>]*disabled/);
    expect(render({...props,intent:null})).not.toContain('road11-prep-play');
    expect(render({...props,intent:{...intent,live:false}})).not.toContain('road11-prep-play');
    expect(render({...props,quickRunning:true})).not.toContain('road11-prep-play');
    expect(render({...props,ru:true,t:tRu})).not.toContain('road11-prep-play');
    const title={...state,localWins:2};
    expect(render({...props,state:title,intent:matchIntent(title,{kind:'title'})})).toContain('data-testid="road11-prep-play"');
    expect(render({...props,state:prepareDeltaMatch(state,false,'balanced',undefined,false,'Mia & Leo')})).not.toContain('road11-prep-play');
  } finally {visualPilot.on=false;vi.unstubAllGlobals();}
});

it('shows the selected sponsor challenge in the current ordinary Matchday plan without changing Play or plan',async()=>{
 const {fresh}=await createCareer();
 const state={...fresh.save.delta,cleared:1,matchSeq:13};
 const intent=matchIntent(state)!;
 const challenge={status:'active' as const,badge:'Rayo 0/3',title:'Rayo Juice',detail:'Win 3 sets with Aggression · 18 sets left',task:'attack' as const,have:0,need:3,left:18};
 const props={state,intent,clubhouse:true,premiumProgram:true,courtNoir:true,rivalMemory:()=> <div>Scout</div>,sponsorChallenge:challenge};
 try{
   visualPilot.on=true;
   vi.stubGlobal('window',{location:{pathname:'/playtest',hostname:'127.0.0.1',search:'?manualServiceCareer1=6&collectionMastery1=2&visualPilot1=1&unifiedPremiumTestV1=1&careerReputation1=1&authoredKitMotion1=1&racketRolesV1=1&rarityOverlapV1=1&regionalRotation1=1&worldDraw1=1&careerWorld1=1&unifiedCareerWorldV1=1&club4ChangeoverV1=1'}});
   const h=render({...props,plan:'balanced'});
   expect(h).toContain('data-testid="wx-matchday-sponsor"');
   expect(h).toContain('Needs Aggression wins');
   expect(render({...props,plan:'net_pressure'})).toContain('Win with Aggression');
   expect(h.match(/data-testid="wx-play-now"/g)).toHaveLength(1);
   expect(render({...props,sponsorChallenge:undefined})).not.toContain('wx-matchday-sponsor');
   expect(render({...props,sponsorChallenge:{...challenge,status:'ready'}})).not.toContain('wx-matchday-sponsor');
   expect(render({...props,ru:true,t:tRu})).not.toContain('wx-matchday-sponsor');
 }finally{visualPilot.on=false;vi.unstubAllGlobals();}
});

it('puts Living title requirements after the existing direct Play, and keeps practice before optional or destructive controls on compound Matchday', async()=>{
 const {fresh}=await createCareer(),state=fresh.save.delta;
 const props={state,intent:matchIntent(state),clubhouse:true,premiumProgram:true,courtNoir:true,rivalMemory:()=> <div>Scout</div>};
 try{
   visualPilot.on=true;
   vi.stubGlobal('window',{location:{pathname:'/playtest',hostname:'127.0.0.1',search:'?manualServiceCareer1=6&collectionMastery1=2&visualPilot1=1&unifiedPremiumTestV1=1&careerReputation1=1&authoredKitMotion1=1&racketRolesV1=1&rarityOverlapV1=1&regionalRotation1=1&worldDraw1=1&careerWorld1=1&unifiedCareerWorldV1=1&club4ChangeoverV1=1'}});
   const html=render({...props,titleQualification:<div data-testid="test-title-requirements">Gear 0/1 · Compare owned shorts</div>},control);
   const play=html.indexOf('data-testid="wx-play-now"'),req=html.indexOf('data-testid="test-title-requirements"'),plan=html.indexOf('data-testid="wx-plan-balanced"');
   expect(play).toBeGreaterThan(-1);expect(req).toBeGreaterThan(play);expect(req).toBeLessThan(plan);
   expect(html.match(/data-testid="test-title-requirements"/g)).toHaveLength(1);
   expect(html.match(/data-testid="cw-practice-open"/g)).toHaveLength(1);
   const draft=prepareDeltaMatch(state,false,'balanced',undefined,false,'Mia & Leo');
   const saved=render({...props,state:draft,safeDraftExit:true},control);
   const resume=saved.indexOf('data-testid="wx-play-live"'),practice=saved.indexOf('data-testid="cw-practice-open"'),discard=saved.indexOf('data-testid="wx-cancel-prep"');
   expect(resume).toBeGreaterThan(-1);expect(practice).toBeGreaterThan(resume);expect(practice).toBeLessThan(discard);
   expect(saved.match(/data-testid="cw-practice-open"/g)).toHaveLength(1);
   expect(saved.indexOf('data-testid="cn-frozen-notes"')).toBeGreaterThan(discard);
   expect(saved).toContain('data-testid="wx-frozen-live-preparation"');
 }finally{visualPilot.on=false;vi.unstubAllGlobals();}
});

it('keeps compact remembered-plan tiles and the eligible Living Home body row in the same first-fold route', () => {
  const css=readFileSync(new URL('../careerWorld/courtNoirMatch.css',import.meta.url),'utf8');
  const scope=":has(> .cn-match-qualification[data-follow-tools] .lh-ready [data-testid='lh-ready-body']:enabled):has(.living-plans .cw-plan-own)";
  expect(css).toContain(scope+' .living-plans > button {');
  expect(css).toContain(scope+' .living-plans > button > .cw-plan-own {');
  expect(css).toContain('grid-template-rows: 22px auto;');
  expect(css).toContain(scope+' .cn-match-qualification .lh-ready {');
});

it('offers the same V7 game-plan selection in preparation before the lawful Play action, without a second save action',async()=>{
 const {fresh}=await createCareer();
 const state={...fresh.save.delta,archive:{...fresh.save.delta.archive!,rarityPoolV1:7 as const}};
 const intent=matchIntent(state,{kind:'ordinary',name:'Mia & Leo'})!;
 const props={state,intent,clubhouse:true,premiumProgram:true,courtNoir:true,rivalMemory:()=> <div>Scout</div>};
 try{
  visualPilot.on=true;
  vi.stubGlobal('window',{location:{pathname:'/playtest',hostname:'127.0.0.1',search:'?manualServiceCareer1=6&collectionMastery1=2&visualPilot1=1&unifiedPremiumTestV1=1&careerReputation1=1&authoredKitMotion1=1&racketRolesV1=1&rarityOverlapV1=1&regionalRotation1=1&worldDraw1=1&careerWorld1=1&unifiedCareerWorldV1=1&club4ChangeoverV1=1'}});
  const en=render(props);
  expect(en.match(/data-testid="wx-prep-plan-(balanced|net_pressure|patient_defense)"/g)).toHaveLength(3);
  expect(en.indexOf('data-testid="wx-prep-plan-net_pressure"')).toBeLessThan(en.indexOf('data-testid="road11-prep-play"'));
  expect(en.indexOf('data-testid="road11-prep-play"')).toBeLessThan(en.indexOf('data-testid="wx-opponent-selector"'));
  expect(render({...props,disabled:true})).toMatch(/data-testid="wx-prep-plan-net_pressure" disabled/);
  expect(render({...props,state:{...state,archive:{...state.archive,rarityPoolV1:6}}})).not.toContain('wx-prep-plan-net_pressure');
  expect(render({...props,ru:true,t:tRu})).not.toContain('wx-prep-plan-net_pressure');
 }finally{visualPilot.on=false;vi.unstubAllGlobals();}
});
