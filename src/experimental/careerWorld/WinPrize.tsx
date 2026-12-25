import { Coins, Shirt } from 'lucide-react';
import type { winPrize } from '../w19/deltaEngine';

const money = (cents: number) => cents < 10_000 && cents % 100 ? (cents / 100).toFixed(2) : Math.floor(cents / 100).toLocaleString('en-US');
/** What a win here pays: the money, and the shirt when it also brings an item. A repeat against a beaten pair pays less and is drawn quieter. */
export function WinPrize({ prize }: { prize: ReturnType<typeof winPrize> }) {
  if (!prize) return null;
  const sum = `${prize.about ? '≈' : ''}$${money(prize.cents)}`;
  return <span className="cw-win-prize" data-testid="cw-win-prize" data-about={prize.about || undefined} role="img" aria-label={`For a win: ${sum}${prize.gear ? ' and an item' : ''}`}>
    <Coins size={14} aria-hidden="true" /><b className="x2-num">{sum}</b>{prize.gear && <Shirt size={15} fill="currentColor" aria-hidden="true" />}</span>;
}
