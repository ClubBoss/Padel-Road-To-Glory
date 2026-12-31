import './crown.css';
import { Check, ChevronRight, History, Play } from 'lucide-react';
import type { DeltaState } from '../w19/deltaEngine';
import { LIST_MARK, LIST_ROUNDS, pairList, PAIR_GAMES, type ListRow } from './ladder';
import type { WorldBlock } from './model';
import { pairFace } from './pairFace';
import { worldMastery, worldOrigin } from './worldRivalReadout';
import { rivalKey } from './rivalIdentity';
import { useRivalPage } from './RivalHistoryPage';
import type { HorizonGoal } from '../waveX2/careerHorizonPlan';
import type { NextMatch } from '../waveX2/waveX2Model';

export type ListOffer = Pick<NextMatch, 'rivalName' | 'list' | 'call'>;

const Faces = ({ name }: { name: string }) => <span className="cw-crown-faces" aria-hidden="true">{[false, true].map(second => { const url = pairFace(name, second); return url ? <img key={String(second)} src={url} alt="" loading="lazy" decoding="async" /> : null; })}</span>;
/** Four small marks: the games taken off a pair that still stands. */
export const Games = ({ have }: { have: number }) => <span className="cw-list-games" role="img" aria-label={`${have} of ${PAIR_GAMES} games taken`}>{Array.from({ length: PAIR_GAMES }, (_, i) => <i key={i} data-on={i < have || undefined} />)}</span>;
const Row = ({ row, next, onHistory, onPrepare }: { row: ListRow; next: boolean; /** Present once a set with them is on record. */ onHistory?: (opener: HTMLButtonElement) => void; onPrepare?: (keyboard: boolean) => void }) => {
  const details = <><strong>{row.pair.name}</strong><small>{onPrepare ? worldOrigin(row.home,row.pair.style) : next ? `Next on list · ${worldOrigin(row.home,row.pair.style)}` : worldOrigin(row.home,row.pair.style)}{row.round === 1 && !row.beaten && row.games > 0 && <Games have={row.games} />}</small>{next&&worldMastery(row)&&<small className="cw-list-target" data-testid="cw-list-target">{worldMastery(row)}</small>}</>;
  return <li data-beaten={row.beaten || undefined} data-next={next || undefined} data-history={onHistory ? true : undefined}>
    <b className="x2-num">{row.no}</b><Faces name={row.pair.name} /><span>{onPrepare ? <button type="button" className="cw-list-prepare" data-testid="cw-list-prepare" aria-label={`Prepare set against ${row.pair.name}`} onClick={e=>onPrepare(e.detail===0)}>{details}<small className="cw-list-prepare-label"><Play size={12} aria-hidden="true"/> Prepare set <ChevronRight size={14} aria-hidden="true"/></small></button> : details}</span>
    {onHistory ? <button type="button" className="cw-list-history" aria-haspopup="dialog" aria-label={`Your history with ${row.pair.name}${row.beaten ? ', beaten' : ''}`} onClick={e => onHistory(e.currentTarget)}>{row.beaten ? <Check size={18} strokeWidth={3} role="img" aria-label="Beaten" /> : <History size={18} aria-hidden="true" />}</button>
      : row.beaten ? <Check size={18} strokeWidth={3} role="img" aria-label="Beaten" /> : <span />}</li>;
};

