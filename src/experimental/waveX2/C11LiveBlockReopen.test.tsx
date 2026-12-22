import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { decodeCandidate, encodeCandidate, verifiedLivePpBlock, type CandidateSave } from '../liveSettlement/candidateSave';
import { createArchiveCareer } from '../v10g/sportFirst';
import { resultCaseOpportunity } from './resultCaseOpportunity';
import { LivingResult } from './LivingResult';

const evidenceRoot = process.env.PADEL_C11_NATIVE_EVIDENCE_ROOT;
const no = () => {};
function authentic(file: string, sha: string) {
  const raw=fs.readFileSync(path.join(evidenceRoot!,file));
  expect(createHash('sha256').update(raw).digest('hex')).toBe(sha);
  const {row,claims}=JSON.parse(raw.toString('utf8'));
  const save=decodeCandidate(row.payload)!;
  expect(save?.result?.source).toBe('live');
  expect(claims.find((c: {matchId:string})=>
    save.result?.source==='live'&&c.matchId===save.result.receipt.matchId)?.state).toBe('applied');
  return {save, row, claims};
}
const sequence8=()=>authentic('d04-sofia-corrected-live/04-after-switch-terminal.json',
  'ba330de22a03975b5b6d4b971ba2230fdfd80ac3b72c582299f15b7a025399ef');
const sequence9=()=>authentic('regional-jersey-live/03-terminal.json',
  'fa1b72232e229cf31211004fffe5776e69bb6d7cbb502a64b5935f68416e1ce5');

function result(save: CandidateSave, opts: {ru?:boolean; otherScore?:string; transient?:number; skipProof?:boolean; caseReview?:boolean} = {}) {
  if(save.result?.source!=='live')throw new Error('native Live receipt required');
  const {record,receipt}=save.result;
  const {gamesPlayer,gamesOpponent}=record.outcome.finalScore;
  return renderToStaticMarkup(<LivingResult state={save.delta} liveRecord={record}
    livePpBlock={opts.skipProof ? undefined : verifiedLivePpBlock(save)} resultPP={opts.transient}
    reward={{source:'live',rival:record.setup.rivalName,scoreLabel:opts.otherScore??(gamesPlayer+'–'+gamesOpponent),
      won:record.outcome.winner==='near',cashCents:receipt.cashCents,xp:receipt.xp}}
    explainRewardSource experience clubhouse={opts.caseReview} onReviewCase={opts.caseReview?no:undefined} ru={Boolean(opts.ru)} t={(en,local)=>opts.ru?local:en} busy={false}
    equipFailed={false} nextLive onTrain={no} onNext={no} onHome={no} onEquip={no} onViewGear={no} />);
}

it('keeps unverified and canonical values out of the Live block projection', () => {
  const delta=createArchiveCareer(1000,'sport-stable');
  const canonical: CandidateSave={schema:'padel.disposable-career',version:1,identity:String(delta.athlete.createdAtMs),
    delta,result:{source:'canonical'},reservation:null,interrupted:null};
  expect(verifiedLivePpBlock(canonical)).toBeUndefined();
});

