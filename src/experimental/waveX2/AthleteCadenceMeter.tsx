import type { CSSProperties } from 'react';
import './athleteCadenceMeter.css';

/** Visual treatment of the same cumulative XP target, not a credit source. */
export function AthleteCadenceMeter({ xp, target, earned, label }: {
  xp: number; target: number; earned?: number; label: string;
}) {
  if (!Number.isSafeInteger(xp) || !Number.isSafeInteger(target) || xp < 0 || target <= 0 || xp > target) return null;
  const added = earned !== undefined && Number.isSafeInteger(earned) && earned > 0 && earned <= xp ? earned : 0;
  const style = {
    '--cadence-before': (xp - added) / target * 100 + '%',
    '--cadence-now': xp / target * 100 + '%',
  } as CSSProperties;
  return <span className="club-athlete-cadence-meter" data-testid="club-athlete-cadence-meter"
    data-earned-segment={added || undefined} role="progressbar" aria-label={label}
    aria-valuemin={0} aria-valuemax={target} aria-valuenow={xp} style={style} />;
}
