import type { AthleteKitColor } from './athleteDisplayName';
import type { T } from './waveX2Model';
import './athleteKitAccent.css';

export function kitColorLabel(color:AthleteKitColor,t:T) {
  return color === 'tide' ? t('Tide','Лазурный')
    : color === 'sunset' ? t('Sunset','Закатный') : t('Original','Исходный');
}

export function AthleteKitAccent({color, t, showOriginal=false}:{color?:AthleteKitColor;t:T;showOriginal?:boolean}) {
  const value=color ?? 'original';
  if (value === 'original' && !showOriginal) return null;
  return <span className="x2-athlete-kit-accent" data-athlete-kit-color={value}>
    <span aria-hidden="true" className="x2-athlete-kit-swatch" />{kitColorLabel(value,t)}
  </span>;
}
