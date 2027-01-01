// QA only: no imports from production into this module, no save/claim/rank mutation. External verifier is supplied by the caller, never manufactured here.
export function makePreCrownToolkit(){
 const chapterSpecs=Object.freeze([
  {club:0,venue:'Municipal Club',entrants:4,champion:'Inez & Dani'},
  {club:1,venue:'Regional Clay Circuit',entrants:8,champion:'Camila & Diego'},
  {club:2,venue:'Coastal Masters',entrants:8,champion:'Valeria & Tomas'},
  {club:3,venue:'Champions Arena',entrants:16,champion:'Helena & Marco'}
 ]);
 const PLAYER='you';
 const canonicalName=name=>typeof name==='string'&&name.split(' & ').length===2?name.split(' & ').map(x=>x.trim().toLowerCase()).sort().join('|'):'';
 const cmp=(a,b)=>a<b?-1:a>b?1:0;
 const hash=(...parts)=>{let h=2166136261; for(const c of parts.join('|')){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0};
 const bad=reason=>({ok:false,reason});
 function inventory(rows){
   const ids=new Map(), chosen=new Map();
   for(const p of rows){
     const key=canonicalName(p.name);
     if(typeof p.id!=='string'||!p.id||p.id===PLAYER||!key||key.split('|')[0]===key.split('|')[1]||!['authored','generated'].includes(p.kind))return bad('invalid-pair');
     const old=ids.get(p.id);
     if(old&&(old.name!==p.name||old.kind!==p.kind))return bad('conflicting-id');
     ids.set(p.id,p);
   }
   const sorted=[...ids.values()].sort((a,b)=>cmp(a.kind,b.kind)||cmp(a.id,b.id));
   for(const p of sorted){const key=canonicalName(p.name);if(!chosen.has(key))chosen.set(key,{id:p.id,name:p.name,kind:p.kind});}
   return {ok:true,pairs:[...chosen.values()],deduplicated:rows.length-chosen.size};
 }
 const source=(id)=>({pairId:id});
 const winner=(gameId)=>({winnerOf:gameId});
 function create({chapter,edition,identity,policy,playerRating,band,pairs,ratings}){
   const spec=chapterSpecs[chapter];
   if(!spec||!Number.isSafeInteger(edition)||edition<1||typeof identity!=='string'||!identity||!['opposite-seed','defender-final-bye','chapter-story'].includes(policy))return bad('invalid-event');
   if(!band||![band.entry,band.low,band.high,playerRating].every(Number.isFinite)||band.low>band.high)return bad('invalid-rank-band');
   if(playerRating<band.entry)return bad('rank-entry');
   const all=inventory(pairs);
   if(!all.ok)return all;
   const anchor=all.pairs.find(p=>p.kind==='authored'&&canonicalName(p.name)===canonicalName(spec.champion));
   const eligible=p=>Object.hasOwn(ratings,p.id)&&Number.isFinite(ratings[p.id])&&ratings[p.id]>=band.low&&ratings[p.id]<=band.high;
   if(!anchor||!eligible(anchor))return bad('champion-rank-unavailable');
   
   const excludedUnknown=all.pairs.filter(p=>!Object.hasOwn(ratings,p.id)||!Number.isFinite(ratings[p.id])).length;
   const candidates=all.pairs.filter(p=>p.id!==anchor.id&&eligible(p)&&!chapterSpecs.some(s=>canonicalName(s.champion)===canonicalName(p.name)));
   candidates.sort((a,b)=>hash(identity,chapter,edition,a.id)-hash(identity,chapter,edition,b.id)||cmp(a.id,b.id));
   if(candidates.length<spec.entrants-2)return bad('insufficient-rated-pool');
   const chosen=candidates.slice(0,spec.entrants-2);
   const members=[{id:PLAYER,name:'You',kind:'player'},...chosen,anchor];
   // Binding includes exact immutable roster; no recompute after an event is created.
   const eventId=JSON.stringify([identity,chapter,edition,policy,band.entry,band.low,band.high,members.map(m=>m.id)]);
   let round=members.map(p=>source(p.id)); // player first, champion opposite half
   if(policy==='defender-final-bye')round[round.length-1]=null;
   const games=[];
   let depth=0;
   while(round.length>1){
     const next=[];
     for(let i=0;i<round.length;i+=2){
       const a=round[i],b=round[i+1];
       if(a===null||b===null){next.push(a??b);continue;}
       const id='r'+depth+'g'+i/2;
       games.push({id,depth,a,b});next.push(winner(id));
     }
     round=next;depth++;
   }
   let finalGame=round[0].winnerOf;
   if(policy==='defender-final-bye'){
     finalGame='defender-final';
     games.push({id:finalGame,depth,a:round[0],b:source(anchor.id)});
   }
   return {ok:true,event:{eventId,chapter,edition,identity,policy,venue:spec.venue,entrantCount:spec.entrants,anchorId:anchor.id,
      members,games,finalGame,band:{...band},ratingAtEntry:playerRating,excludedUnknown,deduplicated:all.deduplicated,results:[]}};
 }
 const resolve=(event,s)=>s.pairId??event.results.find(r=>r.gameId===s.winnerOf)?.winnerId;
 function ready(event){
   return event.games.filter(g=>!event.results.some(r=>r.gameId===g.id)).flatMap(g=>{
     const a=resolve(event,g.a),b=resolve(event,g.b);
     return a&&b?[{eventId:event.eventId,gameId:g.id,depth:g.depth,a,b,isFinal:g.id===event.finalGame}]:[];
   });
 }
 const storyPath=(event,game)=>event.policy==='chapter-story'&&!game.isFinal&&![game.a,game.b].includes(PLAYER)&&[game.a,game.b].includes(event.anchorId);
 function apply(event,result,verify){
   if(!result||(result.source!==undefined&&result.source!=='external-verified')||result.eventId!==event.eventId||typeof result.receiptId!=='string'||!result.receiptId||event.results.some(r=>r.receiptId===result.receiptId))return bad('binding-or-duplicate');
   const game=ready(event).find(g=>g.gameId===result.gameId);
   if(!game||game.a!==result.a||game.b!==result.b||![game.a,game.b].includes(result.winnerId))return bad('not-ready-or-invalid-winner');
   if(storyPath(event,game))return bad('explicit-story-advancement-required');
   if(typeof verify!=='function')return bad('not-externally-verified');
   try { if(verify(result,game)!==true)return bad('not-externally-verified'); }catch{return bad('verification-failed')}
   return {ok:true,event:{...event,results:[...event.results,{source:'external-verified',eventId:result.eventId,gameId:result.gameId,a:result.a,b:result.b,winnerId:result.winnerId,receiptId:result.receiptId}]}};
 }
 // A story beat is a curated NPC-only bracket advancement, explicitly NOT a played match, score, claim, win or rank award.
 // The separate caller authorization gate is for the story path, not a sporting result verifier.
 function advanceStory(event,decision,authorize){
   if(!decision||Object.keys(decision).sort().join('|')!=='decisionId|eventId|gameId'||decision.eventId!==event.eventId||
      typeof decision.decisionId!=='string'||!decision.decisionId||event.results.some(r=>r.decisionId===decision.decisionId))return bad('invalid-story-decision');
   const game=ready(event).find(g=>g.gameId===decision.gameId);
   if(!game||!storyPath(event,game))return bad('not-chapter-anchor-npc-path');
   if(typeof authorize!=='function')return bad('story-not-authorized');
   try{if(authorize(decision,game)!==true)return bad('story-not-authorized')}catch{return bad('story-authorization-failed')}
   return {ok:true,event:{...event,results:[...event.results,{source:'curated-npc-advancement',eventId:event.eventId,
     gameId:game.gameId,a:game.a,b:game.b,winnerId:event.anchorId,decisionId:decision.decisionId}]}};
 }
 function summary(event){
   const played=event.results.filter(r=>r.source==='external-verified'&&(r.a===PLAYER||r.b===PLAYER));
   const final=event.results.find(r=>r.source==='external-verified'&&r.gameId===event.finalGame);
   const playerStatus=played.some(r=>r.winnerId!==PLAYER)?'eliminated':final?.winnerId===PLAYER?'champion':'in-progress';
   return {eventId:event.eventId,chapter:event.chapter,entrants:event.entrantCount,policy:event.policy,venue:event.venue,anchorId:event.anchorId,
      gamesPlayed:event.results.filter(r=>r.source==='external-verified').length,curatedAdvancements:event.results.filter(r=>r.source==='curated-npc-advancement').length,resolvedSlots:event.results.length,totalSlots:event.games.length,playerStatus,playerSets:played.length,playerWins:played.filter(r=>r.winnerId===PLAYER).length,
      actualFinal:final?{a:final.a,b:final.b,winnerId:final.winnerId}:null,ready:ready(event),excludedUnknown:event.excludedUnknown,deduplicated:event.deduplicated};
 }
 return {chapterSpecs,inventory,create,ready,apply,advanceStory,summary};
}