/** Rivals' book: the whole list of pairs of this world, how far it has come and who is next. */
export function ListShelf({ state, world, onGo, listOffer }: { state: DeltaState; world: WorldBlock; listOffer?: ListOffer; /** Follows the rematch a history page offers. */ onGo?: (goal: HorizonGoal, keyboard: boolean) => void }) {
  const history = useRivalPage(state, world, onGo), list = pairList(state, world);
  if (!list) return null;
  const opens = (row: ListRow) => { const key = rivalKey(state, row.pair.name, row.pair.id); return Object.hasOwn(world.rivals, key) ? (opener: HTMLButtonElement) => history.open(key, opener) : undefined; };
  // How far across the map the list has reached: the home towns of the pairs already beaten this round.
  const towns = new Set(list.rows.map(r => r.home)), reached = new Set(list.rows.filter(r => r.beaten).map(r => r.home));
  const { rows, round, beaten, of, next, open: ahead, games, total } = list, mark = Math.min(of, (Math.floor(beaten / LIST_MARK) + 1) * LIST_MARK);
  // Only the signed career's actual Matchday intent can offer a direct route; the book cannot schedule a pair.
  const offer = state.archive?.rarityPoolV1===7 && !state.draft && onGo && next && listOffer?.list===next.no
    && listOffer.rivalName===next.pair.name && listOffer.call?.id===next.pair.id ? next : undefined;
  const prepare = offer && onGo ? (keyboard:boolean) => onGo({id:'world-rivals-next',term:'season',title:[offer.pair.name,offer.pair.name],have:beaten,need:of,route:'match',choice:{kind:'call'},pair:offer.pair.name},keyboard) : undefined;
  // Ten pairs to a fold: eighty rows at once would be a wall on a phone.
  const tens = Array.from({ length: Math.ceil(of / LIST_MARK) }, (_, i) => rows.slice(i * LIST_MARK, (i + 1) * LIST_MARK));
  return <section className="cw-list" data-testid="cw-list">
    <header className="cw-list-head"><img src="/assets/career-art/awards/rivals.webp" alt="" width={34} height={34} decoding="async" /><span><strong>World rivals</strong><small>{`Round ${round} of ${LIST_ROUNDS}`}</small></span>
      <span className="cw-list-total"><b className="x2-num">{`${beaten}/${of}`}</b><small>pairs beaten</small></span></header>
    {round > 1 && <small className="cw-list-mark">They are back with a new game. A win counts with a plan that has not beaten them yet.</small>}
    <div className="cw-list-rounds" data-testid="cw-list-rounds" aria-label="Progress through all three rounds">
      {Array.from({ length: LIST_ROUNDS }, (_, i) => { const n=i+1, done=rows.filter(r=>r.level>=n).length;
        return <span key={n} data-current={n===round||undefined} data-finished={done===of||undefined} role="img" aria-label={`Round ${n}: ${done} of ${of} pairs beaten`}>
          <small>Round {n}{done===of&&<Check size={12} strokeWidth={3} aria-hidden="true" />}</small>
          <span className="cw-list-bar"><i style={{ width: `${done / of * 100}%` }} /></span>
        </span>;
      })}
    </div>
    <small className="cw-list-mark cw-list-total-mastery"><b className="x2-num">{total}/{of * LIST_ROUNDS}</b> challenges complete</small>
    {next && <div className="cw-list-milestone" data-testid="cw-list-milestone"><img src="/assets/career-art/awards/arena.webp" alt="" width={24} height={24} decoding="async" /><span>{`Next milestone: ${mark === of ? 'finish round' : `${mark} pairs`}`}</span><b>{`${mark - beaten} left`}</b></div>}
    {reached.size > 0 && <small className="cw-list-mark" data-testid="cw-list-towns">Pairs beaten from <b className="x2-num">{reached.size}</b> of {towns.size} towns this round.</small>}
    {next ? <><ul data-testid="cw-list-ahead">{ahead.map(r => <Row key={r.pair.id} row={r} next={r.pair.id === next.pair.id} onHistory={opens(r)} onPrepare={r.pair.id===offer?.pair.id?prepare:undefined} />)}</ul>
      <small className="cw-list-mark">{state.archive?.rarityPoolV1===7 ? ahead.length>1 ? "Another open pair can rotate in." : "One pair left in this round." : "Not beaten? Another pair rotates in."}</small>
</> : <small className="cw-list-mark">Every pair is beaten</small>}
    <details data-testid="cw-list-whole"><summary>Whole list <ChevronRight size={18} aria-hidden="true" /></summary>
      {round === 1 && <small className="cw-list-mark cw-list-detail" data-testid="cw-list-taken"><b className="x2-num">{games}</b> of {of * PAIR_GAMES} games taken off them. A lost set counts too.</small>}
      {tens.map((group, i) => <details key={i}><summary><Faces name={group[0]!.pair.name} /><span>{`Pairs ${group[0]!.no}–${group.at(-1)!.no}`}</span><b className="x2-num">{group.filter(r => r.beaten).length}/{group.length}</b><ChevronRight size={16} aria-hidden="true" /></summary>
      <ul>{group.map(r => <Row key={r.pair.id} row={r} next={r.pair.id === next?.pair.id} onHistory={opens(r)} />)}</ul></details>)}</details>
    {history.page}
  </section>;
}
