import {expect,it} from 'vitest';
import {LiveSet} from './liveSet';
import {liveSetStatus} from './goldenPoint';
import {criticalPointStake,criticalPointBeat,criticalPointLabel,criticalBeatLabel} from './criticalPointStakes';
const t=(en:string)=>en,ru=(_:string,translated:string)=>translated;
it('break opportunity, first fault preserves it, saved/converted break reflects only scored results',()=>{
 const set=new LiveSet('far');for(let i=0;i<3;i++)set.record({winner:'near',reason:'second_bounce'});
 const before=liveSetStatus(set);expect(criticalPointStake(before)).toEqual({kind:'break',side:'near'});expect(criticalPointLabel(criticalPointStake(before)!,t)).toBe('Break point');
 set.record({winner:'near',reason:'service_fault'});const fault=liveSetStatus(set,'fault');expect(criticalPointBeat(before,fault,'near')).toBeUndefined();expect(criticalPointStake(fault)).toEqual(criticalPointStake(before));
 set.record({winner:'far',reason:'second_bounce'});const saved=liveSetStatus(set);expect(criticalBeatLabel(criticalPointBeat(fault,saved,'far')!,t)).toBe('Rivals save break point');
 set.record({winner:'near',reason:'second_bounce'});expect(criticalBeatLabel(criticalPointBeat(saved,liveSetStatus(set),'near')!,t)).toBe('Break secured');
});
it('golden hold and opposing break and set point precedence preserve genuine match stakes',()=>{
 const set=new LiveSet('near');for(let i=0;i<3;i++){set.record({winner:'near',reason:'second_bounce'});set.record({winner:'far',reason:'second_bounce'});}
 const golden=liveSetStatus(set);expect(criticalPointLabel(criticalPointStake(golden)!,ru)).toBe('Золотое · удержать подачу');set.record({winner:'near',reason:'second_bounce'});expect(criticalBeatLabel(criticalPointBeat(golden,liveSetStatus(set),'near')!,t)).toBe('Serve held on golden point');
 const decisive={...golden,setPoint:'far' as const};expect(criticalPointStake(decisive)).toEqual({kind:'set',side:'far'});expect(criticalPointBeat(decisive,liveSetStatus(set),'far')).toBeUndefined();
 expect(criticalPointStake({...golden,tieBreak:true})).toBeUndefined();
});
