import type { AthleteState } from '../types';
export function athleteVisualProgress(state: AthleteState) {
  const completedSeasons = Math.floor(state.league.totalPlayed / 3);
  const dominant = state.axes.power >= state.axes.agility && state.axes.power >= state.axes.control ? 'power' :
    state.axes.agility >= state.axes.control ? 'agility' : 'control';
  const shirt = dominant === 'power' ? '#CA8262' : dominant === 'agility' ? '#62BF94' : '#7AB8EC';
  return { completedSeasons, wins: state.league.totalWins, dominant, shirt,
    medals: Math.min(3, Math.floor(state.league.totalWins / 3)),
    level: state.careerLevel, kitStage: state.careerLevel >= 8 ? 3 : state.careerLevel >= 4 ? 2 : 1 };
}
