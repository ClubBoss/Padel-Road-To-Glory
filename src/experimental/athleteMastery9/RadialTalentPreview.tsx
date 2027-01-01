import { useLayoutEffect, useRef, type CSSProperties } from 'react';
import { Check, Flame, Footprints, Lock, Mountain, Target, GitMerge, Sparkles } from 'lucide-react';
import type { Axis } from '../../lib/legacies/progression';
import type { TechniqueIdV1 } from './techniqueRegistryV1';
if (import.meta.env.DEV) void import('./radialTalentPreview.css');

export type RadialConcept = 'heavy_angle' | 'sustained_attack' | 'moving_placement';
type Key = TechniqueIdV1 | RadialConcept;
type Node = { key: Key; x: number; y: number; label: string; axes: readonly Axis[]; technique?: TechniqueIdV1; concept?: RadialConcept };
/** Geometry only: the ordinary tree remains the authority for every rank, gate and action. */
export const RADIAL_NODES: readonly Node[] = [
  {key:'flat_drive',x:50,y:14,label:'Fire',axes:['power'],technique:'flat_drive'},
  {key:'net_rush',x:85,y:50,label:'Air',axes:['agility'],technique:'net_rush'},
  {key:'reset_lob',x:50,y:86,label:'Earth',axes:['endurance'],technique:'reset_lob'},
  {key:'soft_angle',x:15,y:50,label:'Water',axes:['control'],technique:'soft_angle'},
  {key:'overhead_finish',x:82,y:23,label:'Fire × Air',axes:['power','agility'],technique:'overhead_finish'},
  {key:'glass_counter',x:82,y:77,label:'Air × Earth',axes:['agility','endurance'],technique:'glass_counter'},
  {key:'patient_bandeja',x:18,y:77,label:'Earth × Water',axes:['endurance','control'],technique:'patient_bandeja'},
  {key:'heavy_angle',x:18,y:23,label:'Water × Fire',axes:['control','power'],concept:'heavy_angle'},
  {key:'sustained_attack',x:50,y:40,label:'Fire × Earth',axes:['power','endurance'],concept:'sustained_attack'},
  {key:'moving_placement',x:50,y:60,label:'Air × Water',axes:['agility','control'],concept:'moving_placement'},
];
const AXIS = {power:'Power',agility:'Agility',control:'Control',endurance:'Endurance'} as const;
const COLOR:Record<Axis,string>={power:'#ff9b79',agility:'#91eadb',control:'#8accff',endurance:'#efcb8a'};
const ICON={power:Flame,agility:Footprints,control:Target,endurance:Mountain};
const CONCEPT:Record<RadialConcept,{title:string;description:string}>={
  heavy_angle:{title:'Heavy Angle',description:'Proposed faster diagonal groundstroke after a clean contact.'},
  sustained_attack:{title:'Sustained Attack',description:'Proposed pressure drive option for long rallies.'},
  moving_placement:{title:'Moving Placement',description:'Proposed contextual placement aid on a moving volley.'},
};
export type RadialTechniqueView={name:string;status:string;tier:number;admitted:boolean};
export function isRadialTalentPreviewLocation(dev:boolean, address:Pick<Location,'pathname'|'hostname'|'hash'>) {
  return dev && ['/playtest','/playtest/'].includes(address.pathname) &&
    ['127.0.0.1','localhost','[::1]'].includes(address.hostname) && address.hash==='#radial-talent-test';
}
export function radialTalentPreviewEnabled() {
  return typeof location!=='undefined' && isRadialTalentPreviewLocation(import.meta.env.DEV, location);
}

function stateLabel(t:RadialTechniqueView|undefined) {
  if (!t?.admitted) return 'Concept';
  switch(t.status){
    case 'equipped': return 'On court';
    case 'locked': return 'Locked';
    case 'ready-to-learn': return 'Learn free';
    case 'ready-to-equip': return 'Equip ready';
    case 'needs-slot': return 'Slots full';
    case 'needs-point': return 'Needs 1 SP';
    default: return 'Learned';
  }
}

