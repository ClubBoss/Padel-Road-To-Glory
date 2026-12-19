import { POWER_RACKET_V2, type RacketModelChoiceV1, isRacketModelV2 } from '../bplus/racketChoiceV1';
import type { T } from './waveX2Model';

/** Copy for the new earned models only; historic offers and saved selections keep their own wording. */
export function racketDepthCopy(model: RacketModelChoiceV1 | undefined, t: T) {
  if (!isRacketModelV2(model)) return;
  return model === POWER_RACKET_V2 ? {
    name: 'Backyard Drive',
    trade: t('+0.60 Power, −0.60 Control', '+0,60 силы, −0,60 контроля'),
    use: t('More pace on prepared overheads.', 'Быстрее мяч при подготовленном ударе над головой.'),
  } : {
    name: 'Backyard Precision',
    trade: t('−0.60 Power, +0.60 Control', '−0,60 силы, +0,60 контроля'),
    use: t('Tighter placement after the glass.', 'Точнее возврат после стекла.'),
  };
}
