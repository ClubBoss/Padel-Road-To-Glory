import {describe,expect,it} from 'vitest';
import {readAimOnLeft,writeAimOnLeft} from './touchLayout';
import {readHighContrastCourt,writeHighContrastCourt} from './courtContrastPref';
import {courtPreferenceNotice} from './courtPreferenceContinuity';

const t=(en:string,_ru:string)=>en;
const other=(_en:string,ru:string)=>ru;
const chosen={aimOnLeft:true,highContrast:true};
const ordinary={aimLayout:true,contrast:true};
const locked={aimLayout:false,contrast:false};

describe('court preference continuity (presentation only)',()=>{
 it('adds nothing to ordinary controls, other profiles or unchanged defaults',()=>{
   expect(courtPreferenceNotice(true,chosen,ordinary,t)).toBeUndefined();
   expect(courtPreferenceNotice(false,chosen,locked,t)).toBeUndefined();
   expect(courtPreferenceNotice(true,{aimOnLeft:false,highContrast:false},locked,t)).toBeUndefined();
 });
 it('shows the actual unavailable preference only, with clear sides in both languages',()=>{
   expect(courtPreferenceNotice(true,chosen,{aimLayout:false,contrast:true},t)).toBe('Fixed controls: move left · aim right. Your preference is kept.');
   expect(courtPreferenceNotice(true,chosen,{aimLayout:true,contrast:false},t)).toBe('Standard contrast here. Your preference is kept.');
   expect(courtPreferenceNotice(true,chosen,locked,other)).toBe('Здесь ход слева, прицел справа · обычный контраст. Настройки сохранены.');
 });
 it('retains both preferences through a protected match and returns to the original choices',()=>{
   const m=new Map<string,string>();
   const storage={getItem:(key:string)=>m.get(key)??null,setItem:(key:string,value:string)=>{m.set(key,value);},removeItem:(key:string)=>{m.delete(key);}};
   writeAimOnLeft(true,storage); writeHighContrastCourt(true,storage);
   const before=[...m];
   const actual={aimOnLeft:readAimOnLeft(storage),highContrast:readHighContrastCourt(storage)};
   expect(courtPreferenceNotice(true,actual,locked,t)).toContain('move left');
   expect([...m]).toEqual(before);
   expect(readAimOnLeft(storage)).toBe(true);
   expect(readHighContrastCourt(storage)).toBe(true);
   expect(courtPreferenceNotice(true,actual,ordinary,t)).toBeUndefined();
 });
});
