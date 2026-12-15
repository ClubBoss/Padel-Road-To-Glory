import type { Bo3Terminal } from '../liveSettlement/bo3Proof';

// Display only: cupAuthority verifies the prior receipt belongs to this edition
// only when the current series is the final. A terminal is not yet a claim.
export function cupRoad(
  round: 'glass' | 'overhead',
  prior: Bo3Terminal['sets'] | undefined,
  completed: number,
  active: boolean,
  winner: Bo3Terminal['winner'] | undefined,
  t: (en: string, ru: string) => string,
) {
  const won = t('Won', 'Победа');
  const status = winner === 'far' ? t('Lost', 'Поражение')
    : winner === 'near' ? (round === 'glass' ? won : t('Claim trophy', 'Забрать кубок'))
    : (active ? t('Resume set ', 'Продолжить сет ') : t('Set ', 'Сет ')) + (completed + 1);
  if (round === 'overhead') {
    return [prior ? won + ' ' + prior.near + ':' + prior.far : '—', status];
  }
  return [status, winner === 'far' ? t('Not reached', 'Не пройден')
    : winner === 'near' ? t('Advance to enter', 'Перейдите в финал')
    : t('Win the semifinal', 'Выиграйте полуфинал')];
}
