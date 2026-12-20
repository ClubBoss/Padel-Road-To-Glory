import type { LiveMatchRecord } from '../liveSettlement/record';
import { earnedHonors } from '../livingCareerV05/livingV05';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import type { DeltaState } from '../w19/deltaEngine';
import { matchIntent, type NextMatch } from '../waveX2/waveX2Model';
import { lastMeeting } from './worldModel';

interface CareerSet {
  rival: string;
  won: boolean;
  score: string;
  ordinary: boolean;
}

/** Use the host's committed record, never the replay or practice currently being viewed. */
function latestSet(state: DeltaState, live?: LiveMatchRecord): CareerSet | undefined {
  if (state.matchSeq < 1) return;
  const oldRival=state.last?.match.opponentName;
  if (oldRival) {
    const known=lastMeeting(state,oldRival);
    if (!known) return;
    return {...known,rival:oldRival,ordinary:!state.last?.champion && !state.last?.arenaEvent};
  }
  const slot=`${state.athlete.createdAtMs}:delta:${state.matchSeq}`;
  if (!live || live.slot!==slot || live.setup.seed!==slot || live.setup.seq!==state.matchSeq) return;
  const {setup,outcome}=live;
  if (!setup.rivalName || (outcome.winner!=='near' && outcome.winner!=='far')) return;
  const {gamesPlayer,gamesOpponent,setsWonPlayer,setsWonOpponent}=outcome.finalScore;
  const won=outcome.winner==='near';
  if (![gamesPlayer,gamesOpponent].every(n=>Number.isSafeInteger(n) && n>=0) ||
      setsWonPlayer!==Number(won) || setsWonOpponent!==Number(!won) || (won ? gamesPlayer<=gamesOpponent : gamesOpponent<=gamesPlayer)) return;
  return {rival:setup.rivalName,won,score:`${gamesPlayer}–${gamesOpponent}`,
    ordinary:setup.champion===false && !setup.bo3Leg && FRONTIERS[setup.frontierIndex]?.ordinaryRivals.some(p=>p.name===setup.rivalName)===true};
}

export function careerChronicle(state: DeltaState, live?: LiveMatchRecord) {
  const total=Number.isSafeInteger(state.matchSeq) && state.matchSeq>=0 && Number.isSafeInteger(state.wins) &&
    state.wins>=0 && state.wins<=state.matchSeq
    ? {wins:state.wins,losses:state.matchSeq-state.wins} : undefined;
  const imported=state.world?.importedSets;
  return {total,imported:Number.isSafeInteger(imported) && imported!>0 ? imported : undefined,
    honors:earnedHonors(state),latest:total ? latestSet(state,live) : undefined};
}

/** Earlier lawful Matchday only. Crown uses the existing separate strict controller. */
export function chronicleOrdinaryPick(state:DeltaState, latest:CareerSet|undefined, selected?: NextMatch|null) {
  if (!latest?.ordinary || state.draft || state.tour?.active || state.trialPartner || state.sportResearch ||
      (selected && (selected.rivalName!==latest.rival || selected.champion || selected.arenaEvent || selected.elite))) return;
  const pick={kind:'ordinary',name:latest.rival} as const;
  const intent=matchIntent(state,pick);
  if (intent?.live && !intent.champion && !intent.arenaEvent && !intent.elite && intent.ordinaryName===latest.rival) return pick;
}
