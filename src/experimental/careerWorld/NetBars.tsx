import type { CSSProperties } from 'react';
import type { NetTime } from './netTime';

type T = (en: string, ru: string) => string;
type Part = readonly [net: number, all: number];
/** Player ticks (two players, 120 a second) after a change before the new share is worth showing: about half a minute of play. */
export const NET_SINCE = 4000;
const percent = ([net, all]: Part) => Math.round(net / all * 100);

/** Break and pause: who holds the net, us or them. After a change of plan the mark on the bar is where game 1 stood. */
export function NetBars({ first, since, t }: { first?: NetTime; since?: NetTime; t: T }) {
  const changed = since && since.ours[1] >= NET_SINCE && since.theirs[1] >= NET_SINCE ? since : undefined, now = changed ?? first;
  if (!now?.ours[1] || !now.theirs[1]) return null;
  const rows = [['near', t('You', 'Вы'), now.ours, first?.ours], ['far', t('They', 'Они'), now.theirs, first?.theirs]] as const;
  return <figure className="cw-net-bars" data-testid="cw-net-bars" data-since={changed ? '' : undefined}>
    <figcaption>{changed ? t('Time at the net since the change', 'Время у сетки после смены') : t('Time at the net, game 1', 'Время у сетки, 1-й гейм')}</figcaption>
    {rows.map(([side, who, part, before]) => { const was = changed && before?.[1] ? percent(before) : undefined;
      return <div key={side} data-side={side}><b>{who}</b><i aria-hidden="true" style={{ '--part': `${percent(part)}%`, '--was': `${was ?? 0}%` } as CSSProperties} data-was={was === undefined ? undefined : ''} />
        <em>{percent(part)}%{was !== undefined && <small> {t(`was ${was}%`, `было ${was}%`)}</small>}</em></div>; })}
  </figure>;
}
/** One short line beside the plan during play, once there is something to compare. */
export function netShift(first: NetTime | undefined, since: NetTime | undefined, t: T): string | undefined {
  if (!first?.ours[1] || !since || since.ours[1] < NET_SINCE) return undefined;
  return t(`You at the net ${percent(since.ours)}%, was ${percent(first.ours)}%`, `Вы у сетки ${percent(since.ours)}%, было ${percent(first.ours)}%`);
}
