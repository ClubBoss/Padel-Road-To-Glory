import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { decodeCandidate, verifiedLivePpBlock, type CandidateSave } from '../liveSettlement/candidateSave';
import { LivingResult } from './LivingResult';
import { nextMatch, type NextMatch } from './waveX2Model';

const base=process.env.PADEL_RESULT_NATIVE_ROOT;
const noop=()=>{};
function authentic(file:string, hash:string) {
  const bytes=fs.readFileSync(path.resolve(base!,file));
  expect(createHash('sha256').update(bytes).digest('hex')).toBe(hash);
  const {row,claims}=JSON.parse(bytes.toString('utf8'));
  const save=decodeCandidate(row.payload)!;
  const result=save?.result;
  if(result?.source!=='live') throw new Error('native Live receipt required');
  expect(claims.find((c:{matchId:string})=>c.matchId===result.receipt.matchId)?.state).toBe('applied');
  return save;
}
const first=()=>authentic('../qa/earned-v4-browser/earned-result-raw.json',
  'f7bcf3d39633287b540f1c5c69e62458015df15c9631a593357b33ef519787b8');
const qualifier=()=>authentic('critical-path/regional-jersey-live/03-terminal.json',
  'fa1b72232e229cf31211004fffe5776e69bb6d7cbb502a64b5935f68416e1ce5');
const loss=()=>authentic('critical-path/d04-sofia-corrected-live/04-after-switch-terminal.json',
  'ba330de22a03975b5b6d4b971ba2230fdfd80ac3b72c582299f15b7a025399ef');

function render(s:CandidateSave, opts:{ ru?:boolean; off?:boolean; clubhouse?:boolean; noIntent?:boolean; score?:string; quick?:boolean; intent?:NextMatch }={}) {
  const result=s.result;
  if(result?.source!=='live') throw new Error('native Live receipt required');
  const {record,receipt}=result;
  const score=record.outcome.finalScore;
  const intent=opts.noIntent?undefined:opts.intent??nextMatch(s.delta);
  return renderToStaticMarkup(<LivingResult state={s.delta} liveRecord={record} nextIntent={intent} livePpBlock={verifiedLivePpBlock(s)}
    clubhouse={opts.clubhouse} premium2={!opts.off} experience explainRewardSource
    reward={{source:opts.quick?'canonical':'live',rival:record.setup.rivalName,scoreLabel:opts.score??(score.gamesPlayer+'–'+score.gamesOpponent),
      champion:record.setup.champion,won:record.outcome.winner==='near',cashCents:receipt.cashCents,xp:receipt.xp}}
    t={(en,ru)=>opts.ru?ru:en} ru={Boolean(opts.ru)}
    busy={false} equipFailed={false} nextLive={Boolean(intent?.live)}
    onEquip={noop} onViewGear={noop} onRematch={noop} onTrain={noop} onNext={noop} onHome={noop}/>);
}

describe.skipIf(!base)('premium result uses the retained, authentic career without replaying a match',()=>{
  it('compresses only the exact earned PP split; reward total and title intent stay intact',()=>{
    const save=qualifier();
    const standard=render(save), club=render(save,{clubhouse:true});
    expect(standard).not.toContain('club-result-breakdown');
    expect(club).toContain('club-result-breakdown');
    expect(club).toContain('+5 PP from sets (8/8)');
    expect(club).toContain('+6 PP from case');
    expect(club).toContain('+11');
    expect(club).toContain('Play title set · Camila &amp; Diego');
    expect(club).toContain('The item and bonus PP amount are random');
    expect(render(save,{clubhouse:true,score:'4–0'})).not.toContain('club-result-breakdown');
  });
  it('keeps the athlete identity and reward composition opt-in without changing the settled values',()=>{
    const save=qualifier();
    const club=render(save,{clubhouse:true});
    expect(club).toContain('data-club-result="true"');
    expect(club).toContain('bust-alex-192.webp');
    expect(club).toContain('data-testid="wx-athlete-xp"');
    expect(club).toContain('Play title set · Camila &amp; Diego');
    expect(render(save)).not.toContain('bust-alex-192.webp');
    expect(render(save)).not.toContain('data-club-result');
  });
  it('shows an actual first qualifier at 1/2 without claiming a title spot; direct play stays the same',()=>{
    const save=first();
    expect(save.delta.localWins).toBe(1);
    const before=render(save,{off:true}),after=render(save);
    expect(before).not.toContain('result-title-progress');
    expect(after).toContain('1/2');
    expect(after).toContain('One win to the title set');
    expect(after).toContain('Nora &amp; Sam');
    expect(after).toMatch(/data-testid="wx-reward-next"[^>]*aria-label="Play next set"/);
  });
  it('names the genuine title rival and re-labels the same existing play action after the actual second qualifier',()=>{
    const save=qualifier();
    const native=nextMatch(save.delta);
    expect(native).toMatchObject({champion:true,rivalName:'Camila & Diego',live:true});
    const before=render(save,{off:true}),after=render(save);
    expect(before).not.toContain('result-title-progress');
    expect(before).toMatch(/data-testid="wx-reward-next"[^>]*aria-label="Play next set"/);
    expect(after).toContain('2/2');
    expect(after).toContain('Title set unlocked');
    expect(after).toContain('Camila &amp; Diego');
    expect(after).toMatch(/data-testid="wx-reward-next"[^>]*aria-label="Play title set · Camila &amp; Diego"/);
    expect(after.match(/data-testid="wx-reward-next"/g)).toHaveLength(1);
    expect(render(save,{ru:true})).toContain('Титульный сет открыт');
  });
  it('does not claim progression on a loss, Quick, missing proof, stale score, or different real action',()=>{
    const save=qualifier();
    const actual=nextMatch(save.delta);
    for(const html of [render(loss()),render(save,{quick:true}),render(save,{noIntent:true}),render(save,{score:'4–0'}),
      render(save,{intent:{...actual,rivalName:'An unavailable pair'}}),render(save,{intent:{...actual,champion:false}})]){
      expect(html).not.toContain('result-title-progress');
      expect(html).not.toContain('Title set unlocked');
    }
  });
});
