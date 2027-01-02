import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach,describe,expect,it,vi } from 'vitest';
import { localCareerUrl } from '../../../scripts/local-career-profile.mjs';
import type { MatchPlan } from '../../core/match/rallyTrace';
import { createArchiveCareer } from '../v10g/sportFirst';
import { DELTA_ARENA_EVENTS,type DeltaState } from '../w19/deltaEngine';
import { freshRoad } from '../longTerm/preCrownRoad';
import { freshAlphaRating } from '../liveSettlement/ratingLedger';
import { WaveX2Matchday } from '../waveX2/WaveX2Matchday';
import { listIntent } from '../waveX2/waveX2Model';
import { freshWorldBlock,type RivalMemory } from './model';
import { listDue,listOrder } from './ladder';
import { rivalKey } from './rivalIdentity';
import { listPlanReadout } from './worldRivalReadout';
import { ListBand,MatchStakes } from './CrownCard';
import { RatingProvider } from './ratingView';

const noop=()=>undefined;
const fixture=(wins:readonly MatchPlan[]=['balanced'])=>{
  // Pure projection fixture; not a signed save or a simulated title or win.
  const base=createArchiveCareer(1000,'sport-stable');
  const state:DeltaState={...base,cleared:4,titles:4,matchSeq:400,localWins:0,
    arenaMedals:[...DELTA_ARENA_EVENTS],roadV1:freshRoad('ladder'),
    athlete:{...base.athlete,economy:{...base.athlete.economy,ledgerVersion:2}}};
  const order=listOrder(String(state.athlete.createdAtMs));
  const memory:RivalMemory={first:[1,1,4,0],last:[1,1,4,0],best:[1,1,4,0],run:1,
    plans:Object.fromEntries(wins.map(p=>[p,[1,0]]))};
  const world={...freshWorldBlock(state),crown:{n:0,from:state.matchSeq+2,run:0,best:0,met:{}},
    rivals:wins.length?Object.fromEntries(order.map(p=>[rivalKey(state,p.name,p.id),memory])):{}};
  const row=listDue(state,world)!,intent=listIntent(state,row,true)!;
  return {state,row,intent,world};
};