describe.skipIf(!evidenceRoot)('unchanged native Regional qualifying archives (no new match)', () => {
  it('the real seq9 block reopens as +11 PP, separately +5 counted and +6 case; the prior loss is not a block', () => {
    const {save:prev,claims:earlier}=sequence8();
    const {save:won,claims:currentClaims,row}=sequence9();
    expect(won.identity).toBe(prev.identity);
    expect(currentClaims.slice(0,-1)).toEqual(earlier);
    expect(won.delta.last).toBeNull();
    expect([prev.delta.archive!.eligibleSets,won.delta.archive!.eligibleSets]).toEqual([7,8]);
    expect([prev.delta.archive!.ppHalf,won.delta.archive!.ppHalf]).toEqual([38,60]);
    expect(won.result?.source==='live'&&won.result.receipt.matchId).toBe('14abf720377ed7');
    expect(verifiedLivePpBlock(prev)).toBeUndefined();
    const html=result(won);
    expect(html).toContain('PP</span><strong>+11');
    expect(html).toContain('Counted set · 8/8 · +5 PP from sets');
    expect(html).toContain('Case bonus: +6 PP.');
    expect(result(won,{ru:true})).toContain('Зачётный сет · 8/8 · +5 PP за сеты');
    expect(encodeCandidate(won)).toBe(row.payload);
  });

  it('offers review only from the genuine sequence 9 reward that crosses the Sport case price',()=>{
    const {save:won,row}=sequence9(),{save:loss}=sequence8();
    if(won.result?.source!=='live')throw new Error('missing verified result');
    const r=won.result.record;
    const score=r.outcome.finalScore;
    const reward={source:'live' as const,rival:r.setup.rivalName,scoreLabel:`${score.gamesPlayer}–${score.gamesOpponent}`,
      won:r.outcome.winner==='near',cashCents:won.result.receipt.cashCents,xp:won.result.receipt.xp};
    const proof={record:r,block:verifiedLivePpBlock(won)};
    expect(resultCaseOpportunity(won.delta,reward,proof)).toEqual({tier:2,price:24,gainPP:11,beforePP:19,availablePP:30});
    expect(result(won,{caseReview:true})).toContain('data-testid="result-review-case"');
    expect(result(won,{caseReview:true,ru:true})).toContain('Посмотреть кейс экипировки');
    expect(result(loss,{caseReview:true})).not.toContain('data-testid="result-review-case"');
    expect(result(won,{caseReview:true,skipProof:true})).not.toContain('data-testid="result-review-case"');
    expect(result(won,{caseReview:true,otherScore:'4–0'})).not.toContain('data-testid="result-review-case"');
    expect(resultCaseOpportunity({...won.delta,archive:{...won.delta.archive!,ppHalf:70}},reward,proof)).toBeUndefined();
    expect(resultCaseOpportunity({...won.delta,archive:{...won.delta.archive!,cases:[...won.delta.archive!.cases,
      {kind:'sport',tier:2,seq:won.delta.matchSeq,draws:[],ppHalf:-48,cashCents:0}]}},reward,proof)).toBeUndefined();
    expect(encodeCandidate(won)).toBe(row.payload);
  });
  it('fails closed on unknown source, mismatched score, ambiguous cases and tampered signed context', () => {
    const won=sequence9().save;
    expect(won.result?.source).toBe('live');
    expect(result(won,{skipProof:true})).not.toContain('PP</span><strong>+11');
    expect(result(won,{otherScore:'4–0'})).not.toContain('PP</span><strong>+11');
    const alreadyKnown=result(won,{transient:11});
    expect(alreadyKnown).toContain('PP</span><strong>+11');
    expect(alreadyKnown).not.toContain('data-testid="wx-set-pp"');
    const wrongHistory: CandidateSave={...won,delta:{...won.delta,archive:{...won.delta.archive!,eligibility:'111111110'}}};
    expect(verifiedLivePpBlock(wrongHistory)).toBeUndefined();
    const wrongCarry: CandidateSave={...won,delta:{...won.delta,archive:{...won.delta.archive!,carryHalf:0}}};
    expect(verifiedLivePpBlock(wrongCarry)).toBeUndefined();
    const duplicateCase={...won,delta:{...won.delta,archive:{...won.delta.archive!,cases:[...won.delta.archive!.cases,won.delta.archive!.cases.at(-1)!]}}};
    expect(verifiedLivePpBlock(duplicateCase)).toBeUndefined();
    if(won.result?.source!=='live')throw new Error('missing Live result');
    const tampered: CandidateSave={...won,result:{...won.result,receipt:{...won.result.receipt,preparationDigest:'00000000000000'}}};
    expect(decodeCandidate(encodeCandidate(tampered))).toBeNull();
  });
});
