import {PARTNERS_CATALOG} from '../../content/catalogs/gameCatalog';
import type {AthleteState,StoryProgress} from '../types';

export interface PairRecord {played:number;wins:number;sessions:number;}
export type PairHistory=Record<string,PairRecord>;
export const PARTNER_DRILLS:Readonly<Record<string,string>>={
 partner_mateo:'train_pair_overheads',partner_sofia:'train_pair_coverage',partner_lucas:'train_pair_placement',
};
export const SOCIAL_RECOVERY='rest_club_social';
export function pairRecord(s:AthleteState,id:string):PairRecord{
 return s.story.pairHistory?.[id]??{played:0,wins:0,sessions:0};
}
export function partnerMilestone(s:AthleteState,id:string){
 const r=pairRecord(s,id),chemistry=s.partnerChemistry[id]??PARTNERS_CATALOG[id]?.baseChemistry??0;
 return {...r,chemistry,drillUnlocked:r.played>=2&&r.sessions>=2&&chemistry>=60,
  socialUnlocked:r.played>=1&&chemistry>=60};
}
export function isSpecialPartnerActivity(id:string){return Object.values(PARTNER_DRILLS).includes(id)||id===SOCIAL_RECOVERY;}
export function partnerActivityBlocker(s:AthleteState,id:string):string|undefined{
 if(!isSpecialPartnerActivity(id))return undefined;
 const p=partnerMilestone(s,s.selectedPartnerId);
 if(id===SOCIAL_RECOVERY)return p.socialUnlocked?undefined:'Play a match together and reach 60 chemistry.';
 if(PARTNER_DRILLS[s.selectedPartnerId]!==id)return 'This drill belongs to another partner.';
 return p.drillUnlocked?undefined:'Play two matches together, complete two joint sessions and reach 60 chemistry.';
}
export function recordPairProgress(story:StoryProgress,id:string,kind:'match'|'session',won=false):StoryProgress{
 if(!PARTNERS_CATALOG[id])return story;
 const p=story.pairHistory?.[id]??{played:0,wins:0,sessions:0};
 return {...story,pairHistory:{...story.pairHistory,[id]:{played:p.played+Number(kind==='match'),wins:p.wins+Number(kind==='match'&&won),sessions:p.sessions+Number(kind==='session')}}};
}
export function validPairHistory(raw:unknown,s:AthleteState):raw is PairHistory{
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return false;
 let played=0,wins=0,sessions=0;
 for(const [id,r] of Object.entries(raw)){
  if(!PARTNERS_CATALOG[id]||!r||typeof r!=='object'||![r.played,r.wins,r.sessions].every(n=>Number.isSafeInteger(n)&&n>=0)||r.wins>r.played)return false;
  played+=r.played;wins+=r.wins;sessions+=r.sessions;
 }
 const cup=s.story.cup,upperCup=(cup?.entered??0)*3;
 return played<=s.league.totalPlayed+upperCup&&wins<=s.league.totalWins+upperCup&&sessions<=s.story.completedTrainingSessions;
}
