import { arenaCopy } from './alphaArenaLabels';
import type { RankedCupEvent, RankedCupTier } from '../longTerm/rankedCup';
import type { CupProgress, CupTitles } from '../careerReputation/model';
import { DIVISION_ROMAN } from './view';
import type { Pair } from './lessons';

export type SeasonEventId = 'league' | RankedCupTier;
export const CUP_CHAIN = ['open', 'regional', 'national', 'world'] as const satisfies readonly RankedCupTier[];
type Access = Readonly<{ ready: true; roster: readonly { name: string }[] } | { ready: false; reason: string }>;
/** What the ranked layer already decided. This file only reads it: it never admits, draws or settles an event. */
export type SeasonSources = Readonly<{
  titles: CupTitles; history: readonly RankedCupEvent[]; access: Readonly<Partial<Record<RankedCupTier, Access>>>; can: readonly SeasonEventId[];
  /** The bracket or league that is being played now. */ active?: Readonly<{ id: SeasonEventId; leg: 0 | 1; next: string; division?:1|2|3 }>;
  /** Sets won for the Crown and the stage of the World League. */ road?: Pick<CupProgress, 'defended' | 'gate' | 'division' | 'ratingJourney' | 'ratingGate'>;
  /** Living Home TEST: what an event still asks of the athlete, in one line. */ asks?: Readonly<Partial<Record<SeasonEventId, string>>>;
  /** The two pairs of the next League event. */ league?: readonly string[];
  /** An open Arena tour keeps every event closed until it is finished or left. */ tour?: Readonly<{ name: string; won: number; of: number }>;
  /** Existing non-event gate blocking entry while otherwise qualified (running training, trial partner, or paused set). */
  blocker?: 'drill' | 'trial' | 'draft';
}>;
export type SeasonEvent = Readonly<{
  id: SeasonEventId; state: 'playing' | 'open' | 'locked'; titles: number;
  /** The pairs already drawn for the next edition. */ field: readonly string[];
  /** The one thing that opens it. */ need?: Pair; /** The open tour is that thing, and leaving it opens the event. */ tour?: true;
  /** Non-event blocker currently holding entry so the card can offer the real next step. */ blocker?: 'drill' | 'trial' | 'draft';
  now?: Pair;
  /** Sets won on the way: for the Crown before a cup, in the division for the League. */ way?: Readonly<{ have: number; need: number; kind?: 'rating' }>; /** The division that is played now. */ division?: string;
  last?: Readonly<{ place: Pair; rival: string; score: string; won: boolean }>;
  /** The last run, set by set. */ run?: readonly Readonly<{ rival: string; score: string; won: boolean }>[];
}>;
const NEED: Readonly<Record<string, Pair>> = {
  'rating-required': ['Reach the required rating', 'Reach the required rating'],
  'mini-win-required': ['Win a set in the World League', 'Выиграть сет в Мировой лиге'], 'open-champion-required': ['Win the Open Cup', 'Выиграть Открытый кубок'],
  'regional-champion-required': ['Win the Regional Cup', 'Выиграть Региональный кубок'], 'national-champion-required': ['Win the National Cup', 'Выиграть Национальный кубок'],
  'veteran-roster-required': ['Three previously-met earlier-club pairs required', 'Встретиться с тремя парами прежних клубов'], 'veteran-unavailable': ['A previously-met earlier-club pair required', 'Встретиться с парой прежнего клуба'],
};
const crownNeed = (left: number): Pair => { const text = `Win ${left} more set${left === 1 ? '' : 's'} for your Crown`; return [arenaCopy(text), text]; };
const tourNeed = (tour: NonNullable<SeasonSources['tour']>): Pair => { const text = `Finish the ${tour.name} (${tour.won}/${tour.of}) or leave it`; return [text, text]; };
const BLOCKER: Readonly<Record<NonNullable<SeasonSources['blocker']>, Pair>> = {
  drill: ['Finish or stop your running training', 'Finish or stop your running training'],
  trial: ['Finish your trial partner set first', 'Finish your trial partner set first'],
  draft: ['Finish your paused set first', 'Finish your paused set first'],
};
const BUSY: Pair = ['Finish your current event', 'Доиграть текущий турнир'];

export function seasonEvents(x: SeasonSources): readonly SeasonEvent[] {
  const at = x.road?.division, gate = x.road?.gate, ratingGate = x.road?.ratingGate, div = x.active?.id==='league'&&x.active.division ? x.active.division : at?.div, division = div ? `Division ${DIVISION_ROMAN[div]}` : undefined;
  return ([...CUP_CHAIN, 'league'] as const).map((id): SeasonEvent => {
    const playing = x.active?.id === id ? x.active : undefined, access = id === 'league' ? undefined : x.access[id], open = x.can.includes(id);
    const runs = id === 'league' ? [] : x.history.filter(e => (e.tier ?? 'open') === id), run = runs.at(-1), leg = run?.legs.at(-1);
    const rival = leg && run!.roster.find(p => p.id === leg.rivalId)?.name;
    const reason = id === 'league' ? at && !at.open ? ['Win the World Cup', 'Win the World Cup'] as Pair : undefined : access && !access.ready ? ratingGate?.tier===id&&access.reason==='rating-required' ? [`Reach rating ${ratingGate.need}`,`Reach rating ${ratingGate.need}`] as Pair : gate && access.reason === 'defences-required' ? crownNeed(gate.need - (x.road?.defended ?? 0)) : NEED[access.reason] : undefined, asks = !reason && !playing && !open && x.asks?.[id];
    const tour = !reason && !asks && !playing && !open && x.tour, blocker = !reason && !asks && !playing && !open && !tour && !x.active ? x.blocker : undefined, way = id === 'league' ? at?.open && at.div && (!playing?.division||playing.division===at.div) ? { have: at.have, need: at.need } : undefined : ratingGate?.tier===id&&access?.ready===false&&access.reason==='rating-required' ? {have:Math.min(ratingGate.have,ratingGate.need),need:ratingGate.need,kind:'rating' as const}:gate?.tier === id ? { have: x.road?.defended ?? 0, need: gate.need } : undefined;
    return { id, state: playing ? 'playing' : open ? 'open' : 'locked', titles: id === 'league' ? 0 : x.titles[id] ?? 0,
      field: playing ? [playing.next] : id === 'league' ? open ? x.league ?? [] : [] : access?.ready ? access.roster.map(p => p.name) : [],
      ...(playing ? { now: id === 'league' ? [`${division ? `${division} · match` : 'Match'} ${playing.leg + 1} of 2`, `Матч ${playing.leg + 1} из 2`] as Pair : (playing.leg ? ['The final', 'Финал'] : ['Semi-final', 'Полуфинал']) as Pair } : {}),
      ...(!playing && !open ? { need: reason ?? (asks ? [asks, asks] as Pair : tour ? tourNeed(tour) : blocker ? BLOCKER[blocker] : BUSY), ...(tour ? { tour: true as const } : {}), ...(blocker ? { blocker } : {}) } : {}),
      ...(way ? { way } : {}), ...(id === 'league' && division && at?.open ? { division } : {}),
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
