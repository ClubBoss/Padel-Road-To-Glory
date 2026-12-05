export const ATHLETE_SHEET = '/assets/w08/athletes.png';
export const FRAME_WIDTH = 48;
export const FRAME_HEIGHT = 52;
export const FEET_Y = 46;

const PEOPLE = ['hero', 'hero_club', 'hero_pro', 'mateo', 'sofia', 'lucas', 'elena', 'rival_a', 'rival_b', 'mara', 'rafi'] as const;
const POSES = ['idle', 'ready', 'rear', 'step', 'swing', 'overhead', 'celebrate', 'reset',
  'barista', 'lift', 'run', 'eat', 'rest', 'study', 'run_stride', 'work_reach', 'lift_high', 'eat_sip', 'stretch',
  'breathe', 'volley', 'lob', 'glass', 'serve', 'rest_breathe', 'wave'] as const;

export type AthleteArt = typeof PEOPLE[number];
export type AthletePose = typeof POSES[number];
export const SHEET_WIDTH = FRAME_WIDTH * POSES.length;
export const SHEET_HEIGHT = FRAME_HEIGHT * PEOPLE.length;

export function athleteFrame(athlete: AthleteArt, pose: AthletePose) {
  const column = POSES.indexOf(pose);
  const row = PEOPLE.indexOf(athlete);
  return { index: row * POSES.length + column, x: column * FRAME_WIDTH, y: row * FRAME_HEIGHT };
}

export function heroArt(kitStage: number): AthleteArt {
  return kitStage >= 3 ? 'hero_pro' : kitStage === 2 ? 'hero_club' : 'hero';
}

export function partnerArt(partnerName: string): AthleteArt {
  const first = partnerName.split(' ')[0];
  return first === 'Sofia' ? 'sofia' : first === 'Lucas' ? 'lucas' : 'mateo';
}

const CURRENT_PORTRAITS: Readonly<Record<string, AthleteArt>> = {
  portrait_hero: 'hero',
  portrait_npc_diego: 'mateo',
  portrait_npc_maya: 'sofia',
  portrait_npc_arthur: 'lucas',
  portrait_npc_clara: 'elena',
};

export function livingPortrait(key: string, stage = 1): string | undefined {
  const art = key === 'portrait_hero' ? heroArt(stage) : CURRENT_PORTRAITS[key];
  return art && '/assets/w08/' + art + '-portrait.png';
}
