import { Coins, Gift, Trophy } from 'lucide-react';
import type { winPrize } from '../w19/deltaEngine';

const money = (cents: number) => cents < 10_000 && cents % 100 ? (cents / 100).toFixed(2) : Math.floor(cents / 100).toLocaleString('en-US');
/** What a win here pays: the money, and the case when it also brings one: what is inside stays a surprise. A repeat against a beaten pair pays less and is drawn quieter. */
export function WinPrize({ prize, dailyCap }: { prize: ReturnType<typeof winPrize>; /** Main Matchday prize only, when today’s daily cases have all been earned. */ dailyCap?: number }) {
  if (!prize) return null;
  const sum = `${prize.about ? '≈' : ''}$${money(prize.cents)}`;
  const cap = dailyCap ? `Daily cases ${dailyCap}/${dailyCap} used${prize.gear ? '; milestone case still available' : ''}` : undefined;
  return <span className="cw-win-prize" data-testid="cw-win-prize" data-about={prize.about || undefined} role="img" aria-label={`For a win: ${sum}${prize.gear ? ' and a case' : ''}${prize.rating ? `, club rating +${prize.rating}` : ''}${cap ? `; ${cap}` : ''}`}>
    <Coins size={14} aria-hidden="true" /><b className="x2-num">{sum}</b>{prize.gear && <Gift size={16} aria-hidden="true" />}
    {prize.rating && <><Trophy size={14} aria-hidden="true" /><b className="x2-num">+{prize.rating}</b></>}
    {dailyCap && <span data-testid="cw-daily-cap">{prize.gear ? `Daily ${dailyCap}/${dailyCap} · milestone` : `Cases ${dailyCap}/${dailyCap}`}</span>}</span>;
}
