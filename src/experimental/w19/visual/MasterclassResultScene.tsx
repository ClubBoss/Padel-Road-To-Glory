import type { RacketSpecs } from '../../../core/types';
import { heroArt, partnerArt } from '../../../game/assets/livingAthleteArt';
import { UnifiedAthleteSprite } from '../../v9b/UnifiedAthleteSprite';

export type DeltaCelebration = 'title' | 'mastery' | 'first';

// A compact reaction vignette, never a source of rewards or sporting results.
// Its distinction is determined by the actual saved match receipt.
export function MasterclassResultScene({ won, celebration, kit, partner, racketStyle, championShirt, workshopEdition, gearLevel }: {
  won: boolean;
  celebration?: DeltaCelebration;
  kit: number;
  partner: string;
  racketStyle?: RacketSpecs['visualStyle'];
  championShirt?: boolean;
  workshopEdition?: 'original' | 'placement' | 'overhead';
  gearLevel?: number;
}) {
  const milestone = won && Boolean(celebration);
  const trophy = won && (celebration === 'title' || celebration === 'mastery');
  const light = won ? '#9bc7a7' : '#b18d88';
  return <svg aria-hidden="true" data-testid="delta-result-scene"
    data-outcome={won ? 'win' : 'loss'} data-celebration={won ? celebration ?? 'ordinary' : 'defeat'}
    viewBox="0 0 120 80" className="block w-[104px] max-w-[36%] shrink-0 rounded-md border border-white/15"
    shapeRendering="crispEdges">
    <rect width="120" height="80" fill={won ? '#233e40' : '#3c343b'}/>
    <path d="M0 0h120v35H0z" fill={won ? '#395c60' : '#534b55'}/>
    <path d="M0 8h120v2H0zM0 35h120v3H0zM18 8h2v27h-2zM100 8h2v27h-2z" fill="#26343b"/>
    <path d="M0 41h120v39H0z" fill={won ? '#335d59' : '#49454e'}/>
    <path d="M0 66h120M60 41v39" stroke={light} strokeWidth="1" opacity=".5"/>
    <path d="M7 12h26v2H7zM87 12h26v2H87z" fill={light} opacity=".6"/>
    {milestone && <g fill="#edc47d">
      {[[9,20],[18,35],[29,7],[86,8],[101,25],[111,39]].map(([x,y],i)=><path key={i} d={'M'+x+' '+y+'h2v5h-2z'}/>)}
      {trophy ? <g transform="translate(52 7)"><path d="M0 0h16v5h4v8h-7v5H9v5h6v3H1v-3h6v-5H3v-5h-7V5h4z" fill="#dab06a"/><path d="M3 2h4v13H3z" fill="#ffe1a0"/></g> :
      <path d="M60 5l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" />}
    </g>}
    <ellipse cx="36" cy="73" rx="19" ry="3" fill="#182b32" opacity=".7"/>
    <ellipse cx="84" cy="73" rx="19" ry="3" fill="#182b32" opacity=".7"/>
    <g transform="translate(36 71)">
      <UnifiedAthleteSprite
        athlete={heroArt(kit)}
        pose={won ? 'celebrate' : 'reset'}
        scale={1.2}
        kitStage={kit}
        racketStyle={racketStyle}
        championShirt={championShirt}
        workshopEdition={workshopEdition}
        gearLevel={gearLevel}
        context="result"
      />
    </g>
    <g transform="translate(84 71)">
      <UnifiedAthleteSprite
        athlete={partnerArt(partner)}
        pose={won ? 'celebrate' : 'reset'}
        scale={1.2}
        flip
        context="result"
      />
    </g>
  </svg>;
}
