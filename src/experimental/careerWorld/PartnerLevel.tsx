import './partnerLevel.css';
import type { CSSProperties } from 'react';
import { MATE_STEP, MATE_VETERAN } from '../livePractice/kitLaw';

const LOW = MATE_STEP[0], TOP = MATE_STEP[4] + MATE_VETERAN;
/** Where the partner stands against the athlete. The middle mark is the athlete; the pair grows from a little below to a little above. */
export function PartnerLevel({ step, ru }: { step: number; ru: boolean }) {
  const zone = step < -15 ? 'below' : step > 15 ? 'above' : 'even';
  const text = { below: ['Just below you', 'Чуть слабее вас'], even: ['Your level', 'Вашего уровня'], above: ['Just above you', 'Чуть сильнее вас'] }[zone][ru ? 1 : 0];
  return <span className="cw-mate-level" data-testid="cw-partner-level" data-zone={zone}>
    <i aria-hidden="true" style={{ '--at': (step - LOW) / (TOP - LOW) } as CSSProperties} />{text}
  </span>;
}
