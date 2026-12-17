/** During a paused between-point view, the Pause sheet owns the result;
 * Settings and settlement/recovery keep their own exclusive surfaces. */
export function pointOutcomeSurface(input: {
  clubhouse: boolean; canPause: boolean; result: boolean; finishedSet: boolean;
  phase: string; menu: boolean; finishing: boolean;
}): 'court' | 'pause' | undefined {
  if (!input.result) return;
  if (!input.clubhouse || !input.canPause || input.finishedSet || input.phase !== 'paused') return 'court';
  if (!input.menu && !input.finishing) return 'pause';
}
