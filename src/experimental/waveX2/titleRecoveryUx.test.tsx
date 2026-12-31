import { readFileSync } from 'node:fs';
import { localCareerUrl } from '../../../scripts/local-career-profile.mjs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { CollectionMasteryProvider, earnedRecord } from '../collectionMastery/context';
import { stageSetup } from '../livePractice/careerSetup';
import { CONVERGENCE_SCALE } from '../livePractice/sportingSetup';
import { playLiveSet } from '../liveSettlement/driver';
import { createArchiveCareer } from '../v10g/sportFirst';
import { prepareDeltaMatch } from '../w19/deltaEngine';
import { freshInc } from '../incrementalV02/state';
import { freshWorldBlock, type RivalMemory } from '../careerWorld/model';
import { freshRpg } from '../../lib/legacies/progression';
import { LivingResult } from './LivingResult';

const search=localCareerUrl({profile:'full',unifiedAlpha:true}).search+'&manualServiceCareer1=6&collectionMastery1=2&visualPilot1=1&unifiedPremiumTestV1=1&careerReputation1=1&authoredKitMotion1=1&racketRolesV1=1&rarityOverlapV1=1&regionalRotation1=1&worldDraw1=1&careerWorld1=1&unifiedCareerWorldV1=1&club4ChangeoverV1=1';
const noop=()=>{};
describe('settled title loss recovery choice',()=>{
  // Presentation fixture only. No career writes or claimed real match outcomes.
  const initial=createArchiveCareer(1000,'sport-stable'), state={...initial,matchSeq:5,localWins:2,wins:2};
  const rival='Inez & Dani';
  const base=playLiveSet(stageSetup('early').setup,CONVERGENCE_SCALE,'idle');
  const record={...base,slot:'1000:delta:5',setup:{...base.setup,seed:'1000:delta:5',seq:5,frontierIndex:0,champion:true,rivalName:rival,bo3Leg:undefined},outcome:{...base.outcome,winner:'far' as const,finalScore:{...base.outcome.finalScore,setsWonPlayer:0,setsWonOpponent:1,gamesPlayer:0,gamesOpponent:2}}};
  const memory:RivalMemory={first:[3,0,1,2],last:[5,0,0,2],run:-3,plans:{balanced:[0,3]},near:[3,0,1,2]};
  const world={...freshWorldBlock(state),rivals:{[rival]:memory}};
  const careerInc={...freshInc(state),world};
  const athleteRpg={...freshRpg(),xp:54};
  const reward={source:'live' as const,rival,champion:true,won:false,scoreLabel:'0–2',cashCents:672,xp:10};
  const render=(change:Partial<Parameters<typeof LivingResult>[0]>={})=>renderToStaticMarkup(
    <CollectionMasteryProvider value={{variant:2,record:earnedRecord('test',undefined)}}><LivingResult state={state} reward={reward} liveRecord={record} careerInc={careerInc}
      athleteRpg={athleteRpg} rpgGain={10} canSpendDevelopmentPoint onDevelopment={noop} clubhouse courtNoir explainRewardSource preserveLossTraining premium2 experience
      busy={false} equipFailed={false} nextLive onEquip={noop} onViewGear={noop} onRematch={noop} onTrain={noop} onNext={noop} onHome={noop} t={(en)=>en} ru={false} {...change}/></CollectionMasteryProvider>);
  it('offers one review action with the actual earned total while keeping direct rematch, without auto spending',()=>{
    vi.stubGlobal('window',{location:{pathname:'/playtest',hostname:'localhost',search},matchMedia:()=>({matches:false})});
    try {
      const html=render();
      expect(html).toContain('data-title-recovery="true"');
      expect(html).toContain('Review 4 skill points');
      expect(html.match(/data-testid="result-development"/g)).toHaveLength(1);
      expect(html.match(/data-testid="wx-reward-rematch"/g)).toHaveLength(1);
      const rematch=html.match(/<button[^>]*data-testid="wx-reward-rematch"[^>]*>/)?.[0];
      expect(rematch).not.toContain('autofocus');
      expect(rematch).toContain('data-title-recovery-secondary="true"');
      expect(html).toContain('The title set stays open');
      expect(html).toContain('+$6.72');
    } finally {vi.unstubAllGlobals();}
  });
  it('allows the review button full width despite the ordinary calm row width cap',()=>{
    const css=readFileSync(new URL('../careerWorld/courtNoirResult.css',import.meta.url),'utf8');
    expect(css).toMatch(/\.living-result-earned-development\[data-title-recovery\] > button \{[^}]*width: 100%;[^}]*max-width: none;/);
  });
  it('retains the ordinary earned-point row after a first title loss for compact diagnosis layout',()=>{
    vi.stubGlobal('window',{location:{pathname:'/playtest',hostname:'localhost',search},matchMedia:()=>({matches:false})});
    try {
      const ordinary=render({careerInc:{...careerInc,world:{...world,rivals:{[rival]:{...memory,run:-1}}}}});
      expect(ordinary).toMatch(/class="cr-road"[^>]*data-open="true"[^>]*data-lost="true"/);
      expect(ordinary).toContain('class="living-result-earned-development" data-testid="result-new-point">');
      expect(ordinary).toContain('data-testid="result-development">Use them now</button>');
      expect(ordinary).toMatch(/data-testid="cw-loss-(drill|practice)"/);
      expect(ordinary).not.toContain('data-title-recovery="true"');
      expect(render()).toContain('data-testid="result-new-point" data-title-recovery="true"');
    } finally {vi.unstubAllGlobals();}
  });
  it('does not promote recovery for a first title loss, insufficient points, unbound or restricted routes',()=>{
    vi.stubGlobal('window',{location:{pathname:'/playtest',hostname:'localhost',search},matchMedia:()=>({matches:false})});
    try {
      for (const change of [
        {careerInc:{...careerInc,world:{...world,rivals:{[rival]:{...memory,run:-1}}}}},
        {careerInc:{...careerInc,world:{...world,seq:4}}},
        {careerInc:{...careerInc,world:{...world,rivals:{[rival]:{...memory,last:[4,0,0,2] as const}}}}},
        {athleteRpg:{...athleteRpg,xp:10}},{athleteRpg:{...athleteRpg,xp:0}},
        {reward:{...reward,champion:false}}, {reward:{...reward,source:'canonical' as const}},
        {reward:{...reward,arenaEvent:'glass' as const}},{state:{...state,trialPartner:'partner_sofia'}},
        {state:prepareDeltaMatch(state,true,'balanced')},{onReturnClubRevisit:noop},
        {liveRecord:undefined},{liveRecord:{...record,slot:'other:delta:5'}}, {liveRecord:{...record,setup:{...record.setup,frontierIndex:1}}},
        {canSpendDevelopmentPoint:false},{onDevelopment:undefined},{onRematch:undefined},
        {busy:true},{problemText:'Reopen'},{ru:true},{courtNoir:false},
        {rankedEvent:{format:'cup' as const,tier:'open' as const,ordinal:1,active:true,open:noop}},
      ]) {
        expect(render(change)).not.toContain('data-title-recovery="true"');
      }
    } finally {vi.unstubAllGlobals();}
  });
});
