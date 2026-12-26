import type {MatchPlan} from '../../core/match/rallyTrace';
import type {CourtSide} from '../../core/types';
import type {T} from '../waveX2/waveX2Model';
import {d23ProfilePairBrief,d23RivalProfileBrief} from '../livePractice/d23RivalAdapter';
import {tacticalTradeoff} from '../livePractice/sportingAgency';
import {worldCourtPolicy,type WorldCourtProfileV1} from './worldCourtProfile';

/** Present actual admitted opponent profiles and existing tactical tradeoffs, never prescribe a guaranteed counter. */
export function RankedTacticsBrief({rival,profile,plan,side,t,short=false}:{/** Leaves out what the event card already says. */ short?:boolean;rival:string;profile?:Pick<WorldCourtProfileV1,'style'>;plan:MatchPlan;side?:CourtSide;t:T}){
 const brief=profile?d23ProfilePairBrief(rival,worldCourtPolicy(profile).far,t):!profile?d23RivalProfileBrief(rival,t):undefined;
 return <div className="x2-small" data-testid="ranked-tactic-brief">
   {!short&&brief&&<p><strong>{t('Opponent tendencies','Манера соперников')}: </strong>{brief}</p>}
   <p>{tacticalTradeoff(plan,t)}</p>
   {!short&&side&&<p>{side==='left'?t("You receive the opponent’s deuce-side serve.","Вы принимаете подачу соперника с правой стороны."):t("Your partner receives the opponent’s deuce-side serve.","Напарник принимает подачу соперника с правой стороны.")}</p>}
 </div>;
}
