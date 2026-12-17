import type { X2AthleteTab } from './WaveX2Athlete';

export function athleteTabFromKey(tabs: readonly X2AthleteTab[], current: X2AthleteTab, key: string) {
  const index = tabs.indexOf(current);
  if (index < 0) return;
  if (key === 'Home') return tabs[0];
  if (key === 'End') return tabs.at(-1);
  if (key === 'ArrowRight') return tabs[(index + 1) % tabs.length];
  if (key === 'ArrowLeft') return tabs[(index + tabs.length - 1) % tabs.length];
}
