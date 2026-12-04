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
