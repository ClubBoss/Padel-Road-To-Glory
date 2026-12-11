import type {RallyStroke} from '../../core/match/rallyTrace';
import type {NetStep} from '../../core/match/netRally';

export type SpectacleMode='A'|'B'|'C'|'D'|'H';
export function spectacleMode(search:string):SpectacleMode|undefined{
 const q=new URLSearchParams(search);
 if(['bplus-sport-vertical-slice','bplus-sport-art-acceptance','bplus-sport-living-world','bplus-sport-premium-diorama','bplus-sport-canonical-home','bplus-sport-premium-equipment','bplus-sport-premium-racket','bplus-sport-collection-identity','bplus-sport-shoes-art','bplus-sport-representative-kit','bplus-sport-athlete-identity','bplus-sport-hybrid-art','bplus-sport-integrated-match'].includes(q.get('sportfirst')??''))return 'H';
 if(q.get('sportfirst')!=='bplus-sport-formative-vfx')return;
 const v=q.get('vfx');
 return v==='B'||v==='C'||v==='D'||v==='H'?v:'A';
}
export type SpectacleKind='ordinary'|'smash'|'deep-lob'|'recovery'|'glass'|'talent';
export function spectacleEvent(stroke:RallyStroke,transition?:NetStep){
 const t=transition?.actor===stroke.pair&&transition.action===stroke.shot?transition:undefined;
 const talent=t?.perk&&t.perk.bonus>0?{id:t.perk.id,pair:t.actor,success:t.roll.success}:undefined;
 const kind:SpectacleKind=talent?'talent':stroke.shot==='smash'?'smash':stroke.shot==='lob'&&t?.roll.success&&t.after.ball==='deep_lob'?'deep-lob':stroke.shot==='glass_return'&&t?.quality==='scramble'?'recovery':stroke.shot==='glass_return'?'glass':'ordinary';
 return {kind,talent};
}
export interface SpectacleSpec{
 level:number;kind:SpectacleKind;trail:number;width:number;ring:number;particles:number;aura:number;duration:number;color:string;hot:string;talent?:{id:string;pair:string;success:boolean};
}
export function spectacleSpec(mode:SpectacleMode,stroke:RallyStroke,t?:NetStep,reduced=false):SpectacleSpec{
 const {kind,talent}=spectacleEvent(stroke,t);
 const special=kind==='smash'||kind==='deep-lob'||kind==='recovery'||kind==='talent';
 const cool=kind==='deep-lob'||kind==='recovery'||kind==='glass';
 const color=cool?'#9CEBFF':kind==='talent'?'#C5D8F4':'#FFE5A3';
 const hot=cool?'#41C6F2':kind==='talent'?'#9CBAF7':'#FF873A';
 const off={level:0,kind,trail:0,width:0,ring:0,particles:0,aura:0,duration:0,color,hot,talent};
 if(mode==='A'||reduced)return off;
 // H: preserve C's high-impact shots, but reserve routine contacts for
 // lower intensity; ordinary serve/return have no optional VFX at all.
 if(mode==='H'){
  if(kind==='ordinary'&&(stroke.shot==='serve'||stroke.shot==='return'))return off;
  const signature=kind==='smash'||kind==='recovery'||kind==='talent'||kind==='deep-lob'&&t?.quality==='excellent';
  return spectacleSpec(signature?'C':'B',stroke,t,reduced);
 }
 if(mode==='B')return {...off,level:1,trail:kind==='smash'?.16:.09,width:kind==='smash'?4:2.4,ring:kind==='smash'?12:7,particles:kind==='smash'?5:3,duration:.16};
 if(mode==='C')return {...off,level:special?2:1,trail:special?.28:.13,width:special?8:3.8,ring:special?20:9,particles:special?8:4,aura:special&&kind!=='talent'?19:0,duration:special?.26:.18};
 return {...off,level:3,trail:special?.54:.36,width:special?17:11,ring:special?34:23,particles:special?14:10,aura:kind==='talent'?0:special?32:23,duration:.38};
}
