import {hybridFrames,hybridRackets} from './hybridArtData';
import type {ArtKit} from '../../bplus/ArtSlice';
import type {AthletePose} from '../../../game/assets/livingAthleteArt';

export function hybridCourtMode(search:string):'B'|'C'|undefined {
 const q=new URLSearchParams(search);
 return q.get('sportfirst')==='bplus-sport-hybrid-art'?(q.get('court')==='C'?'C':'B'):undefined;
}
type FrameKey=keyof typeof hybridFrames;
type RacketKey=keyof typeof hybridRackets;
export function hybridRacketKey(loadout:ArtKit['artLoadout']|undefined):RacketKey|undefined {
 const k=loadout??{};
 if(Object.entries(k).some(([slot,id])=>Boolean(id)&&slot!=='racket'))return;
 return !k.racket?'starter':k.racket==='1:racket:common'?'backyard':k.racket==='2:racket:common'?'northglass':undefined;
}
export function hybridIdentity(name:string,hero:boolean,far:boolean){
 if(hero)return 'alex-rear';
 if(!far&&name==='Mateo Vega')return 'mateo-rear';
 if(far&&name==='Mia')return 'mia-front';
 if(far&&name==='Leo')return 'leo-front';
}
export function hybridFrameKey(identity:string,pose:AthletePose,strokeKind?:'forehand'|'backhand',runDirection?:number):FrameKey|undefined {
 // No reflection: mirroring an authored right-handed athlete changes the leading hand.
 // Only use the authored running direction when the existing movement points right.
 const authored=pose==='ready'||pose==='rear'||pose==='reset'||pose==='idle'?'ready':pose==='step'&&runDirection!==undefined&&runDirection>2?'runA':pose==='swing'?strokeKind:undefined;
 const k=identity+'-'+authored;
 return Object.prototype.hasOwnProperty.call(hybridFrames,k)?k as FrameKey:undefined;
}
export function hybridRacketPlacement(frame:typeof hybridFrames[FrameKey],racket:typeof hybridRackets[RacketKey],target?:{x:number;y:number}){
 const hx=frame.hand[0]-frame.foot[0],hy=frame.hand[1]-frame.foot[1];
 const dx=racket.face[0]-racket.grip[0],dy=racket.face[1]-racket.grip[1];
 const length=Math.hypot(dx,dy);
 // Default racket rests diagonally upward from the authored right-hand socket.
 let angle=25,stretch=1;
 if(target){
  const vx=target.x-hx,vy=target.y-hy;stretch=Math.hypot(vx,vy)/length;
  // Refuse short/long or below-hand contact solutions: do not bend the source body
  // or alter native ball coordinates to create a spurious contact.
  if(stretch<.82||stretch>1.18||vy>5)return;
  angle=(Math.atan2(vy,vx)-Math.atan2(dy,dx))*180/Math.PI;
 }
 return {hx,hy,angle,stretch};
}
export function hybridCourtFrame({name,hero,far,pose,scale,className,loadout,strokeKind,runDirection,contact}:{
 name:string;hero:boolean;far:boolean;pose:AthletePose;scale:number;className?:string;loadout?:ArtKit['artLoadout'];
 strokeKind?:'forehand'|'backhand';runDirection?:number;contact?:{x:number;y:number};
}){
 const identity=hybridIdentity(name,hero,far),racketKey=hybridRacketKey(hero?loadout:undefined);
 if(!identity||!racketKey)return;
 const frameKey=hybridFrameKey(identity,pose,strokeKind,runDirection);
 if(!frameKey)return;
 const frame=hybridFrames[frameKey],racket=hybridRackets[racketKey];
 const placement=hybridRacketPlacement(frame,racket,contact?{x:contact.x/scale,y:contact.y/scale}:undefined);
 if(!placement)return;
 const {hx,hy,angle,stretch}=placement;
 return <g transform={'scale('+scale+')'} className={className} aria-hidden="true" data-hybrid-identity={identity} data-hybrid-pose={frameKey} data-hybrid-racket={hero?loadout?.racket??'starter:racket':'npc:starter'} data-art-loadout={hero?JSON.stringify(loadout??{}):undefined} data-hybrid-contact={contact?'registered':undefined}>
  <image href={'/assets/hybrid-art/'+frameKey+'.png'} x={-frame.foot[0]} y={-frame.foot[1]} width={frame.logicalWidth} height={frame.logicalHeight} preserveAspectRatio="none"/>
  <g transform={'translate('+hx+' '+hy+') rotate('+angle+') scale('+stretch+')'} data-hybrid-grip="true">
   <image href={'/assets/hybrid-art/racket-'+racketKey+'.png'} x={-racket.grip[0]} y={-racket.grip[1]} width={racket.logicalWidth} height={racket.logicalHeight} preserveAspectRatio="none"/>
  </g>
 </g>;
}
