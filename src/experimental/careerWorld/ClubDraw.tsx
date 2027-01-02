import './clubRoad.css';
import './clubDraw.css';
import { ArrowRight, Check, ChevronRight, Coins, Lock, Play, Shirt, Users } from 'lucide-react';
import { DUET_CLUB_EMBLEMS } from '../duetVisualExcellence/careerArt';
import type { MatchChoice } from '../waveX2/waveX2Model';
import { PairStyle } from './ClubRoad';
import { titleArt } from './titleStake';
import type { ClubDraw as Draw, DrawPair, SinceTry } from './clubPairs';
import { pairFace } from './pairFace';
import { rivalAccent } from './RivalVoice';
import { RivalStars } from './RivalBook';
import { AXIS_NAME } from './view';
import { useRating } from './ratingView';
import { onRoad, useRoad } from './roadView';
import { titleGates } from '../liveSettlement/ratingLaws';
import { mult } from '../incrementalV02/IncHomePanel';

const signed = (n: number) => `${n > 0 ? '+' : '−'}${Math.abs(n)}`;
/** Sets with this pair in one number, and under it the closest lost set or the plans they were beaten with. */
export function PairRecord({ pair }: { pair: Pick<DrawPair, 'met' | 'won' | 'lost' | 'closest' | 'stars' | 'holder' | 'waited'> }) {
  if (!pair.met) return <span className="cd-record" data-testid="cd-record" data-tone="first"><b>New</b></span>;
  return <span className="cd-record" data-testid="cd-record" data-tone={pair.won > pair.lost ? 'lead' : pair.won < pair.lost ? 'trail' : 'level'}>
    <b aria-label={`Sets with them: ${pair.won} won, ${pair.lost} lost`}>{pair.won}–{pair.lost}</b>
    {pair.closest ? <small>Closest {pair.closest.join(':')}</small> : pair.waited ? <small data-testid="cd-waited">{pair.waited} sets ago</small> : pair.stars.length > 0 && !pair.holder ? <RivalStars stars={pair.stars} /> : null}</span>;
}
/** The athlete of today beside the one who lost the last title set. A fact, not a promise and not a condition. */
export function SinceLine({ since }: { since: SinceTry }) {
  return <small className="cd-since" data-testid="cd-since"><span>Since last try</span>
    {since.axes.map(([axis, by]) => <b key={axis} data-down={by < 0 || undefined}>{AXIS_NAME[axis][0]} {signed(by)}</b>)}
    {since.gear !== 0 && <b data-down={since.gear < 0 || undefined}><Shirt size={12} aria-hidden="true" />Gear {signed(since.gear)}</b>}</small>;
}
/** Career, before the Crown: the club as a small tournament. The gold row is the set Match opens, any other open row can be taken instead. */
export function ClubDraw({ draw, up, since, onPick, onClub, school }: { draw: Draw; school?: string; /** The pair Match would open now. */ up?: string; since?: SinceTry; onPick?: (choice: MatchChoice, keyboard: boolean) => void; onClub?: (club: number, keyboard: boolean) => void }) {
  const lead=draw.pairs.find(p=>p.name===up);
  // On the road to the Crown the title is a Championship that the player's rating opens, not the club's own title set.
  const ratingView=useRating(), road=useRoad(), need=onRoad(road)?titleGates(road.law)[road.career.cleared]!:undefined;
  return <div className="cd-draw" data-testid="cw-club-draw">
    <ol className="cd-clubs" aria-label={`Club titles: ${draw.club} of ${draw.clubs.length}`}>{draw.clubs.map(c => <li key={c.club} data-state={c.state}>
      <button type="button" disabled={c.state === 'ahead' || !onClub} aria-label={`${c.name}${c.state === 'won' ? `, title won${c.score ? ` ${c.score.join(':')}` : ''}` : c.state === 'ahead' ? ', ahead' : ''}`} onClick={e => onClub?.(c.club, e.detail === 0)}>
        <img src={DUET_CLUB_EMBLEMS[c.club]} alt="" width={34} height={34} decoding="async" />
        {c.state === 'won' ? <i><Check size={10} strokeWidth={4} aria-hidden="true" /></i> : c.state === 'ahead' ? <i><Lock size={10} strokeWidth={3} aria-hidden="true" /></i> : null}</button></li>)}</ol>
    <header><h3>{draw.name}{school&&<small className="cd-school" data-testid="cd-school">{school}</small>}</h3><span className="cd-admission" data-testid="cd-title-gate" data-open={draw.open || undefined}>
      <img src={titleArt(`club-${draw.club}`)} alt="" width={28} height={28} decoding="async" />
      <span>{need!==undefined&&!draw.open ? <><small>Championship</small><b>{(road!.qualificationRating??road!.rating)>=need?'Open':`Rating ${road!.qualificationRating??road!.rating}/${need}`}</b></> : draw.open ? 'Title set open' : <><small>{draw.rating && !ratingView ? 'Club rating' : 'Title set'}</small><b>{draw.rating ? `${draw.rating.points}/${draw.rating.of}${ratingView ? ' pts' : ''}` : `${Math.min(draw.wins, draw.needed)}/${draw.needed} wins`}</b></>}</span></span></header>
    <ul className="cd-pairs">{draw.pairs.map(p => {
      const accent = rivalAccent(p.name);
      const first = p.name === up && Boolean(p.choice && onPick);
      const fresh = !first && !p.holder && !p.met && lead?.met && Boolean(p.choice && onPick);
      const face = <><span className="cr-faces" aria-hidden="true">{[false, true].map(b => { const src = pairFace(p.name, b); return src ? <img key={String(b)} src={src} alt="" width={36} height={36} decoding="async" /> : null; })}</span>
        <span className="cd-who"><strong>{p.name}</strong>{p.holder && since && p.choice ? <SinceLine since={since} /> : p.holder && !p.choice ? <small className="cd-hold">Title holders</small> : <PairStyle pair={p.name} />}</span>
        {fresh?<span className="cd-record cd-fresh" data-testid="cd-fresh-option"><b>New rival</b></span>:<PairRecord pair={p} />}
        <span className="cd-end" aria-hidden="true">{p.choice ? first ? <><Play size={17} /><small>Play</small></> : <ChevronRight size={18} /> : <Lock size={15} />}</span></>;
      return <li key={p.name} data-rival-identity={accent ? p.name : undefined} style={accent} data-holder={p.holder || undefined} data-up={first || undefined} data-locked={!p.choice || undefined}>{p.choice && onPick
        ? <button type="button" data-testid={first ? 'cw-draw-go' : `cd-pick-${p.holder ? 'title' : 'pair'}`} onClick={e => onPick(p.choice!, e.detail === 0)}>{face}<span className="cw-sr">{first ? 'Next set' : p.holder ? 'Title set' : 'Choose this pair'}</span></button>
        : <div>{face}</div>}</li>;
    })}</ul>
    {draw.next && <div className="cd-next" data-testid="cd-next"><p><span>Title opens</span><ArrowRight size={13} aria-hidden="true" /><strong>{draw.next}</strong></p>
      {(draw.sponsor || draw.fame) && <p className="cd-benefits" data-testid="cd-title-benefits">
        {draw.sponsor && <em role="img" aria-label={`Sponsor income: $${draw.sponsor[0] / 100} to $${draw.sponsor[1] / 100} an hour`}><Coins size={14} aria-hidden="true" />{`$${draw.sponsor[0] / 100} → $${draw.sponsor[1] / 100}/h`}</em>}
        {draw.fame && <em role="img" aria-label={`Clip reach: ${mult(draw.fame[0])} to ${mult(draw.fame[1])}`}><Users size={14} aria-hidden="true" />{mult(draw.fame[0])} → {mult(draw.fame[1])}</em>}
      </p>}</div>}
  </div>;
}
