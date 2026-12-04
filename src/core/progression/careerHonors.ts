import type { AthleteState } from '../types';
import { competitionProgress } from '../match/competitionLadder';
export function careerHonors(s:AthleteState){
  const p=competitionProgress(s),cups=s.story.cup;
  const goals=[
    {id:'debut',name:'Competitive debut',value:s.league.totalPlayed,target:1},
    {id:'first_win',name:'First league victory',value:s.league.totalWins,target:1},
    {id:'first_season',name:'First complete season',value:p.seasons,target:1},
    {id:'regional',name:'Regional qualification',value:p.tier.id==='local'?0:1,target:1},
    {id:'champion',name:'Champions qualification',value:p.tier.id==='champion'?1:0,target:1},
    {id:'cup',name:'First cup title',value:cups?.titles??0,target:1},
    {id:'ten_wins',name:'Ten league victories',value:s.league.totalWins,target:10},
    {id:'three_cups',name:'Three cup titles',value:cups?.titles??0,target:3},
    {id:'elite',name:'Champions Cup title',value:cups?.eliteTitles??0,target:1},
  ];
  return goals.map(g=>({...g,achieved:g.value>=g.target}));
}
