export type CourtPauseFocusIntent = 'pause' | 'resume' | 'finish';

export function courtPauseFocusTarget(intent: CourtPauseFocusIntent | undefined, surface: {
  phase: string; menu: boolean; hidden: boolean; finishing?: 'running' | 'failed' | 'resource_limit';
}) {
  if (surface.menu || surface.hidden) return;
  if (intent === 'resume' && !surface.finishing && ['ready', 'live', 'ended'].includes(surface.phase)) return 'toolbar';
  if (surface.phase !== 'paused') return;
  if (intent === 'pause' && !surface.finishing) return 'continue';
  if (intent === 'finish' && surface.finishing) return surface.finishing === 'running' ? 'finishing' : 'reopen';
}
