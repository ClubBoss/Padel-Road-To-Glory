import type { CandidateSave } from '../liveSettlement/candidateSave';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { readEconomyPilotCredits } from '../economyPilot/rewards';
import { teamRating } from './playerRating';
import { WEEK_SETS, type WorldEvidence, type WorldWeek } from './worldAscent';

/** Authority-backed observations for a purely simulated world. No sporting eligibility or rewards are granted. */
export type OrdinaryWorldSet = Readonly<{ seq:number; matchId:string; rival:string; won:boolean }>;
export type WorldLedgerV1 = Readonly<{
  v:1; identity:string; crownSeq:number; seenSeq:number;
  ordinary:readonly OrdinaryWorldSet[]; weeks:readonly WorldWeek[]; openRating:number;
}>;
const seq=(x:unknown):x is number=>typeof x==='number'&&Number.isSafeInteger(x)&&x>0;
const rating=(x:unknown):x is number=>seq(x)&&x<=2000;
const shape=(x:unknown,keys:readonly string[]):x is Record<string,unknown>=>!!x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));

/** Existing authenticated outcome sequence and Crown title authority; not a new result source. */
export function worldEvidence(save:CandidateSave):WorldEvidence|undefined {
  const d=save.delta,archive=d.archive;
  if(d.cleared<FRONTIERS.length||!archive?.economyPilotHistory||!readEconomyPilotCredits(d))return;
  const crown=archive.cases.filter(c=>c.kind==='earned'&&c.milestone===`milestone:title:${FRONTIERS.length}`);
  if(crown.length!==1)return;
  return {identity:save.identity,crownSeq:crown[0]!.seq,matchSeq:d.matchSeq,wins:archive.economyPilotHistory.wins};
}

const finalRival=(name:unknown)=>FRONTIERS.at(-1)?.ordinaryRivals.some(r=>r.name===name)===true;
/** Ordinary credited final-club sets, including repeat results and losses, sustain the long-term projection.
 * A weaker-club revisit, championship or Arena cannot be silently converted into a world-week observation.
 * Existing reward eligibility is deliberately independent: a repeat can be a legitimate ordinary set even
 * when its reward is classified as practice or shutout. */
function ordinaryLatest(save:CandidateSave):string|undefined {
  if(save.result?.source==='live'){
    const setup=save.result.record.setup;
    return !setup.champion&&!setup.clubRevisitV1&&setup.seq===save.delta.matchSeq&&setup.frontierIndex===FRONTIERS.length-1&&finalRival(setup.rivalName)?setup.rivalName:undefined;
  }
  const last=save.delta.last;
  return save.result?.source==='canonical'&&last&&!last.champion&&!last.arenaEvent&&finalRival(last.match.opponentName)?last.match.opponentName:undefined;
}

function validLedger(raw:unknown,save:CandidateSave,e:WorldEvidence):raw is WorldLedgerV1 {
  if(!shape(raw,['v','identity','crownSeq','seenSeq','ordinary','weeks','openRating'])||raw.v!==1||
    raw.identity!==e.identity||raw.crownSeq!==e.crownSeq||raw.seenSeq!==e.matchSeq||!rating(raw.openRating)||
    !Array.isArray(raw.ordinary)||!Array.isArray(raw.weeks)||raw.weeks.length!==Math.floor(raw.ordinary.length/WEEK_SETS))return false;
  const ordinary=raw.ordinary;
  let previous=e.crownSeq;
  for(const entry of ordinary){
    if(!shape(entry,['seq','matchId','rival','won'])||!seq(entry.seq)||entry.seq<=previous||entry.seq>e.matchSeq||
      typeof entry.matchId!=='string'||entry.matchId!==save.rpg?.earnedSets[entry.seq-1]||entry.won!==(e.wins[entry.seq-1]==='1')||
      !finalRival(entry.rival)||
      save.delta.archive?.economyPilotHistory?.sport.some(r=>r.seq===entry.seq)||
      save.delta.archive?.cases.some(c=>c.kind==='earned'&&c.seq===entry.seq&&c.milestone.startsWith('milestone:cup:')))return false;
    previous=entry.seq;
  }
  if(e.matchSeq>e.crownSeq&&(previous===e.matchSeq)!==Boolean(ordinaryLatest(save)))return false;
  if(previous===e.matchSeq&&e.matchSeq>e.crownSeq&&ordinary.at(-1)?.rival!==ordinaryLatest(save))return false;
  return raw.weeks.every((week,i)=>shape(week,['r','w'])&&rating(week.r)&&
    week.w===ordinary.slice(i*WEEK_SETS,(i+1)*WEEK_SETS).filter(s=>s.won).length);
}

