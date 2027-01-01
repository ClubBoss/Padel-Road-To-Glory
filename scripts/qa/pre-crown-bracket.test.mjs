import {describe,expect,it} from 'vitest';
import {makePreCrownToolkit} from './pre-crown-bracket.mjs';
import {preCrownInventory} from './pre-crown-inventory.mjs';

const kit=makePreCrownToolkit();
const seeds=['1796800400000','1796800400001','1796800400002'];
const policies=['opposite-seed','defender-final-bye','chapter-story'];
// Deliberately synthetic rank inputs and external verifier. These test transitions, not real ratings,
// sporting probabilities, settled match records or claims. Actual authority is a future dependency.
const fixture=identity=>{
 const pairs=preCrownInventory(identity);
 return {identity,edition:1,pairs,ratings:Object.fromEntries(pairs.map(p=>[p.id,100])),
   playerRating:100,band:{entry:80,low:90,high:110}};
};
const unwrap=r=>{expect(r.ok).toBe(true);return r.event;};
const external=(g,winnerId,i)=>({eventId:g.eventId,gameId:g.gameId,a:g.a,b:g.b,winnerId,receiptId:'structural-fixture-'+i});
describe('isolated pre-Crown QA bracket (not runtime)',()=>{
 it('uses existing generated and authored pool, deduplicated by pair identity and unordered names',()=>{
  for(const [i,identity] of seeds.entries()){
   const pairs=preCrownInventory(identity);
   expect(pairs).toHaveLength(100);
   expect(pairs.filter(p=>p.kind==='generated')).toHaveLength(81);
   expect(kit.inventory(pairs).pairs).toHaveLength([96,95,98][i]);
   const chosen=kit.inventory(pairs).pairs;
   expect(new Set(chosen.map(p=>p.name.split(' & ').sort().join('|'))).size).toBe(chosen.length);
   expect(kit.inventory([...pairs,{id:pairs[0].id,name:'Other & Rival',kind:'authored'}]).ok).toBe(false);
  }
 });
 it('requires external rank band, exact named anchor and a sufficient eligible pool',()=>{
  const f={...fixture(seeds[0]),chapter:0,policy:'chapter-story'};
  expect(kit.create({...f,playerRating:79}).reason).toBe('rank-entry');
  expect(kit.create({...f,ratings:{}}).reason).toBe('champion-rank-unavailable');
  const anchor=f.pairs.find(p=>p.name==='Inez & Dani');
  expect(kit.create({...f,ratings:{[anchor.id]:100}}).reason).toBe('insufficient-rated-pool');
  expect(kit.create({...f,band:undefined}).reason).toBe('invalid-rank-band');
 });
 for(const chapter of [0,1,2,3])for(const policy of policies){
  it('preserves one result per actual slot: chapter '+chapter+' '+policy,()=>{
   for(const identity of seeds){
    const f={...fixture(identity),chapter,policy};
    let event=unwrap(kit.create(f));
    const n=[4,8,8,16][chapter];
    expect(event.members).toHaveLength(n);
    expect(event.games).toHaveLength(n-1);
    expect(unwrap(kit.create({...f,pairs:[...f.pairs].reverse()}))).toEqual(event);
    expect(kit.summary(event).actualFinal).toBeNull();
    const first=kit.ready(event).find(g=>g.a==='you'||g.b==='you');
    expect(first).toBeDefined();
    const defeat=external(first,first.a==='you'?first.b:first.a,'loss');
    const lost=unwrap(kit.apply(event,defeat,()=>true));
    expect(kit.summary(lost).playerStatus).toBe('eliminated');
    expect(kit.ready(lost).some(g=>g.a==='you'||g.b==='you')).toBe(false);
    expect(kit.apply(event,defeat,()=>false).ok).toBe(false);
    expect(kit.apply(event,{...defeat,eventId:'other'},()=>true).ok).toBe(false);
    expect(kit.apply(event,{...defeat,gameId:event.finalGame},()=>true).ok).toBe(false);
    expect(kit.apply(event,{...defeat,winnerId:'not-a-member'},()=>true).ok).toBe(false);
    expect(kit.advanceStory(event,{eventId:event.eventId,gameId:first.gameId,decisionId:'no-player'},()=>true).ok).toBe(false);
    let counter=0;
    while(kit.ready(event).length){
     const game=kit.ready(event)[0], hasAnchor=[game.a,game.b].includes(event.anchorId), hasPlayer=[game.a,game.b].includes('you');
     const isStory=policy==='chapter-story'&&hasAnchor&&!hasPlayer&&!game.isFinal;
     if(isStory){
      const decision={eventId:event.eventId,gameId:game.gameId,decisionId:'structural-story-'+counter++};
      expect(kit.apply(event,external(game,event.anchorId,counter),()=>true).reason).toBe('explicit-story-advancement-required');
      expect(kit.advanceStory(event,{...decision,receiptId:'fake'},()=>true).ok).toBe(false);
      expect(kit.advanceStory(event,decision,()=>false).ok).toBe(false);
      const next=unwrap(kit.advanceStory(event,decision,()=>true));
      expect(next.results.at(-1)).toMatchObject({source:'curated-npc-advancement',decisionId:decision.decisionId,winnerId:event.anchorId});
      expect(next.results.at(-1)).not.toHaveProperty('receiptId');
      expect(next.results.at(-1)).not.toHaveProperty('score');
      expect(kit.advanceStory(next,decision,()=>true).ok).toBe(false);
      expect(kit.summary(next).gamesPlayed).toBe(kit.summary(event).gamesPlayed);
      event=next;
     } else {
      const winnerId=hasPlayer?'you':policy==='opposite-seed'&&hasAnchor?(game.a===event.anchorId?game.b:game.a):game.a;
      const r=external(game,winnerId,counter++);
      if(game.isFinal){
       expect(kit.summary(event).actualFinal).toBeNull();
       expect(kit.advanceStory(event,{eventId:event.eventId,gameId:game.gameId,decisionId:'no-final'},()=>true).ok).toBe(false);
       expect(kit.apply(event,r,()=>false).ok).toBe(false);
      }
      const next=unwrap(kit.apply(event,r,(result,binding)=>result.gameId===binding.gameId&&result.a===binding.a&&result.b===binding.b));
      expect(next.results.at(-1).source).toBe('external-verified');
      expect(kit.apply(next,r,()=>true).ok).toBe(false);
      event=next;
     }
    }
    const report=kit.summary(event);
    expect(report.resolvedSlots).toBe(n-1);
    expect(report.gamesPlayed+report.curatedAdvancements).toBe(n-1);
    expect(report.actualFinal.winnerId).toBe('you');
    expect(report.playerStatus).toBe('champion');
    expect(report.playerWins).toBe(report.playerSets);
    expect(report.playerSets).toBe(Math.log2(n)+(policy==='defender-final-bye'?1:0));
    expect([report.actualFinal.a,report.actualFinal.b].includes(event.anchorId)).toBe(policy!=='opposite-seed');
    expect(report.curatedAdvancements).toBe(policy==='chapter-story'?Math.log2(n)-1:0);
   }
  });
 }
});
