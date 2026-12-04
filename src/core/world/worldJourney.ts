import type { AthleteState } from '../types';
import { competitionProgress, type CompetitionTier } from '../match/competitionLadder';

export const COASTAL_EXCHANGE='train_coastal_exchange';
export const ARENA_EXCHANGE='train_arena_exchange';
export function careerVenue(tier:CompetitionTier) {
  return tier==='champion'?'Champions Arena':tier==='regional'?'Coastal Academy':'Municipal Club';
}
export function coastalAcademyOpen(state:AthleteState):boolean {
  return state.careerStarted&&competitionProgress(state).tier.id!=='local';
}
export function championsArenaOpen(state:AthleteState):boolean {
  return state.careerStarted&&competitionProgress(state).tier.id==='champion';
}
export function worldActivityBlocker(state:AthleteState,id:string):string|undefined {
  if(id===ARENA_EXCHANGE&&!championsArenaOpen(state))return 'Reach the Champions circuit to receive an arena invitation.';
  if(id===COASTAL_EXCHANGE&&!coastalAcademyOpen(state))return 'Reach the Regional circuit to receive an academy invitation.';
  return undefined;
}
export function worldJourney(state:AthleteState) {
  const p=competitionProgress(state);
  const open=coastalAcademyOpen(state);
  const visited=state.story.coastalAcademyVisited===true;
  const arenaVisited=state.story.championsArenaVisited===true;
  const resolved=visited&&arenaVisited;
  const champion=championsArenaOpen(state);
  const titleWon=(state.story.cup?.eliteTitles??0)>0;
  return {visible:state.careerStarted&&state.league.totalPlayed>=1,open,visited,
    venue:careerVenue(p.tier.id), champion, arenaVisited, resolved, titleWon,
    championSeasons:Math.min(4,p.seasons),championWins:Math.min(7,p.priorWins),
    seasons:Math.min(2,p.seasons),wins:Math.min(3,p.priorWins),
    chapter:resolved?'The next partnership':visited?'The missing name':open?'Across the coast':'A photograph at the club',
    message:resolved?'The archive and arena memories fit together. Rafi was Elena\'s partner. They withdrew after North Court because he needed to care for his family, but neither knew how to say goodbye. Now they coach different generations. Elena asks you to build a partnership worth remembering.':visited
      ? 'Mara finds the same photograph in the academy archive. On the back: North Court, 7-5. Elena and her old partner won here before their names disappeared from the draw.'
      :open?'Elena recognizes your regional invitation. Her old doubles photograph was taken at Coastal Academy. Mara offers a free placement exchange and a chance to see the archive.'
      :'After your first competitive set, Elena shows you a faded photograph of two players. One name is folded away. She smiles: Some matches stay with you longer than the score.',
    next:resolved?'Your story continues. Train, compete, mentor and pursue your own goals.':visited?(champion?'Visit Rafi at Champions Arena.':'Reach the Champions circuit to follow the next lead.'):open?'Join the academy exchange, or keep training at home.':'Reach the Regional circuit through your usual competitions.',
  };
}

/** Derived memories retain earlier scenes without another mutable progression system. */
export function partnershipMemories(state:AthleteState):{id:string;title:string;text:string}[] {
  const j=worldJourney(state);
  if(!j.visible)return [];
  const memories=[{id:'photo',title:'A photograph at the club',text:'Elena kept a photograph of her old doubles pair. One name was folded away.'}];
  if(j.open)memories.push({id:'invitation',title:'Across the coast',text:'The regional invitation led back to the academy where Elena once played.'});
  if(j.visited)memories.push({id:'archive',title:'The missing name',text:'Mara found the photograph in the archive. North Court, 7-5. The pair won, but their names disappeared from the draw.'});
  if(j.arenaVisited)memories.push({id:'arena',title:'North Court',text:'Rafi remembers the 7-5 match and why he left the tour. He kept his old partner in every lesson he taught.'});
  if(j.resolved)memories.push({id:'reunion',title:'The next partnership',text:'The missing name was Rafi. Elena and Rafi chose different lives after that match. Their lessons now live on in a new generation. Your career is still yours.'});
  return memories;
}

export function maraAdvice(state:AthleteState):string {
  if(state.readiness.energy<35||state.readiness.fatigue>55)return 'A fresh player sees the open court. Recover first; the invitation is not going away.';
  const last=state.league.results.at(-1)?.match.events??[];
  const returns=last.filter(e=>e.returnSetup?.receivingPair==='player_pair');
  if(returns.length>=3&&returns.filter(e=>e.returnSetup?.quality==='short').length>returns.length/2)
    return 'Your last set had more short returns than deep ones. Try patient depth instead of forcing pace.';
  if(last.some(e=>e.coordination?.kind==='side_gap'))return 'You and your partner left space in the last set. Call the middle ball early and move together.';
  return 'Elena used to say the best shot is the one that gives your partner time. Let us work on placement before power.';
}

export function rafiAdvice(state:AthleteState):string {
  if(state.readiness.energy<35||state.readiness.fatigue>55)return 'Rest before you chase another result. The court will still be here tomorrow.';
  if((state.story.cup?.eliteTitles??0)>0)return 'A title is a memory, not the end. What would you like your next partnership to become?';
  const latest=state.league.results.at(-1);
  if(latest?.match.winner==='opponent_pair')return 'A loss is information, not an identity. Work on the next ball with your partner.';
  return 'At this level, a good attack begins with a patient setup. Give your partner time and finish the point together.';
}
