import { useRating } from './ratingView';
import './clubRoad.css';
import type { ReactNode } from 'react';
import { ArrowRight, Check, ChevronsUp, Coins, Equal, Lock, Shield, TrendingUp, Trophy } from 'lucide-react';
import { DUET_CLUB_EMBLEMS } from '../duetVisualExcellence/careerArt';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { winsToGo } from './arenaStep';
import type { ClubRating } from '../waveX2/waveX2Model';
import type { winPrize } from '../w19/deltaEngine';
import { WinPrize } from './WinPrize';
import type { ClubRoad, NextClub } from './roadToTitle';
import { rivalTendency } from './matchupScout';
import { pairFace } from './pairFace';
import { titleArt } from './titleStake';

const Faces = ({ pair }: { pair: string }) => <span className="cr-faces" aria-hidden="true">{[false, true].map(b => { const src = pairFace(pair, b); return src ? <img key={String(b)} src={src} alt="" width={30} height={30} decoding="async" /> : null; })}</span>;
/** The trophy of a club, or its plain sign where the picture is absent. */
const Cup = ({ club, size = 44 }: { club: number; size?: number }) => { const src = titleArt(`club-${club}`); return src ? <img src={src} alt="" width={size} height={size} decoding="async" /> : <Trophy size={size * .7} aria-hidden="true" />; };

