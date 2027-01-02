import {pilotLateEntitledPP,pilotEliteEntitledPP,pilotRewardForSet} from '../../src/experimental/economyPilot/rewards';
import {taskPPAmount,taskPPHomeAmount} from '../../src/experimental/careerWorld/taskPPTest';
import {RARITY_POOL_PRICE} from '../../src/experimental/bplus/rarityPool';
/**
 * Unified Alpha TEST (docs/unified-alpha-journey.md): one career from the first set past the Crown, every set on court by Auto,
 * with the saved rows of chosen moments for the browser checks and a line per set after the Arena.
 * Use a fresh output folder. The rolling <strategy>-<career>-pre-arena-checkpoint.json
 * includes the signed payload, exact source/policy/cursor and log prefix. Copy
 * this single file to durable private storage periodically. Resume with
 * RESUME=<checkpoint file> and the same strategy/career on the same clean source.
 * PRE_ARENA_CAP=<set number> optionally stops a short QA proof; default unchanged.
 * FROM=<normal-crown.json> SETS=<transition seq> remains the original Arena-to-world
 * continuation only. POST_RESUME=<post-Arena witness> is supported exclusively
 * for the fair comparable normal policy (no tours/calls/list/league), after
 * checking exact source, authentic settled save, policy identity, and every
 * ledger/log claim. Other mid-world/tour checkpoints remain unsupported.
 * Run: node --import tsx --import ./scripts/collection-mastery/ignore-assets.mjs --import ./scripts/qa/replay-once.mjs scripts/qa/alpha-journey.ts <out folder> <normal|none> [career 0-2] [sets after the Crown, or sets in all for none]
 */
import { appendFileSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { courtClock,newGame, playCareer, type PreCrownPlay } from '../economy-pilot/playable';
import { MemoryAuthority } from '../../src/experimental/liveSettlement/authority';
import { CANDIDATE_SLOT, encodeCandidate } from '../../src/experimental/liveSettlement/candidateSave';
import { titleGates } from '../../src/experimental/liveSettlement/ratingLaws';
import { ratedWorldChoices } from '../../src/experimental/longTerm/ratedWorldChoices';
import { archiveTier } from '../../src/experimental/bplus/archive';
import { smoothAdvance,smoothCount,smoothQualified } from '../../src/experimental/economyPilot/comparableEconomy';
import { alphaInterludes,alphaStoryCount } from '../../src/experimental/careerWorld/alphaStoryContent';
import { cupTitles } from '../../src/experimental/careerReputation/model';
import { ROAD_TITLE_AT } from '../../src/experimental/longTerm/preCrownRoad';
import { ROAD_MARKS } from './pre-crown-strength';
import { LIVING_AXES, livingLevel } from '../../src/experimental/livingHome/rules';
import { availableSp, type RpgState } from '../../src/lib/legacies/progression';
import { buySkillRank } from '../../src/experimental/skillWeb/careerPlan';
import { NODES } from '../../src/experimental/skillWeb/manifest';
import { ALPHA_RATING_PROFILE,earnedRatingPeak } from '../../src/experimental/liveSettlement/ratingLedger';
import type { IncSave } from '../../src/experimental/incrementalV02/extension';

const [out = '/tmp/alpha-journey', strategy = 'normal', which = '0', more = '200'] = process.argv.slice(2);
if (!['normal', 'none'].includes(strategy)) throw new Error('strategy: normal or none');
mkdirSync(out, { recursive: true });
assert(process.env.WORLD_RATING_TEST===undefined||process.env.WORLD_RATING_TEST==='1','WORLD_RATING_TEST must be 1 or absent');
const worldRating=process.env.WORLD_RATING_TEST==='1';
assert(process.env.COMPARABLE_RATING_TEST===undefined||process.env.COMPARABLE_RATING_TEST==='4','COMPARABLE_RATING_TEST must be 4 or absent');
const comparable=process.env.COMPARABLE_RATING_TEST==='4';
assert(!worldRating||!comparable,'Choose only one TEST law');
const profileLaw=comparable?'world-comparable-elo':worldRating?'world-ladder':'hybrid';
const checkpointPolicy=comparable?'alpha-journey-comparable-fair-v4':worldRating?'alpha-journey-world-rating-v1':'alpha-journey-v1';
const marks = { ...ROAD_MARKS, unifiedAlphaTestV1: 1, skillWeb: 2, rarityPoolV1: 7, equipmentBalanceV1: 1, ratingLaw: profileLaw, roadField: 'ladder',...(comparable?{comparableEconomy:3 as const}:{}) } as const;
const born = Date.UTC(2026, 11, 28, 8) + Number(which) * 7_919_000;

function perks(rpg: RpgState, _n: number, save: IncSave): RpgState {
  if (strategy === 'none' || !rpg.skillWebV1) return rpg;
  const own = Object.fromEntries(LIVING_AXES.map(a => [a, livingLevel(save.delta, a)])) as Parameters<typeof buySkillRank>[2];
  let web = rpg.skillWebV1;
  for (let bought = true; bought;) {
    bought = false;
    for (const rank of [1, 2, 3, 4, 5]) for (const node of NODES) {
      if ((web.ranks[node.id] ?? 0) !== rank - 1) continue;
      const next = buySkillRank(web, rpg.xp, own, node.id, rank);
      if (next) { web = next; bought = true; }
    }
  }
  return web === rpg.skillWebV1 ? rpg : { ...rpg, skillWebV1: web };
}
const startedAt=Date.now(),cpuStarted=process.cpuUsage();
let elapsedWallBefore=0,elapsedCpuBefore=0;
const state = (save: IncSave) => ({
  attributes: Object.fromEntries(LIVING_AXES.map(a => [a, livingLevel(save.delta, a)])),
  rating: save.ratingV1?.rating, club: save.delta.cleared + 1, sp: save.rpg ? availableSp(save.rpg) : 0,
  ...(comparable?(()=>{const ledger=save.ratingV1!,entry=ledger.log.at(-1)!,a=save.delta.archive!,smooth=a.comparableEconomyV1!;
    assert(save.result?.source==='live'&&entry.t==='match'&&entry.matchId===save.result.receipt.matchId&&smooth.receipts.at(-1)?.matchId===entry.matchId);
    const prior=JSON.parse(JSON.parse(save.result.preparation).payload);
    const before=prior.archive.comparableEconomyV1,latest=smooth.receipts.at(-1)!;
    assert(smooth.v===3&&before.v===3,'Explicit-only profile marker differs');
    const pp=smoothAdvance(before.carryQuarter,smoothCount(before.receipts),latest,archiveTier(prior.cleared),smooth.v);
    const earnedCases=a.cases.slice(prior.archive.cases.length);
    const newTasks=a.taskPPV1?.receipts.slice(prior.archive.taskPPV1?.receipts.length??0)??[];
    const taskEarned=newTasks.reduce((sum,r)=>sum+taskPPAmount(r),0);
    assert(a.taskPPV1?.v===2&&prior.archive.taskPPV1?.v===2&&Array.isArray(a.taskPPV1.home)&&!a.taskPPV1.pending,'Direct task ledger missing or deferred');
    assert(newTasks.every(r=>!r.deferred),'Direct task receipt cannot defer');
    const home=a.taskPPV1.home;
    const homeAfterPrep=home.slice(prior.archive.taskPPV1.home.length);
    const homeAfterPrepPP=homeAfterPrep.reduce((sum,r)=>sum+taskPPHomeAmount(r),0);
    const previousHomeCount=(rows.at(-1) as {homeReceiptCount?:number}|undefined)?.homeReceiptCount??0;
    const newHome=home.slice(previousHomeCount);
    assert(home.length>=previousHomeCount&&newHome.every(r=>r.seq<=save.delta.matchSeq),'Home receipt cursor differs');
    const homeEarned=newHome.reduce((sum,r)=>sum+taskPPHomeAmount(r),0);
    const pilot=pilotRewardForSet(save.delta,save.delta.matchSeq),eliteAll=pilotEliteEntitledPP(save.delta),lateAll=pilotLateEntitledPP(save.delta);
    const caseNet=earnedCases.reduce((sum,c)=>sum+c.ppHalf,0);
    const caseBonus=a.cases.reduce((sum,c)=>sum+(c.masteryChest?.bonusPpHalf??Math.max(0,c.ppHalf)),0)/2;
    const caseSpend=a.cases.reduce((sum,c)=>sum+(c.masteryChest?.pricePpHalf??Math.max(0,-c.ppHalf)),0)/2;
    const taskMatchAll=(a.taskPPV1.receipts??[]).reduce((sum,r)=>sum+taskPPAmount(r),0);
    const taskHomeAll=home.reduce((sum,r)=>sum+taskPPHomeAmount(r),0);
    const taskAll=taskMatchAll+taskHomeAll;
    const walletBeforePurchases=a.ppHalf-earnedCases.filter(c=>c.kind==='sport'||c.kind==='focus').reduce((sum,c)=>sum+c.ppHalf,0);
    assert(pp.awardHalf===0&&smooth.carryQuarter===0&&a.carryHalf===0&&lateAll===0&&pilot.latePP===0&&smoothQualified(smooth.receipts,a.economyPilotHistory!.wins,smooth.v).xp===0,'Unexpected recurring match-count or qualified-XP PP');
    assert.equal(a.ppHalf-prior.archive.ppHalf,caseNet+2*(taskEarned+homeAfterPrepPP+pilot.elitePP),'Unexplained PP change between signed preparation and observed settled state');
    assert.equal(a.ppHalf,2*(caseBonus+taskAll+eliteAll-caseSpend),'PP source ledger did not reconcile');

    const cups={titles:cupTitles(save.rankedCupV1),open:[]};
    return {peak:earnedRatingPeak(ledger.log),opponentId:entry.opponentId,reference:entry.foe,change:entry.change,claim:entry.matchId,
      ranked:save.result.record.setup.comparableRankedV1===1,format:latest.format,score:save.result.record.outcome.finalScore,
      cashReceipt:save.result.receipt.cashCents,xpReceipt:save.result.receipt.xp,archiveEligible:a.eligibility?.at(-1),smoothMark:latest.mark,
      smoothCount:pp.count,basePp:pp.awardHalf/2,carryQuarter:smooth.carryQuarter,qualified:smoothQualified(smooth.receipts,a.economyPilotHistory!.wins,smooth.v).xp,
      walletPP:a.ppHalf/2,walletBeforePurchases:walletBeforePurchases/2,casePricePP:RARITY_POOL_PRICE,
      affordable:walletBeforePurchases>=2*RARITY_POOL_PRICE,grossEarnedPP:caseBonus+taskAll+eliteAll,caseBonusPP:caseBonus,caseSpendPP:caseSpend,taskPP:taskEarned+homeEarned,taskMatchPP:taskEarned,taskHomePP:homeEarned,taskMatchAllPP:taskMatchAll,taskHomeAllPP:taskHomeAll,taskAllPP:taskAll,homeReceiptCount:home.length,explicitHomeTaskReceipts:newHome,
      elitePP:pilot.elitePP,eliteAllPP:eliteAll,latePP:lateAll,explicitTaskReceipts:newTasks,explicitCaseReceipts:earnedCases.map(c=>({kind:c.kind,seq:c.seq,tier:c.tier,ppHalf:c.ppHalf,...(c.masteryChest?{bonusPpHalf:c.masteryChest.bonusPpHalf,pricePpHalf:c.masteryChest.pricePpHalf}:{}),...(c.kind==='earned'?{milestone:c.milestone}:{})})),cash:save.delta.athlete.economy.cashCents,owned:a.owned.length,equipped:Object.keys(a.equipped).length,
      cases:a.cases.filter(c=>c.seq===save.delta.matchSeq).map(c=>({kind:c.kind,...(c.kind==='earned'?{milestone:c.milestone}:{})})),
      titles:cups.titles,story:alphaStoryCount(save.delta,ledger,cups,false),moments:alphaInterludes(save.delta,ledger,cups,false).map(m=>m.id),
      wallMs:elapsedWallBefore+Date.now()-startedAt,cpuMs:elapsedCpuBefore+(process.cpuUsage(cpuStarted).user+process.cpuUsage(cpuStarted).system)/1000,
      steps:courtClock.steps,points:courtClock.points};
  })():{}),
});
/** The career's stored row, as the browser keeps it. */
async function keep(name: string, save: IncSave) {
  const row = await new MemoryAuthority().adopt(CANDIDATE_SLOT, encodeCandidate(save));
  writeFileSync(join(out, `${strategy}-${name}.json`), JSON.stringify(row));
}
const log = (row: object) => appendFileSync(join(out, `${strategy}-${which}.jsonl`), JSON.stringify(row) + '\n');
const living = strategy === 'none' ? { train: false as const, gear: false as const } : {};
const life = { comparable,reputation: true, projects: true, clips: true, world: true, unified: true, life: true, court: true, living, main: true, season: 12, v7: true };
const share = strategy === 'none' ? 0 : .6, KEEP = new Set(strategy === 'none' ? [20, 60, 110, 170] : [1, 4, 12, 30, 60]);
const kept: Promise<void>[] = [];
// A checkpoint is QA-only. The signed payload remains the ordinary candidate
// envelope; metadata identifies exactly the deterministic pre-Arena policy.
const checkpointPath = join(out, `${strategy}-${which}-pre-arena-checkpoint.json`);
const logPath = join(out, `${strategy}-${which}.jsonl`);
const source = () => {
  const run = (...args: string[]) => execFileSync('git', args, { cwd: new URL('../..', import.meta.url), encoding: 'utf8' }).trim();
  run('diff', '--quiet', 'HEAD', '--');
  return { commit: run('rev-parse', 'HEAD'), tree: run('rev-parse', 'HEAD^{tree}') };
};
const sha = (value: string) => createHash('sha256').update(value).digest('hex');
type PreArenaCheckpoint = Readonly<{ version: 1; phase: 'pre-arena'; source: ReturnType<typeof source>; strategy: string; which: string;
  born: number; seq: number; clockMs: number; policy: 'alpha-journey-v1'|'alpha-journey-world-rating-v1'|'alpha-journey-comparable-fair-v4'; payload: string; payloadSha: string; rows: readonly (object & { n: number })[]; rowsSha: string }>;
const atomicWrite = (file: string, data: string) => {
  writeFileSync(file + '.tmp', data);
  renameSync(file + '.tmp', file);
};
const rows: (object & { n: number })[] = [];
function checkpoint(save: IncSave, pin: ReturnType<typeof source>) {
  const payload = encodeCandidate(save);
  const record: PreArenaCheckpoint = { version: 1, phase: 'pre-arena', source: pin, strategy, which, born, seq: save.delta.matchSeq,
    clockMs: save.delta.clockMs, policy: checkpointPolicy, payload, payloadSha: sha(payload), rows, rowsSha: sha(JSON.stringify(rows)) };
  atomicWrite(checkpointPath, JSON.stringify(record));
}
async function resume(pin: ReturnType<typeof source>): Promise<IncSave | undefined> {
  if (!process.env.RESUME) return;
  const c = JSON.parse(readFileSync(process.env.RESUME, 'utf8')) as PreArenaCheckpoint;
  assert(c.version === 1 && c.phase === 'pre-arena' && c.policy === checkpointPolicy, 'Only a pre-Arena checkpoint from this QA runner is resumable');
  assert.deepEqual(c.source, pin, 'Checkpoint source differs');
  assert(c.strategy === strategy && c.which === which && c.born === born, 'Checkpoint career/policy differs');
  assert.equal(sha(c.payload), c.payloadSha, 'Signed payload hash differs');
  assert.equal(sha(JSON.stringify(c.rows)), c.rowsSha, 'Checkpoint log hash differs');
  assert(Number.isSafeInteger(c.seq) && c.seq > 0 && c.rows.length === c.seq && c.rows.every((row, index) => row.n === index + 1), 'Checkpoint sequence differs');
  const authority = new MemoryAuthority();
  await authority.adopt(CANDIDATE_SLOT, c.payload);
  // Same profile/authority as playCareer, not a separate permissive decoder.
  const game = newGame(authority, 'rpg3', false, false, 2, true, true, true, true, false, true, false, false, true, true, marks);
  const opened = await game.open(born), save = opened.save as IncSave;
  assert.equal(opened.row.payload, c.payload, 'Opened payload differs');
  assert(save.delta.athlete.createdAtMs === born && save.delta.matchSeq === c.seq && save.delta.clockMs === c.clockMs &&
    save.rpg?.sets === c.seq && save.ratingV1?.profile === ALPHA_RATING_PROFILE && save.ratingV1.law===profileLaw && save.ratingV1.log.length === c.seq && (!comparable||save.delta.archive?.comparableEconomyV1?.v===3&&save.delta.archive.comparableEconomyV1.receipts.length===c.seq) &&
    save.result?.source === 'live' && save.result.receipt.seq === c.seq &&
    !save.delta.draft && save.reservation === null && !save.interrupted && !save.delta.tour?.active && save.delta.cleared <= 4 &&
    !save.rankedCupV1 && !save.rankedWorldV1, 'Not a settled pre-Arena Alpha cursor');
  rows.push(...c.rows);
  // The checkpoint contains the exact log prefix; a crash after appending a
  // line but before the atomic checkpoint cannot duplicate a row on resume.
  atomicWrite(logPath, rows.map(row => JSON.stringify(row) + '\n').join(''));
  return save;
}

// Exact published QA-only source before continuation support. A fresh cloud
// may recreate commits with different Git metadata; the identical tree is
// verified against the saved pin and only this runner may differ.
const fairRuntimeTree='3111c1223a1e5967fefc3605c98dd77ada58a9ee';
const verifiedRegionalBlockerPin={commit:'d217cc33bbda2c537966f7b643c17a8a28bb9f06',tree:'5917b2f826847cf7cbe5a5fba922d7a25fdf25cc'};
const previousFairRuntimeTree='998ed1d3520739f799d9a221c4f3d4cd71eec128';
type FairTraceRow={n:number;claim:string;rating:number;peak:number;reference:number;change:number;opponentId:string;won:boolean;club:number;kind?:string;wallMs:number;cpuMs:number;steps:number;points:number;homeReceiptCount:number;walletPP:number};
type FairPostWitness=Readonly<{source:ReturnType<typeof source>;policy:string;seq:number;payload:string;payloadSha:string;entry:unknown;rows:readonly FairTraceRow[];rowsSha:string;resumeSupported:boolean;phase?:'post-arena';version?:2;strategy?:string;which?:string;born?:number;runtimeTree?:string;clockMs?:number;crownAt?:number}>;
async function resumeFairPost(pin:ReturnType<typeof source>,filename:string) {
  assert(comparable&&strategy==='normal'&&!process.env.RESUME&&!process.env.FROM,'Only the fair-v4 normal post-Arena policy is resumable');
  const changed=execFileSync('git',['diff','--name-only',fairRuntimeTree,pin.tree],{cwd:new URL('../..',import.meta.url),encoding:'utf8'}).trim();
  assert.equal(changed,'scripts/economy-pilot/playable.ts\nscripts/qa/alpha-journey.ts','Only the two QA-only runner scripts may differ from the approved Regional runtime tree');
  const c=JSON.parse(readFileSync(filename,'utf8')) as FairPostWitness;
  assert(c.policy===checkpointPolicy,'Wrong checkpoint policy');
  const original=false; // The approved roster fix has exactly one allowed predecessor witness.
  const regionalBlocker=c.source?.commit===verifiedRegionalBlockerPin.commit&&c.source?.tree===verifiedRegionalBlockerPin.tree;
  assert(c.resumeSupported===true&&c.phase==='post-arena'&&c.version===2,'Wrong post-Arena continuation version');
  if(regionalBlocker){
    assert(c.runtimeTree===previousFairRuntimeTree&&c.seq===472,'Only the actual Regional blocker cursor is eligible for this explicitly approved QA transfer');
    assert.equal(sha(readFileSync(filename,'utf8')),'c3738227a062f854aa171d5b85c8484e5996a48b6877d35fb4211db5f710978a','Unrecognized original Regional blocker witness');
  }else{
    assert(c.runtimeTree===fairRuntimeTree,'Runtime pin differs');
    assert.deepEqual(c.source,pin,'Continuation source differs');
  }
  assert(c.strategy===strategy&&c.which===which&&c.born===born,'Post-Arena policy/identity differs');
  assert.equal(sha(c.payload),c.payloadSha,'Payload hash differs');
  assert.equal(sha(JSON.stringify(c.rows)),c.rowsSha,'Trace hash differs');
  assert(Number.isSafeInteger(c.seq)&&c.seq>0&&Array.isArray(c.rows)&&c.rows.length===c.seq&&c.rows.every((r,i)=>r.n===i+1),'Trace cursor differs');
  const authority=new MemoryAuthority();await authority.adopt(CANDIDATE_SLOT,c.payload);
  const game=newGame(authority,'rpg3',false,false,2,true,true,true,true,false,true,false,false,true,true,marks);
  const opened=await game.open(born),save=opened.save as IncSave;
  assert.equal(opened.row.payload,c.payload,'Restored signed payload differs');
  const ledger=save.ratingV1,archive=save.delta.archive,rpg=save.rpg;
  assert(save.delta.athlete.createdAtMs===born&&save.delta.matchSeq===c.seq&&save.delta.cleared===4&&rpg?.sets===c.seq&&
    ledger?.profile===ALPHA_RATING_PROFILE&&ledger.law===profileLaw&&ledger.log.length===c.seq&&archive?.comparableEconomyV1?.v===3&&
    archive.comparableEconomyV1.receipts.length===c.seq&&archive.taskPPV1?.v===2&&
    save.result?.source==='live'&&save.result.receipt.seq===c.seq&&!save.delta.draft&&save.reservation===null&&!save.interrupted&&
    !save.delta.tour?.active&&!save.rankedWorldV1,'Not a settled fair-v4 post-Arena cursor');
  if(!original)assert.equal(c.clockMs,save.delta.clockMs,'Clock differs');
  let peak=0;
  const claims=new Set<string>();
  for(let i=0;i<c.rows.length;i++){
    const r:FairTraceRow=c.rows[i]!;
    const e=ledger.log[i]!,receipt=archive.comparableEconomyV1.receipts[i]!;
    assert(e.t==='match'&&e.seq===r.n&&e.matchId===r.claim&&e.rating===r.rating&&e.change===r.change&&e.foe===r.reference&&e.opponentId===r.opponentId&&e.won===r.won&&receipt.matchId===r.claim&&rpg.earnedSets[i]===r.claim,'Trace does not match signed claim '+r.n);
    assert(!claims.has(r.claim),'Duplicate claim '+r.n);claims.add(r.claim);
    peak=Math.max(peak,e.rating);assert.equal(r.peak,peak,'Trace peak differs');
  }
  assert.deepEqual(c.entry,ledger.log.at(-1),'Last ledger entry differs');
  const last=c.rows.at(-1)!;
  assert.equal(last.claim,save.result.receipt.matchId,'Receipt differs');
  assert.equal(last.homeReceiptCount,archive.taskPPV1.home?.length??0,'Task cursor differs');
  assert.equal(last.walletPP,archive.ppHalf/2,'Wallet differs');
  const crownAt=c.rows.find(r=>r.club===5)?.n;
  assert(crownAt&&crownAt<c.seq&&ledger.log.slice(crownAt).every(e=>e.t==='match'&&(e.kind==='world'||e.kind==='cup')),'Unexpected authoritative post-Arena policy route');
  if(!original)assert.equal(c.crownAt,crownAt,'Arena cursor differs');
  assert(c.seq<totalCap,'Continuation cap must be after signed cursor');
  // Purely diagnostic counters; actual decision inputs derive from n, save
  // and signed event history. In particular comparable policy never starts
  // tours, uses calls/list, or chooses a focus item; cooldown derives from
  // completed Cup legs. Seed, logical clock, rewards and RNG remain saved.
  courtClock.steps=last.steps;courtClock.points=last.points;
  elapsedWallBefore=last.wallMs;elapsedCpuBefore=last.cpuMs;
  rows.push(...c.rows);
  atomicWrite(logPath,rows.map(row=>JSON.stringify(row)+'\n').join(''));
  return {payload:c.payload,crownAt};
}

const comparableStop=Symbol('comparable-journey-stop');
let stopReason:string|undefined;
const totalCap=Number(process.env.JOURNEY_CAP??'1500'),maxMinutes=Number(process.env.JOURNEY_MAX_MINUTES??'45');
function checkComparableStop(save:IncSave) {
  if(!comparable)return;
  const n=save.delta.matchSeq,peak=earnedRatingPeak(save.ratingV1!.log),ledger=save.ratingV1!.log.filter(e=>e.t==='match');
  const latestTitle=ledger.filter(e=>e.kind==='title'&&e.won).at(-1)?.seq??0;
  const latestCup=save.rankedCupV1?.completed.filter(c=>c.legs.length===2&&c.legs.every(l=>l.won)).at(-1)?.legs.at(-1)?.seq??0;
  const firstPeak=ledger.find(e=>e.rating===peak)?.seq??0;
  const rated=ledger.filter(e=>e.foe!==undefined&&e.foe>=0&&Math.abs(e.foe-(e.rating-e.change))<=100).slice(-80);
  if(cupTitles(save.rankedCupV1).world)stopReason='actual World Cup earned';
  else if(n>=totalCap)stopReason='set cap';
  else if(Date.now()-startedAt>maxMinutes*60_000)stopReason='wall cap';
  else if(n-Math.max(firstPeak,latestTitle,latestCup)>=80)stopReason='80 actual sets without new rating peak or major title';
  else if(cupTitles(save.rankedCupV1).regional&&rated.length===80&&rated.filter(e=>e.won).length>=79)stopReason='sustained late rated success 79+/80 (difficulty material)';
  if(stopReason)throw comparableStop;
}
function chooseComparable(s:IncSave):ReturnType<PreCrownPlay['enter']>{
  const ledger=s.ratingV1!,club=s.delta.cleared,last=s.delta.roadV1?.last;
  const recentTitleLoss=last?.kind==='title'&&last.end==='lost'&&s.delta.matchSeq-last.at<3;
  if(earnedRatingPeak(ledger.log)>=titleGates(ledger.law)[club]!&&!recentTitleLoss)return 'title';
  const from=ledger.log.filter(e=>e.t==='match'&&e.kind==='title'&&e.won).at(-1)?.seq??0;
  if(s.delta.matchSeq-from>=8&&!ledger.log.some(e=>e.seq>from&&e.road?.kind==='open'))return 'open';
  const choices=ratedWorldChoices(s);
  assert(choices?.available&&choices.recommendedId,'No lawful comparable pair at '+ledger.rating+' after '+s.delta.matchSeq+' sets');
  return {pairId:choices.recommendedId};
}
async function main() {
  assert(!comparable||Number.isInteger(totalCap)&&totalCap>0&&Number.isFinite(maxMinutes)&&maxMinutes>0,'Invalid comparable limits');
  assert(!process.env.REVIEW_PAGE_OPTIONS, 'Pre-Arena checkpoint policy requires the normal QA environment');
  const pin = source();
  if (!process.env.RESUME) assert(!existsSync(checkpointPath) && !existsSync(logPath), 'Choose a new output folder or RESUME the existing pre-Arena checkpoint');
  const cap = Number(process.env.PRE_ARENA_CAP ?? (strategy === 'none' ? more : 400));
  assert(Number.isSafeInteger(cap) && cap >= 1, 'PRE_ARENA_CAP must be a positive set number');
  let last = await resume(pin), crownAt = last?.delta.cleared === 4 ? last.delta.matchSeq : 0;
  assert(!last || last.delta.matchSeq <= cap, 'Checkpoint cursor exceeds cap');
  const preCrown: PreCrownPlay = {
    marks, perks,
    enter: comparable?chooseComparable:save => save.ratingV1!.rating >= ROAD_TITLE_AT[save.delta.cleared]! ? 'title' : 'open',
    note({ n, won, save, mark, setup }) {
      last = save;
      const row = { n, won, kind: mark?.kind, champion: setup.champion, rival: setup.rivalName, rise: setup.depthLawV1?.rise, ...state(save) };
      rows.push(row);
      log(row);
      checkpoint(save, pin);
      if (KEEP.has(n)) kept.push(keep(`set${n}`, save));
      if (save.delta.cleared === 4) crownAt = n;
      checkComparableStop(save);
    },
  };
  try {if (!crownAt && (last?.delta.matchSeq ?? 0) < cap)
    await playCareer(born, 'returning', 'rpg3', cap, 'mixed', undefined, [], share, 'collector', undefined, false, 2, true, false,
      { ...life, preCrown, start: last ? encodeCandidate(last) : undefined });}catch(e){if(e!==comparableStop)throw e;}
  await Promise.all(kept);
  if (strategy === 'none' || !crownAt||stopReason) { console.info(JSON.stringify({stopReason,crownAt,end:last?.delta.matchSeq,rating:last?.ratingV1?.rating})); await keep('end', last!); return; }
  await keep('crown', last!);
  await afterCrown(encodeCandidate(last!), crownAt);
}
async function afterCrown(start: string, crownAt: number) {
  let end: IncSave | undefined;
  const stopAfterCup=Symbol('world-rating-first-cup-settled');
  let stopped=false;
  const pin=source();
  try { await playCareer(born, 'returning', 'rpg3', (comparable?Math.min(totalCap,crownAt+Number(more)):crownAt+Number(more)), 'mixed', undefined, [], share, 'collector', undefined, false, 2, true, false,
    { ...life, crown: true, road: true, list: true, tours: true, callsFirst: true, start, testMarks: marks, perks,
      after({ n, won, kind, event, setup, save }) {
        end = save;
        const signed=save.ratingV1?.log.at(-1);
        const realKind=comparable?signed?.kind:kind,realEvent=comparable?setup.rankedCupEventV1?.format: event;
        const row={ n, won, kind:realKind, event:realEvent, champion: setup.champion, rival: setup.rivalName, rise: setup.depthLawV1?.rise, ...state(save) };
        log(row);
        if(comparable){
          rows.push(row);
          const payload=encodeCandidate(save),entry=save.ratingV1!.log.at(-1)!;
          atomicWrite(join(out,`${strategy}-${which}-post-arena-witness.json`),JSON.stringify({source:pin,policy:checkpointPolicy,seq:n,payload,payloadSha:sha(payload),entry,rows,rowsSha:sha(JSON.stringify(rows)),resumeSupported:true,phase:'post-arena',version:2,strategy,which,born,runtimeTree:fairRuntimeTree,clockMs:save.delta.clockMs,crownAt}));
          const title=save.rankedCupV1?.completed.find(c=>c.legs.at(-1)?.seq===n&&c.legs.length===2&&c.legs.every(l=>l.won));
          if(title)void keep(`earned-${title.tier??'open'}`,save);
          checkComparableStop(save);
        }
        if(worldRating){
          const payload=encodeCandidate(save),entry=save.ratingV1!.log.at(-1)!;
          atomicWrite(join(out,`${strategy}-${which}-post-arena-witness.json`),JSON.stringify({source:source(),policy:checkpointPolicy,seq:n,payload,payloadSha:sha(payload),entry,logSha:sha(readFileSync(logPath,'utf8'))}));
          if(entry.t==='match'&&entry.kind==='cup') {
            // This is an actual settled, replay-verified set from the ordinary QA journey. Stop without opening another draft.
            // Signal synchronously: playCareer calls the callback without awaiting a promise.
            stopped=true;throw stopAfterCup;
          }
        }
        if ([1, 10, 30, 100, 200].includes(n - crownAt)) void keep(`crown${n - crownAt}`, save);
      } }); } catch(e) { if(e!==stopAfterCup&&e!==comparableStop)throw e; }
  if(end) await keep('end', end);
  if(comparable)console.info(JSON.stringify({stopReason,crownAt,end:end?.delta.matchSeq,rating:end?.ratingV1?.rating}));
  if(worldRating) console.info(JSON.stringify({stoppedAfterFirstCup:stopped,crownAt,end:end?.delta.matchSeq,rating:end?.ratingV1?.rating}));
}
/** FROM=<row of a career at the Crown> goes on from it without playing the road again. */
assert(!(process.env.FROM && process.env.RESUME), 'Use FROM only at the Arena transition, or RESUME for the pre-Arena checkpoint');
assert(!comparable||!process.env.FROM,'Comparable uses exact pre-Arena/Crown RESUME only; arbitrary post-Arena restart unsupported');
const from = process.env.FROM ? (JSON.parse(readFileSync(process.env.FROM, 'utf8')) as { payload: string }).payload : undefined;
async function continueFairPost(filename:string) {
  const c=await resumeFairPost(source(),filename);
  await afterCrown(c.payload,c.crownAt);
}
void (process.env.POST_RESUME?continueFairPost(process.env.POST_RESUME):from?afterCrown(from,Number(process.env.SETS)):main());
