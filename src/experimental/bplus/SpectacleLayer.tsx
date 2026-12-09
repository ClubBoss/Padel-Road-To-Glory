import type {SpectacleSpec} from './spectacle';
import type {RallyFlightGeometry,SampledBallState} from '../../ui/components/RallyCourt';

type XY={x:number;y:number};
const clamp=(n:number)=>Math.max(0,Math.min(1,n));
const point=(p:XY)=>p.x.toFixed(2)+','+p.y.toFixed(2);
function set(el:Element|undefined|null,attrs:Record<string,string|number>){
 if(el)for(const [k,v] of Object.entries(attrs))el.setAttribute(k,typeof v==='number'?v.toFixed(3):v);
}
/** Bounded, deterministic SVG presentation. Reads the common phase; never changes ball samples. */
export function applySpectacle(root:SVGGElement|null,s:SpectacleSpec,p:number,path:RallyFlightGeometry,sample:(phase:number)=>SampledBallState){
 if(!root)return;
 if(!s.level){
  set(root,{'data-level':0,'data-kind':s.kind,'data-active':'0','data-burst':'0','data-aura':'0','data-talent':'0'});
  for(const el of root.querySelectorAll('[data-vfx-aura],[data-vfx-aura-inner],[data-vfx-tail-wide],[data-vfx-tail],[data-vfx-tail-core],[data-vfx-ring],[data-vfx-ring-inner],[data-vfx-particle],[data-vfx-talent]'))if(el.getAttribute('opacity')!=='0')el.setAttribute('opacity','0');
  return;
 }
 const t=clamp((p-.22)/Math.max(.001,s.duration));
 const burst=s.level>0&&p>=.22&&p<.22+s.duration;
 const tail=s.level>0&&p>.22;
 const aura=s.aura>0&&p>=.10&&p<.22+s.duration;
 const talent=Boolean(s.level>=2&&s.talent&&burst);
 const opacity=burst?(1-t):0;
 set(root,{'data-level':s.level,'data-kind':s.kind,'data-active':burst||tail||aura?'1':'0','data-burst':burst?'1':'0','data-aura':aura?'1':'0','data-talent':talent?'1':'0'});
 const q=(selector:string)=>root.querySelector(selector);
 const from=path.from;
 const floor=path.fromFloor;
 set(q('[data-vfx-aura]'),{cx:floor.x,cy:floor.y,rx:s.aura,ry:s.aura*.39,opacity:aura?.32*(1-clamp((p-.10)/(.12+s.duration))):0});
 set(q('[data-vfx-aura-inner]'),{cx:floor.x,cy:floor.y,rx:s.aura*.75,ry:s.aura*.28,opacity:aura?.60*(1-clamp((p-.10)/(.12+s.duration))):0});
 set(q('[data-vfx-ring]'),{cx:from.x,cy:from.y,r:4+s.ring*t,opacity:opacity*(s.level===3?.92:.72)});
 set(q('[data-vfx-ring-inner]'),{cx:from.x,cy:from.y,r:3+s.ring*.55*t,opacity:s.level>=2?opacity*.55:0});
 // Deterministic path sampled only behind the true ball. Ball core renders later.
 const ps=Array.from({length:11},(_,i)=>sample(Math.max(.22,p-s.trail*(1-i/10))));
 const coords=ps.map(point).join(' ');
 const core=ps.slice(4).map(point).join(' ');
 set(q('[data-vfx-tail-wide]'),{points:coords,'stroke-width':s.width*1.7,opacity:tail&&s.level>=2?.24:0});
 set(q('[data-vfx-tail]'),{points:coords,'stroke-width':s.width,opacity:tail?(s.level===3?.82:s.level===2?.67:.42):0});
 set(q('[data-vfx-tail-core]'),{points:core,'stroke-width':Math.max(1,s.width*.30),opacity:tail&&s.level>=2?.82:0});
 for(const [i,el] of Array.from(root.querySelectorAll('[data-vfx-particle]')).entries()){
  const a=i*Math.PI*2/Math.max(1,s.particles)+.31;const d=5+s.ring*.9*t;
  const x=from.x+Math.cos(a)*d,y=from.y+Math.sin(a)*d;
  const l=s.level===3?7:s.level===2?4:2.6;
  set(el,{x1:x,y1:y,x2:x+Math.cos(a)*l*(1-t),y2:y+Math.sin(a)*l*(1-t),opacity:i<s.particles?opacity*.9:0,'stroke-width':s.level===3?2.8:1.65});
 }
 // Pair-level technique event: no actor aura, no success badge, no promise of a winner.
 set(q('[data-vfx-talent]'),{opacity:talent?.92:0});
}
export function SpectacleLayer({spec,locale,layerRef}:{spec:SpectacleSpec;locale:'en'|'ru';layerRef:React.Ref<SVGGElement>}){
 return <g ref={layerRef} data-testid="spectacle-layer" data-kind={spec.kind} aria-hidden="true" pointerEvents="none">
  <ellipse data-vfx-aura="" fill={spec.hot} opacity="0"/>
  <ellipse data-vfx-aura-inner="" fill="none" stroke={spec.color} strokeWidth="2" opacity="0"/>
  <polyline data-vfx-tail-wide="" fill="none" stroke={spec.hot} strokeLinecap="round" strokeLinejoin="round" opacity="0"/>
  <polyline data-vfx-tail="" fill="none" stroke={spec.level>=2?spec.hot:spec.color} strokeLinecap="round" strokeLinejoin="round" opacity="0"/>
  <polyline data-vfx-tail-core="" fill="none" stroke="#FFF6CF" strokeLinecap="round" strokeLinejoin="round" opacity="0"/>
  <circle data-vfx-ring="" fill="none" stroke={spec.color} strokeWidth={spec.level===3?3:1.8} opacity="0"/>
  <circle data-vfx-ring-inner="" fill="none" stroke={spec.hot} strokeWidth="2" opacity="0"/>
  {Array.from({length:14},(_,i)=><line key={i} data-vfx-particle="" stroke={i%3===0?spec.hot:spec.color} strokeLinecap="round" opacity="0"/>)}
  {spec.talent&&<g data-vfx-talent="" data-talent-id={spec.talent.id} data-talent-pair={spec.talent.pair} data-talent-success={String(spec.talent.success)} opacity="0">
   <rect x="83" y="30" width="134" height="18" rx="4" fill="#152636" stroke="#BDD6EF" strokeWidth="1"/>
   <text x="150" y="42" textAnchor="middle" fill="#E0EEFF" fontSize="8" fontWeight="700">{locale==='ru'?'ПАРНАЯ ТЕХНИКА':'PAIR TECHNIQUE'}</text>
  </g>}
 </g>;
}
