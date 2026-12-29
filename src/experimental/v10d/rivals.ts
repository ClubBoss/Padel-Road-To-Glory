import {getRivalProfile, type RivalProfile, type RivalPortraitPerson} from '../../core/match/rivalProfiles';
import type {PrimaryAxes} from '../../core/types';

// Original color/face assignments for the actual Delta roster. Other portraits
// use the already authored named profiles. No visual-only gameplay bonuses.
const COLORS: Record<string, readonly [string,string]> = {
  'Rafa & Bea':['#5089a5','#b66b92'],
  'Camila & Diego':['#bf7554','#6b6ab1'],
  'Marcos & Elena':['#498b77','#d5a359'],
  'Nadia & Victor':['#507d9a','#8d83bd'],
  'Valeria & Tomas':['#a85f70','#6f9878'],
  'Bruno & Alba':['#ad6948','#569da2'],
  'Santi & Clara':['#6c70bb','#ce926e'],
  'Helena & Marco':['#9f7041','#8b6fa3'],
  'Gala & Ivo':['#b0683f','#4f8f9b'],
  'Eva & Pablo':['#6d8f5a','#9a6d9e'],
  'Lara & Teo':['#b85c5c','#5d7bb0'],
  'Irene & Omar':['#4f8a7c','#c09a55'],
};
const SKINS=['#e6b78c','#ce966d','#f1c9a1','#b97750'] as const;
const HAIR=['#2f2831','#6f4634','#3e322a','#383844'] as const;
const STYLES=['short','bob','swept','band'] as const;
export function worldRivalProfile(name:string,axes:Readonly<PrimaryAxes>): RivalProfile {
  const base=getRivalProfile(name,axes);
  const colors=COLORS[name];
  if(!colors)return base;
  const i=Object.keys(COLORS).indexOf(name);
  const person=(n:number): RivalPortraitPerson=>({skin:SKINS[(i+n)%4]!,hair:HAIR[(i+2*n)%4]!,hairStyle:STYLES[(i+n)%4]!,jersey:colors[n]!,trim:'#f4d29a'});
  return {...base, visual:{...base.visual,kitPrimary:colors[0],kitSecondary:colors[1],duo:[person(0),person(1)]}};
}
