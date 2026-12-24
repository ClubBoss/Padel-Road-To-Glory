import {expect,it} from 'vitest';
import type {SportingSetup} from './sportingSetup';
import {competitionBeat,localCupLegNumber} from './competitionPointFeedback';
import {LiveSet} from './liveSet';
import {liveSetStatus} from './goldenPoint';
import {criticalPointStake,criticalPointBeat} from './criticalPointStakes';

const en=(s:string)=>s,ru=(_:string,s:string)=>s;
const loc={pathname:'/convergence/cup',hostname:'127.0.0.1',search:'?cupRoad5=1'};

it('recognizes only played local BO3 cup-road legs; an ordinal is not a series win',()=>{
 const setup={champion:true,bo3Leg:{version:'bo3-rpg-v2',ordinal:1,first:'far'}} as SportingSetup;
 expect(localCupLegNumber(loc,true,setup)).toBe(2);
 for(const args of [[{...loc,hostname:'prod.example'},true,setup],[{...loc,pathname:'/playtest'},true,setup],
   [{...loc,search:'?cupRoad5=1&cupRoad5=1'},true,setup],[loc,false,setup],[loc,true,{...setup,champion:false}],
   [loc,true,{...setup,bo3Leg:{...setup.bo3Leg,first:'near'}}],[loc,true,{...setup,bo3Leg:undefined}]] as const)
   expect(localCupLegNumber(args[0],args[1],args[2] as SportingSetup)).toBeUndefined();
});
it('names only settled nonterminal stakes and preserves tie-break/set precedence',()=>{
 const set=new LiveSet('far');const score=(side:'near'|'far')=>set.record({winner:side,reason:'second_bounce'});
 for(let i=0;i<3;i++)score('near');
 const prior=liveSetStatus(set);score('near');const after=liveSetStatus(set);
 const beat=criticalPointBeat(prior,after,'near');
 expect(competitionBeat(beat,'near',undefined,en)).toBe('Break secured');
 expect(competitionBeat(undefined,'far',undefined,ru)).toBe('Гейм соперников');
 expect(competitionBeat(beat,'near','near',en)).toBeUndefined();
 expect(competitionBeat(undefined,undefined,undefined,en)).toBeUndefined();
 expect(criticalPointStake({...prior,tieBreak:true,points:['5','5']})).toBeUndefined();
 expect(criticalPointStake({...prior,tieBreak:true,setPoint:'far',points:['5','6']})).toEqual({kind:'set',side:'far'});
});