/** How a pair plays, in one sign and two words, as Match already says it. English only, like the rest of the scouting. */
export function PairStyle({ pair, note }: { pair: string; note?: string }) {
  const read = rivalTendency(pair);
  if (!read) return null;
  const Icon = read.style === 'attacking' ? ChevronsUp : read.style === 'defensive' ? Shield : Equal;
  return <span className="cr-style" data-testid="cr-pair-style" data-style={read.style}>{note && <small>{note}</small>}<span><Icon size={14} strokeWidth={3} aria-hidden="true" />{read.label}</span></span>;
}
/** The two wins and the trophy behind them, small enough for one line of Home. */
export function RoadPips({ club, wins, needed, fresh = false, rating, plain = false, ready }: { club: number; wins: number; needed: number; fresh?: boolean; rating?: ClubRating; plain?: boolean; /** Actual title entry, separate from filled rating/wins. */ ready?: boolean }) {
  // Where a career has an earned rating, the title meter must not be called a rating too.
  const meter = useRating() ? 'Title progress' : 'Club rating';
  const earned = rating ? rating.open : wins >= needed;
  const open = earned && ready !== false, gated = earned && !open;
  if (plain) {
    if (rating) return <span className="cr-pips cr-rating cr-plain" data-testid="cr-rating" data-open={open || undefined} data-rating-label={meter === 'Club rating' && !open && !gated || undefined} role="img" aria-label={open ? `${meter}: title set open` : `${meter}: ${rating.points} of ${rating.of}${gated ? '; title entry locked' : ''}`}>
      <span className="x2-num">{open ? 'Title open' : gated ? 'Title locked' : `${meter === 'Club rating' ? meter + ' ' : ''}${rating.points}/${rating.of}${meter === 'Club rating' ? '' : ' pts'}`}</span></span>;
    return <span className="cr-pips cr-plain" data-testid="cr-pips" data-open={open || undefined} role="img" aria-label={`Wins to the title set: ${Math.min(wins, needed)} of ${needed}${gated ? '; title entry locked' : ''}`}>
      <span className="x2-num">{open ? 'Title open' : gated ? 'Title locked' : `${Math.min(wins, needed)}/${needed} wins`}</span></span>;
  }
  if (rating) return <span className="cr-pips cr-rating" data-testid="cr-rating" role="img" aria-label={open ? `${meter}: title set open` : `${meter}: ${rating.points} of ${rating.of}${gated ? '; title entry locked' : ''}`}>
    <span data-fresh={fresh || undefined}><i style={{ width: `${rating.open ? 100 : rating.points / rating.of * 100}%` }} /></span><b data-open={open || undefined}><Cup club={club} /></b></span>;
  return <span className="cr-pips" data-testid="cr-pips" role="img" aria-label={`Wins to the title set: ${Math.min(wins, needed)} of ${needed}${gated ? "; title entry locked" : ""}`}>
    {Array.from({ length: needed }, (_, i) => <i key={i} data-on={i < wins || undefined} data-fresh={fresh && i === wins - 1 || undefined}>{i < wins && <Check size={11} strokeWidth={4} aria-hidden="true" />}</i>)}
    <b data-open={open || undefined}><Cup club={club} /></b></span>;
}
/** Result: where the career stands on the way to the club title after this set, won or lost. */
export function ResultRoad({ road, back }: { road: ClubRoad; /** What a win in the rematch pays: the reason to go again. */ back?: ReturnType<typeof winPrize> }) {
  const meter = useRating() ? 'Title progress' : 'Club rating';
  const { tries, rating } = road, gated = !road.open && (rating ? rating.open : road.wins >= road.needed), say = gated ? "Title locked" : rating && !road.open ? <>{meter} {rating.points}<small> / {rating.of}</small></> : road.open ? road.title ? 'The title set stays open' : 'Title set is open' : `${winsToGo(Math.max(1, road.needed - road.wins))} to the title set`;
  return <section className="cr-road" data-testid="cr-road" data-open={road.open || undefined} data-lost={road.lost || undefined}>
    <RoadPips club={road.club} wins={road.wins} needed={road.needed} fresh={road.fresh} rating={rating} ready={road.open} />
    <span className="cr-say"><strong>{say}{road.moved && <em data-down={road.lost || undefined}>{road.moved}</em>}</strong>
      {tries ? <small className="cr-tries" data-testid="cr-tries" data-closer={tries.closer || undefined}>{tries.closer ? <><TrendingUp size={14} aria-hidden="true" />Closer: <b>{tries.from.join(':')}</b><ArrowRight size={12} aria-label="then" /><b>{tries.to.join(':')}</b></> : <>Your closest: <b>{tries.to.join(':')}</b></>}</small>
        : gated && !(road.lost && back) ? <small>{rating ? `${meter} ${rating.points}/${rating.of}` : "Wins complete · entry requirements"}</small>
        : rating && !road.open && !(road.lost && back) ? <small>{meter === 'Club rating' ? 'Meet the title entry requirements' : road.needed - road.wins === 1 ? 'A win opens the title set' : `${winsToGo(road.needed - road.wins)} to the title set`}</small>
        : road.lost && back ? <small className="cr-back" data-testid="cr-back"><span>A win pays</span><WinPrize prize={back} /></small>
        : road.lost ? <small>{road.wins ? 'Title progress kept' : 'Every win here counts'}</small> : <small>{road.champion} hold the title</small>}</span>
    {!road.lost && <Faces pair={road.champion} />}
  </section>;
}
/** Result of a club title: the club that is open now, the two pairs that wait there and how each plays. */
export function NextClubCard({ next, children }: { next: NextClub; children?: ReactNode }) {
  return <section className="cr-next" data-testid="cr-next-club">
    <ol className="cr-clubs" aria-label={`Club titles: ${next.club} of ${FRONTIERS.length}`}>{FRONTIERS.map((f, i) => <li key={f.id} data-state={i < next.club ? 'won' : i === next.club ? 'now' : undefined}>
      {i > next.club ? <Lock size={15} aria-hidden="true" /> : <img src={DUET_CLUB_EMBLEMS[i]} alt="" width={34} height={34} decoding="async" />}{i < next.club && <Check size={11} strokeWidth={4} aria-hidden="true" />}</li>)}</ol>
    <h3><small>New club</small>{next.name}</h3>
    {(children || next.sponsor) && <div className="cr-brought">{next.sponsor && <span className="cr-sponsor" data-testid="cr-sponsor" role="img" aria-label={`Your sponsor pays more: $${next.sponsor[0] / 100} to $${next.sponsor[1] / 100} an hour`}><Coins size={16} aria-hidden="true" /><b>${next.sponsor[0] / 100}</b><ArrowRight size={12} aria-hidden="true" /><b>${next.sponsor[1] / 100}/h</b></span>}{children}</div>}
    <details className="cr-club-preview" data-testid="cr-club-preview">
      <summary>Meet the new rivals</summary>
      <ul className="cr-pairs">{next.pairs.map(pair=><li key={pair}><Faces pair={pair} /><strong>{pair}</strong><PairStyle pair={pair} /></li>)}</ul>
    </details>
  </section>;
}
