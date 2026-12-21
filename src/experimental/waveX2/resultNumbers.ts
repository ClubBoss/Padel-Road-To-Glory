import { formatCashCents } from '../../core/economy/ledger';
import { signedGear } from './gearCompare';

const russianWhole = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 });
const russianGear = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 3 });

/** Localize the display of existing cents; keep the same in-game Cash symbol and amount. */
export function formatResultCash(cents: number, ru: boolean): string {
  if (!ru) return formatCashCents(cents);
  const abs = Math.abs(Math.round(cents));
  const rem = abs % 100;
  return (cents < 0 ? '−' : '') + '$' + russianWhole.format(Math.floor(abs / 100)) +
    (rem ? ',' + rem.toString().padStart(2, '0') : '');
}

export function formatResultGear(delta: number, ru: boolean): string {
  if (!ru) return signedGear(delta);
  return (delta > 0 ? '+' : delta < 0 ? '−' : '') + russianGear.format(Math.abs(delta));
}
