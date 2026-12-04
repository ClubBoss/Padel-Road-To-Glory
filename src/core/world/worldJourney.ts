import type { AthleteState } from '../types';
import { competitionProgress, type CompetitionTier } from '../match/competitionLadder';

export const COASTAL_EXCHANGE='train_coastal_exchange';
export function careerVenue(tier:CompetitionTier) {
  return tier==='champion'?'Champions Arena':tier==='regional'?'Coastal Academy':'Municipal Club';
}
export function coastalAcademyOpen(state:AthleteState):boolean {
  return state.careerStarted&&competitionProgress(state).tier.id!=='local';
}
export function worldActivityBlocker(state:AthleteState,id:string):string|undefined {
  if(id===COASTAL_EXCHANGE&&!coastalAcademyOpen(state))return 'Reach the Regional circuit to receive an academy invitation.';
  return undefined;
}
export function worldJourney(state:AthleteState) {
  const p=competitionProgress(state);
  const open=coastalAcademyOpen(state);
  const visited=state.story.coastalAcademyVisited===true;
  return {visible:state.careerStarted&&state.league.totalPlayed>=1,open,visited,
    venue:careerVenue(p.tier.id), champion:p.tier.id==='champion',
    seasons:Math.min(2,p.seasons),wins:Math.min(3,p.priorWins),
    chapter:visited?'The missing name':open?'Across the coast':'A photograph at the club',
    message:visited
      ? 'Mara finds the same photograph in the academy archive. On the back: North Court, 7-5. Elena and her old partner won here before their names disappeared from the draw.'
      :open?'Elena recognizes your regional invitation. Her old doubles photograph was taken at Coastal Academy. Mara offers a free placement exchange and a chance to see the archive.'
      :'After your first competitive set, Elena shows you a faded photograph of two players. One name is folded away. She smiles: Some matches stay with you longer than the score.',
    next:visited?'Keep playing your own career. The next lead lies at Champions Arena.':open?'Join the academy exchange, or keep training at home.':'Reach the Regional circuit through your usual competitions.',
  };
}

/** Derived memories retain earlier scenes without another mutable progression system. */
export function partnershipMemories(state:AthleteState):{id:string;title:string;text:string}[] {
  const j=worldJourney(state);
  if(!j.visible)return [];
  const memories=[{id:'photo',title:'A photograph at the club',text:'Elena kept a photograph of her old doubles pair. One name was folded away.'}];
  if(j.open)memories.push({id:'invitation',title:'Across the coast',text:'The regional invitation led back to the academy where Elena once played.'});
  if(j.visited)memories.push({id:'archive',title:'The missing name',text:'Mara found the photograph in the archive. North Court, 7-5. The pair won, but their names disappeared from the draw.'});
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
