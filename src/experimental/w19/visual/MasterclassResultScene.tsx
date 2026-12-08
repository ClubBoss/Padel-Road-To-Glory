import type { RacketSpecs } from '../../../core/types';
import { heroArt, partnerArt } from '../../../game/assets/livingAthleteArt';
import { MasterclassAthlete } from './MasterclassAthlete';

export type DeltaCelebration = 'title' | 'mastery' | 'first';

// A compact reaction vignette, never a source of rewards or sporting results.
// Its distinction is determined by the actual saved match receipt.
export function MasterclassResultScene({ won, celebration, kit, partner, heroEquipment, visual, product=false,artDirection }: {
  artDirection?:import('../../bplus/ArtSlice').ArtDirection;
  product?: boolean; visual?: boolean; won: boolean; celebration?: DeltaCelebration; kit: number; partner: string;
  heroEquipment?: {racketStyle?: RacketSpecs['visualStyle']; championShirt?: boolean;kitColors?:import('../../bplus/ArtSlice').KitColors;artLoadout?:import('../../bplus/ArtSlice').ArtKit['artLoadout']};
}) {
  const milestone = won && Boolean(celebration);
  const trophy = won && (celebration === 'title' || celebration === 'mastery');
  const light = won ? '#9bc7a7' : '#b18d88';
  return <svg aria-hidden="true" data-testid="delta-result-scene"
    data-art-result={artDirection} data-product={product||undefined} data-outcome={won ? 'win' : 'loss'} data-celebration={won ? celebration ?? 'ordinary' : 'defeat'}
    viewBox={artDirection&&trophy?"0 0 160 80":"0 0 120 80"} className={"block w-[104px] max-w-[36%] shrink-0 rounded-md border border-white/15"+(visual?" sunny-result-scene":"")}
    shapeRendering="crispEdges">
    <rect width={artDirection&&trophy?160:120} height="80" fill={won ? '#233e40' : '#3c343b'}/>
    <path d={artDirection&&trophy?"M0 0h160v35H0z":"M0 0h120v35H0z"} fill={won ? '#395c60' : '#534b55'}/>
    <path d="M0 8h120v2H0zM0 35h120v3H0zM18 8h2v27h-2zM100 8h2v27h-2z" fill="#26343b"/>
    <path d={artDirection&&trophy?"M0 41h160v39H0z":"M0 41h120v39H0z"} fill={won ? '#335d59' : '#49454e'}/>
    <path d="M0 66h120M60 41v39" stroke={light} strokeWidth="1" opacity=".5"/>
    <path d="M7 12h26v2H7zM87 12h26v2H87z" fill={light} opacity=".6"/>
    {milestone && <g fill="#edc47d">
      {[[9,20],[18,35],[29,7],[86,8],[101,25],[111,39]].map(([x,y],i)=><path key={i} d={'M'+x+' '+y+'h2v5h-2z'}/>)}
      {trophy ? <g transform={artDirection?"translate(71 5) scale(1.7)":product?"translate(49 5) scale(1.4)":"translate(52 7)"}><path d="M0 0h16v5h4v8h-7v5H9v5h6v3H1v-3h6v-5H3v-5h-7V5h4z" fill="#dab06a"/><path d="M3 2h4v13H3z" fill="#ffe1a0"/></g> :
      <path d="M60 5l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" />}
    </g>}
    {artDirection&&trophy&&<g><path d="M57 49h46v7H57zM61 56h38v8H61z" fill="#9b7747"/><path d="M60 50h40v3H60z" fill="#f0c77b"/><path d="M18 5h4v20h-4zM138 5h4v20h-4zM15 7h10v3H15zM135 7h10v3H135z" fill="#e5c184"/><path d="M28 15h3v3h-3zM125 19h3v3h-3zM53 7h3v3h-3zM111 5h3v3h-3z" fill="#f1d59c"/></g>}
    <ellipse cx="36" cy="73" rx="19" ry="3" fill="#182b32" opacity=".7"/>
    <ellipse cx={artDirection&&trophy?124:84} cy="73" rx="19" ry="3" fill="#182b32" opacity=".7"/>
    <g transform="translate(36 71)"><MasterclassAthlete athlete={heroArt(artDirection?1:kit)} artDirection={artDirection} {...heroEquipment} pose={won ? 'celebrate' : 'reset'} scale={1.2}/></g>
    <g transform={artDirection&&trophy?"translate(124 71)":"translate(84 71)"}><MasterclassAthlete athlete={partnerArt(partner)} artDirection={artDirection} pose={won ? 'celebrate' : 'reset'} scale={1.2} flip/></g>
  </svg>;
}
