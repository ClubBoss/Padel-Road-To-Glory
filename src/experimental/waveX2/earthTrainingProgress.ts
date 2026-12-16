/** Existing cumulative training thresholds for Earth. This is not the short-drill
 * curve for the other attributes, and has no sporting-effect prediction. */
export const EARTH_SESSION_SECONDS = 60;
export const earthTrainingGoal = (effort: number) => effort < 30 ? 30 : effort < 90 ? 90 : undefined;
