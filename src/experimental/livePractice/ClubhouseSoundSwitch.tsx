import { Volume2, VolumeX } from 'lucide-react';

/** Stable name and positive state shared by the Clubhouse rail and court.
 * The caller owns its gesture, playback session and preference persistence. */
export function ClubhouseSoundSwitch({ enabled, ru, onToggle, compact = false, className, testId }: {
  enabled: boolean;
  ru: boolean;
  onToggle: () => void;
  compact?: boolean;
  className?: string;
  testId?: string;
}) {
  const Icon = enabled ? Volume2 : VolumeX;
  return <button type="button" className={className} style={compact ? { minWidth: 44, minHeight: 44 } : undefined} role="switch" data-testid={testId}
    aria-label={ru ? 'Звук корта' : 'Court sound'} aria-checked={enabled} onClick={onToggle}>
    <Icon size={compact ? 16 : 17} aria-hidden="true" />
    {!compact && (enabled ? ru ? 'Вкл' : 'On' : ru ? 'Выкл' : 'Off')}
  </button>;
}
