import type { CupTitles } from '../careerReputation/model';
import type { RankedCupEvent, RankedCupTier } from '../longTerm/rankedCup';
import { rankedRoster } from '../longTerm/rankedWorld';
import type { Pair } from './lessons';

export type SeasonEventId = 'league' | RankedCupTier;
export const CUP_CHAIN = ['open', 'regional', 'national', 'world'] as const satisfies readonly RankedCupTier[];
type Access = Readonly<{ ready: true; roster: readonly { name: string }[] } | { ready: false; reason: string }>;
/** What the ranked layer already decided. This file only reads it: it never admits, draws or settles an event. */
export type SeasonSources = Readonly<{
  titles: CupTitles; history: readonly RankedCupEvent[]; access: Readonly<Partial<Record<RankedCupTier, Access>>>; can: readonly SeasonEventId[];
  /** The bracket or league that is being played now. */ active?: Readonly<{ id: SeasonEventId; leg: 0 | 1; next: string }>;
}>;
export type SeasonEvent = Readonly<{
  id: SeasonEventId; state: 'playing' | 'open' | 'locked'; titles: number;
  /** The pairs already drawn for the next edition. */ field: readonly string[];
  /** The one thing that opens it. */ need?: Pair; now?: Pair;
  last?: Readonly<{ place: Pair; rival: string; score: string; won: boolean }>;
  /** The last run, set by set. */ run?: readonly Readonly<{ rival: string; score: string; won: boolean }>[];
}>;
const NEED: Readonly<Record<string, Pair>> = {
  'mini-win-required': ['Win a set in the World League', 'Выиграть сет в Мировой лиге'], 'open-champion-required': ['Win the Open Cup', 'Выиграть Открытый кубок'],
  'regional-champion-required': ['Win the Regional Cup', 'Выиграть Региональный кубок'], 'national-champion-required': ['Win the National Cup', 'Выиграть Национальный кубок'],
  'veteran-roster-required': ['Meet three pairs from earlier clubs', 'Встретиться с тремя парами прежних клубов'], 'veteran-unavailable': ['Meet a pair from an earlier club', 'Встретиться с парой прежнего клуба'],
};
const BUSY: Pair = ['Finish the event you are in', 'Доиграть текущий турнир'];

export function seasonEvents(x: SeasonSources): readonly SeasonEvent[] {
  return (['league', ...CUP_CHAIN] as const).map((id): SeasonEvent => {
    const playing = x.active?.id === id ? x.active : undefined, access = id === 'league' ? undefined : x.access[id], open = x.can.includes(id);
    const runs = id === 'league' ? [] : x.history.filter(e => (e.tier ?? 'open') === id), run = runs.at(-1), leg = run?.legs.at(-1);
    const rival = leg && run!.roster.find(p => p.id === leg.rivalId)?.name;
    return { id, state: playing ? 'playing' : open ? 'open' : 'locked', titles: id === 'league' ? 0 : x.titles[id] ?? 0,
      field: playing ? [playing.next] : id === 'league' ? open ? rankedRoster().map(p => p.name) : [] : access?.ready ? access.roster.map(p => p.name) : [],
      ...(playing ? { now: id === 'league' ? [`Match ${playing.leg + 1} of 2`, `Матч ${playing.leg + 1} из 2`] as Pair : (playing.leg ? ['The final', 'Финал'] : ['Semi-final', 'Полуфинал']) as Pair } : {}),
      ...(!playing && !open ? { need: access && !access.ready && NEED[access.reason] || BUSY } : {}),
      ...(leg && rival ? { last: { place: leg.won ? ['Champions', 'Титул'] : run!.legs.length === 2 ? ['Lost the final', 'Поражение в финале'] : ['Out in the semi-final', 'Вылет в полуфинале'], rival, score: `${leg.gamesFor}:${leg.gamesAgainst}`, won: leg.won },
        run: run!.legs.map(x => ({ rival: run!.roster.find(p => p.id === x.rivalId)?.name ?? '', score: `${x.gamesFor}:${x.gamesAgainst}`, won: x.won })) } : {}) };
  });
}
/** The first cup on the way to `target` that is not won yet. Undefined when `target` itself is already won. */
export function cupStep(target: RankedCupTier, titles: CupTitles, open: readonly RankedCupTier[]): RankedCupTier | undefined {
  if (titles[target]) return undefined;
  if (open.includes(target)) return target;
  return CUP_CHAIN.slice(0, CUP_CHAIN.indexOf(target) + 1).find(tier => !titles[tier]);
}