/** Legacy crowned Vision saves have no durable journal. They can continue playing; no guessed backfill.
 * A present journal must be exact and never appears in an ordinary/control save. */
export function validWorldJournal(save:CandidateSave,allowed:boolean):boolean {
  if(!Object.hasOwn(save,'worldJournalV1'))return true;
  if(!allowed||save.visionLongTermV1!==3&&save.visionLongTermV1!==4&&save.visionLongTermV1!==5&&save.visionLongTermV1!==6&&save.visionLongTermV1!==7)return false;
  const e=worldEvidence(save);
  return !!e&&validLedger(save.worldJournalV1,save,e);
}

const projectedRating=(save:CandidateSave)=>Math.round(teamRating(save.delta,save.rpg,
  (save as CandidateSave & {inc?:{bonusEffort?:Record<string,number>}}).inc?.bonusEffort,3)*10);

/** Called exclusively inside the same settlement CAS as the earnings. No sidecar access, no extra transaction,
 * no revision/outcome replay. Only already-authenticated settlement data enters this journal. */
export function reconcileWorldJournal(before:CandidateSave,next:CandidateSave):CandidateSave {
  if(before.visionLongTermV1!==3&&before.visionLongTermV1!==4&&before.visionLongTermV1!==5&&before.visionLongTermV1!==6&&before.visionLongTermV1!==7)return next;
  const old=before.worldJournalV1;
  if(next.worldJournalV1!==old)throw new Error('World journal cannot be directly replaced');
  if(next.delta.matchSeq===before.delta.matchSeq)return next;
  if(next.delta.matchSeq!==before.delta.matchSeq+1||before.identity!==next.identity)throw new Error('World settlement chronology');
  const e=worldEvidence(next);
  if(!e){
    if(old||next.delta.cleared>=FRONTIERS.length)throw new Error('World settlement evidence unavailable');
    return next;
  }
  if(!old){
    // Existing already-crowned saves deliberately remain without a journal. Only a genuinely observed Crown starts one.
    if(before.delta.cleared>=FRONTIERS.length)return next;
    if(e.crownSeq!==e.matchSeq)throw new Error('World Crown boundary');
    const r=projectedRating(next);if(!rating(r))throw new Error('World rating projection');
    return {...next,worldJournalV1:{v:1,identity:e.identity,crownSeq:e.crownSeq,seenSeq:e.matchSeq,ordinary:[],weeks:[],openRating:r}};
  }
  if(!validWorldJournal(before,true)||old.seenSeq!==before.delta.matchSeq)throw new Error('World previous journal invalid');
  const rival=ordinaryLatest(next);
  const ordinary=rival?[...old.ordinary,{seq:e.matchSeq,matchId:next.rpg?.earnedSets[e.matchSeq-1]??'',rival,won:e.wins[e.matchSeq-1]==='1'}]:old.ordinary;
  const close=ordinary!==old.ordinary&&ordinary.length%WEEK_SETS===0;
  const r=close?projectedRating(next):old.openRating;
  if(!rating(r))throw new Error('World rating projection');
  const weeks=close?[...old.weeks,{r:old.openRating,w:ordinary.slice(-WEEK_SETS).filter(s=>s.won).length}]:old.weeks;
  const journal:WorldLedgerV1={...old,seenSeq:e.matchSeq,ordinary,weeks,openRating:r};
  if(!validLedger(journal,next,e))throw new Error('World settlement journal invalid');
  return {...next,worldJournalV1:journal};
}
