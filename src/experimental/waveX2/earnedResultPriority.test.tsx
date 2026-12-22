import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import { localCareerUrl } from '../../../scripts/local-career-profile.mjs';
import { availableSp, earnedSp } from '../../lib/legacies/progression';
import { decodeCandidate, verifiedLivePpBlock } from '../liveSettlement/candidateSave';
import { LivingResult } from './LivingResult';
import { matchIntent } from './waveX2Model';

const file=process.env.PADEL_SIGNED_FIRST_LOSS;
it.skipIf(!file)('prioritizes the actual signed first defeat earnings and earned progression before optional review in EN and RU',()=>{
  const bytes=readFileSync(file!);
  expect(createHash('sha256').update(bytes).digest('hex')).toBe('a2f66f19c85d7b57e5d8e7368b6a0a10d13ac8f850ddb8f4a5196013e31e956d');
  const {row,claims}=JSON.parse(bytes.toString('utf8'));
  const save=decodeCandidate(row.payload,true,true,2,true,true,true,true,false,true,3,'rpg3',false,true,true,2,false,false,false,true)!;
  expect(save).not.toBeNull();
  const result=save.result;
  if(result?.source!=='live'||!save.rpg||!result.preparationRpg)throw new Error('signed result required');
  expect(claims).toHaveLength(1);
  expect(claims[0]).toMatchObject({matchId:result.receipt.matchId,state:'applied'});
  expect(result.record.outcome.winner).toBe('far');
  expect(result.record.outcome.finalScore).toMatchObject({gamesPlayer:4,gamesOpponent:5});
  expect(earnedSp(save.rpg)-earnedSp(result.preparationRpg)).toBe(1);
  expect(availableSp(save.rpg)).toBeGreaterThan(0);
  const url=localCareerUrl({profile:'full',unifiedAlpha:true,closedAlpha:true,staminaCareer:true,careerMastery:true,unifiedA633:true,unifiedA633V2:true,premiumJourney:2 as unknown as boolean,clubRevisit:true,cashCommission:true,economyPilot:true,incremental3:true,assistedManual:true,sportingControlJourney:true});
  vi.stubGlobal('window',{location:url});
  try{
    const noop=()=>{};
    for(const ru of [false,true]){
      const html=renderToStaticMarkup(<LivingResult state={save.delta} reward={{source:'live',rival:'Mia & Leo',won:false,scoreLabel:'4–5',cashCents:result.receipt.cashCents,xp:result.receipt.xp}} liveRecord={result.record}
        rpgGain={save.rpg.xp-result.preparationRpg.xp} athleteRpg={save.rpg} newPoint canSpendDevelopmentPoint onDevelopment={noop}
        clubhouse premium2 experience explainRewardSource preserveLossTraining nextIntent={matchIntent(save.delta)} livePpBlock={verifiedLivePpBlock(save)}
        ru={ru} t={(en,local)=>ru?local:en} busy={false} equipFailed={false} nextLive onEquip={noop} onViewGear={noop} onRematch={noop} onTrain={noop} onNext={noop} onHome={noop}/>);
      expect(html).toContain('wx-result-score');
      expect(html).toContain('wx-result-career-reaction');
      expect(html).toContain('result-set-summary');
      expect(html).toContain('wx-reward-rematch');
      expect(html).toContain('wx-reward-train');
      expect(html.match(/data-testid="result-development"/g)).toHaveLength(1);
      for(const selector of ['class="x2-gains"','data-testid="result-development"']){
        expect(html.indexOf(selector)).toBeGreaterThan(html.indexOf('data-testid="wx-result-score"'));
        expect(html.indexOf(selector)).toBeLessThan(html.indexOf('data-testid="wx-result-career-reaction"'));
        expect(html.indexOf(selector)).toBeLessThan(html.indexOf('data-testid="result-set-summary"'));
      }
      expect(html).toContain('+$6');
      expect(html).toMatch(/data-testid="wx-athlete-xp">\+10</);
    }
  }finally{vi.unstubAllGlobals();}
});
