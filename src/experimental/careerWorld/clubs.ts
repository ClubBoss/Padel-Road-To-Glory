import type { CSSProperties } from 'react';
import { paintedArt } from './paintedArt';
import { visualWorldClubStage } from '../visualWorld/visualWorldAssets';

/** Where each of the seven funded projects stands. The hometown courts are the Municipal hall; the academy is on the clay club's hill. */
export const PROJECT_PLACE: readonly number[] = [0, 1, 2, 3, 3, 0, 1];
export const projectArt = (number: number) => paintedArt(`/assets/visual-world/projects/project-${number}.webp`);
/** Projects already paid for at one club. They are funded in order, so the count is the whole record. */
export const projectsAt = (club: number, funded: number): readonly number[] => PROJECT_PLACE.flatMap((at, i) => at === club && i < funded ? [i + 1] : []);
/** The club's stage picture with everything the player has built there. An untouched club stays exactly as it was. */
export const clubLayers = (club: number, funded: number): string => [...[...projectsAt(club, funded)].reverse().map(n => `url("${projectArt(n)}")`), `url("${visualWorldClubStage(club)}")`].join(', ');
export const clubStyle = (club: number, funded: number): CSSProperties => ({ backgroundImage: clubLayers(club, funded) });