afterEach(()=>vi.unstubAllGlobals());
describe('the selected plan consequence in Unified Alpha list rounds',()=>{
  it('names the remaining choices without changing the previous plan or the saved world',()=>{
    const {state,row,intent,world}=fixture(),before=JSON.stringify({state,row,intent,world});
    expect(row.round).toBe(2);
    const repeated=listPlanReadout(state,row,intent,'balanced',true);
    expect(repeated).toEqual({eligible:false,text:"A Standard win won't advance mastery. Win with Aggression or Defence for the whole set."});
    const fresh=listPlanReadout(state,row,intent,'net_pressure',true);
    expect(fresh).toEqual({eligible:true,text:'Mastery: win with Aggression and keep this plan for the set.'});
    const third=fixture(['balanced','patient_defense']);
    expect(third.row.round).toBe(3);
    expect(listPlanReadout(third.state,third.row,third.intent,'patient_defense',true)?.text).toContain('Win with Aggression for the whole set');
    expect(JSON.stringify({state,row,intent,world})).toBe(before);
  });
  it('does not claim a consequence for first-round, already won, wrong, unavailable or ordinary encounters',()=>{
    const {state,row,intent}=fixture();
    const first=fixture([]);
    expect(listPlanReadout(first.state,first.row,first.intent,'balanced',true)).toBeUndefined();
    expect(listPlanReadout(state,row,intent,'balanced',false)).toBeUndefined();
    expect(listPlanReadout({...state,roadV1:freshRoad()},row,intent,'balanced',true)).toBeUndefined();
    expect(listPlanReadout(state,{...row,beaten:true},intent,'balanced',true)).toBeUndefined();
    expect(listPlanReadout(state,row,{...intent,list:undefined},'balanced',true)).toBeUndefined();
    expect(listPlanReadout(state,row,{...intent,call:{...intent.call!,id:'n100'}},'balanced',true)).toBeUndefined();
    expect(listPlanReadout(state,row,{...intent,call:{...intent.call!,style:row.pair.style==='power'?'control':'power'}},'balanced',true)).toBeUndefined();
    expect(listPlanReadout(state,row,{...intent,rivalName:'Another pair'},'balanced',true)).toBeUndefined();
    expect(listPlanReadout(state,row,{...intent,postCrownOrdinaryLive:undefined},'balanced',true)).toBeUndefined();
    expect(listPlanReadout(state,row,undefined,'balanced',true)).toBeUndefined();
  });
  it('renders one dynamic consequence in either existing stakes caption, without adding any action',()=>{
    const {state,row,intent}=fixture(),readout=listPlanReadout(state,row,intent,'balanced',true)!;
    const plain=renderToStaticMarkup(<MatchStakes ground={0} list={row}/>);
    expect(plain).not.toContain('cw-list-plan-consequence');
    expect(plain).toContain('Win with Aggression or Defence');
    for(const html of [
      renderToStaticMarkup(<MatchStakes ground={0} list={row} planReadout={readout}/>),
      renderToStaticMarkup(<ListBand row={row} planReadout={readout}/>),
    ]){
      expect(html).toContain('data-eligible="false"');
      expect(html).toContain('aria-live="polite"');
      expect(html.match(/data-testid="cw-list-plan-consequence"/g)).toHaveLength(1);
      expect(html).not.toContain('<button');
      expect(html).toContain('Round 2');
    }
  });
  it('appears beside the actual Matchday Play, leaving the selected radio and legal launch unchanged',()=>{
    const {state,row,intent}=fixture();
    const url=localCareerUrl({profile:'full',unifiedAlpha:true});
    vi.stubGlobal('window',{location:url,matchMedia:()=>({matches:false})});
    vi.stubGlobal('location',url);
    const ledger=freshAlphaRating('fixture','hybrid','ladder'),onSelectPlan=vi.fn(),onPlay=vi.fn();
    const render=(plan:MatchPlan,alpha=true)=>renderToStaticMarkup(<RatingProvider value={alpha?{ledger,disabled:false,askForfeit:noop}:undefined}>
      <WaveX2Matchday playtest living liveOnly clubhouse integratedSporting premiumProgram courtNoir
        state={state} listRow={row} intent={intent} plan={plan} ru={false} t={en=>en} rivalMemory={()=>null}
        disabled={false} pending={false} canPlayLive={false}
        onSelectPlan={onSelectPlan} onPlay={onPlay} onQuick={noop} onStartLive={noop} onCanonical={noop}
        onDiscard={noop} onRecover={noop} onStartTour={noop} onCancelTour={noop}/>
    </RatingProvider>);
    const stale=render('balanced'),eligible=render('patient_defense');
    expect(stale).toContain('data-testid="cw-list-plan-consequence" data-eligible="false"');
    expect(eligible).toContain('data-testid="cw-list-plan-consequence" data-eligible="true"');
    expect(stale).toMatch(/aria-checked="true"[^>]*data-testid="wx-plan-balanced"/);
    expect(eligible).toMatch(/aria-checked="true"[^>]*data-testid="wx-plan-patient_defense"/);
    for(const html of [stale,eligible]){
      expect(html.match(/data-testid="wx-post-crown-live"/g)).toHaveLength(1);
      expect(html).toMatch(/data-testid="wx-post-crown-live"[^>]*aria-describedby="[^"]*cw-list-plan-consequence/);
      expect(html.indexOf('data-testid="cw-list-plan-consequence"')).toBeLessThan(html.indexOf('data-testid="wx-post-crown-live"'));
      expect(html).not.toContain('data-testid="wx-play-event"');
    }
    expect(render('balanced',false)).not.toContain('cw-list-plan-consequence');
    expect(onSelectPlan).not.toHaveBeenCalled();expect(onPlay).not.toHaveBeenCalled();
  });
});