export function RadialTalentPreview({ranks,techniques,selected,concept,onTechnique,onConcept}:{
  ranks:Readonly<Record<Axis,number>>;techniques:Readonly<Record<TechniqueIdV1,RadialTechniqueView>>;
  selected:TechniqueIdV1;concept?:RadialConcept;onTechnique:(id:TechniqueIdV1,keyboard:boolean)=>void;onConcept:(id:RadialConcept)=>void;
}) {
 const focus=useRef<HTMLElement>(null);
 useLayoutEffect(()=>{
   if(concept){focus.current?.scrollIntoView({block:'center',behavior:'instant'});focus.current?.focus({preventScroll:true});}
 },[concept]);
 const active=concept??selected;
 function tile(n:Node){
   const t=n.technique?techniques[n.technique]:undefined, c=n.concept?CONCEPT[n.concept]:undefined;
   const title=t?.name??c?.title??n.label, single=n.axes.length===1, Icon=single?ICON[n.axes[0]!]:GitMerge;
   const status=t?.admitted?t.status:'planned', state=stateLabel(t);
   const isCrossover=n.x===50&&!single;
   const rank=single?`${AXIS[n.axes[0]!]} R${ranks[n.axes[0]!]}`:undefined;
   const note=rank?`${rank} · ${state}`:state;
   return <button key={n.key} type="button" className={`rt-node ${single?'rt-pole':isCrossover?'rt-cross':'rt-bridge'}`}
     data-testid={`rt-${n.key}`} data-tone={status} aria-pressed={active===n.key}
     aria-label={`${n.label}: ${title}, ${note}`} style={{'--rt-a':COLOR[n.axes[0]!],'--rt-b':COLOR[n.axes[1]??n.axes[0]!],left:n.x+'%',top:n.y+'%'} as CSSProperties}
     onClick={e=>{if(n.technique)onTechnique(n.technique,e.detail===0);else if(n.concept)onConcept(n.concept);}}>
     <span className="rt-emblem"><Icon size={single?25:16} aria-hidden="true"/>{status==='equipped'?<Check className="rt-mark" size={12} aria-hidden="true"/>:status==='locked'||status==='planned'?<Lock className="rt-mark" size={11} aria-hidden="true"/>:status==='ready-to-learn'||status==='ready-to-equip'?<Sparkles className="rt-mark is-ready" size={12} aria-hidden="true"/>:null}</span>
     <strong>{n.label}</strong><small>{rank?rank.replace('Endurance','End'):state}</small>
   </button>;
 }
 return <section className="rt-preview" aria-label="Radial technique map" data-testid="radial-talent-preview">
  <header><div><strong>Find your game</strong></div><span>TEST</span></header>
  <div className="rt-map">
   <svg className="rt-lines" viewBox="0 0 300 340" preserveAspectRatio="none" aria-hidden="true">
     <ellipse cx="150" cy="170" rx="105" ry="122" className="rt-ring"/>
     <path className="rt-arc" d="M150 48Q211 42 246 78Q255 125 255 170Q252 221 246 262Q205 294 150 292Q95 294 54 262Q45 221 45 170Q45 119 54 78Q89 42 150 48Z"/>
     <path className="rt-opposite" d="M150 48V292M45 170H255"/>
     <ellipse cx="150" cy="170" rx="71" ry="101" className="rt-inner"/>
   </svg>
   {RADIAL_NODES.map(tile)}
  </div>
  {concept&&<section ref={focus} tabIndex={-1} className="rt-concept" aria-live="polite" data-testid="rt-concept-focus"><strong>{CONCEPT[concept].title}</strong><p>{CONCEPT[concept].description}</p><small><Lock size={14} aria-hidden="true"/> Design concept · not available in play. No points can be spent here.</small></section>}
 </section>;
}
