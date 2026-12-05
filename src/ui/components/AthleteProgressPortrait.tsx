import type { AthleteState } from '../../core/types';
import { CareerHonors } from './CareerHonors';
import { getCareerStage } from '../../core/progression/careerPresentation';
import { athleteVisualProgress } from '../../core/progression/visualProgress';
import { heroArt } from '../../game/assets/livingAthleteArt';
import { AthleteFrame } from './AthleteFrame';

const kitNames = ['Neighborhood kit', 'Club kit', 'Circuit kit'];

export function AthleteProgressPortrait({ state }: { state: AthleteState }) {
  const progress = athleteVisualProgress(state);
  const stage = getCareerStage(state);
  const nextKit = progress.kitStage === 1 ? 4 : progress.kitStage === 2 ? 8 : undefined;

  return <>
    <section data-testid="athlete-progress-portrait" className="athlete-locker">
      <svg viewBox="0 0 96 110" className="athlete-locker-sprite" role="img"
        aria-label={kitNames[progress.kitStage - 1]}>
        <ellipse cx="48" cy="94" rx="26" ry="6" fill="#16282d" opacity=".74" />
        <g transform="translate(48 94)">
          <AthleteFrame athlete={heroArt(progress.kitStage)} pose="ready" scale={1.7}/>
        </g>
      </svg>
      <div className="athlete-locker-info">
        <div className="text-[11px] font-bold uppercase tracking-wider" style={{ color: stage.accent }}>
          {stage.label}
        </div>
        <h2>{state.athleteName}</h2>
        <p>{kitNames[progress.kitStage - 1]} · Lv {progress.level}</p>
        <p>
          {progress.wins} {progress.wins === 1 ? 'win' : 'wins'} · {progress.completedSeasons}{' '}
          {progress.completedSeasons === 1 ? 'season' : 'seasons'}
        </p>
        {nextKit && <p className="athlete-kit-next">Next kit at Lv {nextKit}</p>}
      </div>
    </section>
    {state.league.totalPlayed > 0 && <CareerHonors state={state}/>}
  </>;
}
