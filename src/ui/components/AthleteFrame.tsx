import {
  ATHLETE_SHEET, FRAME_WIDTH, FRAME_HEIGHT, FEET_Y, SHEET_WIDTH, SHEET_HEIGHT,
  athleteFrame, type AthleteArt, type AthletePose,
} from '../../game/assets/livingAthleteArt';

export function AthleteFrame({ athlete, pose, scale = 1, flip = false, className }: {
  athlete: AthleteArt; pose: AthletePose; scale?: number; flip?: boolean; className?: string;
}) {
  const frame = athleteFrame(athlete, pose);
  return <g transform={'scale(' + (flip ? -scale : scale) + ' ' + scale + ')'} className={className}>
    <svg x={-FRAME_WIDTH / 2} y={-FEET_Y} width={FRAME_WIDTH} height={FRAME_HEIGHT}
      viewBox={frame.x + ' ' + frame.y + ' ' + FRAME_WIDTH + ' ' + FRAME_HEIGHT} overflow="hidden" aria-hidden="true">
      <image href={ATHLETE_SHEET} width={SHEET_WIDTH} height={SHEET_HEIGHT} className="pixelated"/>
    </svg>
  </g>;
}
