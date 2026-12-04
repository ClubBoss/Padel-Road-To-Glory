import type {AthleteState} from '../types';
import {PARTNERS_CATALOG,EQUIPMENT_CATALOG} from '../../content/catalogs/gameCatalog';
import {partnerMilestone} from '../world/pairHistory';
export const PERSONAL_PROJECT_IDS=['home','training','doubles'] as const;
export type PersonalProjectId=typeof PERSONAL_PROJECT_IDS[number];
export function validPersonalProject(id:unknown):id is PersonalProjectId{return PERSONAL_PROJECT_IDS.some(p=>p===id);}
export function personalProjects(s:AthleteState){
 const owns=(id:string)=>Number(s.ownedItemIds.includes(id));
 const teammate=Object.keys(PARTNERS_CATALOG).map(id=>({id,...partnerMilestone(s,id)})).sort((a,b)=>Number(b.drillUnlocked)-Number(a.drillUnlocked)||Math.min(b.played,2)+Math.min(b.sessions,2)+Math.min(b.chemistry/60,1)-Math.min(a.played,2)-Math.min(a.sessions,2)-Math.min(a.chemistry/60,1))[0]!;
 const goals=[
 {id:'home',name:'A place to recover',description:'Own a recovery daybed and calming aquarium. Their existing equipment effects help when equipped.',steps:[{label:EQUIPMENT_CATALOG.bed_recovery_daybed!.name,current:owns('bed_recovery_daybed'),target:1},{label:EQUIPMENT_CATALOG.decor_calm_aquarium!.name,current:owns('decor_calm_aquarium'),target:1}]},
 {id:'training',name:'Build a training base',description:'Own a mobility kit and tactics board. Use their existing benefits when equipped.',steps:[{label:EQUIPMENT_CATALOG.gear_mobility_kit!.name,current:owns('gear_mobility_kit'),target:1},{label:EQUIPMENT_CATALOG.desk_tactics_board!.name,current:owns('desk_tactics_board'),target:1}]},
 {id:'doubles',name:'A pair worth trusting',description:'Unlock a specialized drill with one teammate; progress is for '+PARTNERS_CATALOG[teammate.id]!.name+'.',steps:[{label:'Shared matches',current:Math.min(2,teammate.played),target:2},{label:'Joint sessions',current:Math.min(2,teammate.sessions),target:2},{label:'Chemistry',current:Math.min(60,teammate.chemistry),target:60}]},
 ] as const;
 return goals.map(p=>({...p,complete:p.steps.every(x=>x.current>=x.target),completedSteps:p.steps.filter(x=>x.current>=x.target).length}));
}
export function selectPersonalProject(s:AthleteState,id:PersonalProjectId|null):AthleteState{
 if(!s.careerStarted||s.league.totalPlayed<3||(id!==null&&!validPersonalProject(id)))return s;
 if(s.story.personalProject===id)return s;
 return {...s,story:{...s.story,personalProject:id}};
}
export function selectedPersonalProject(s:AthleteState){return personalProjects(s).find(p=>p.id===s.story.personalProject);}
