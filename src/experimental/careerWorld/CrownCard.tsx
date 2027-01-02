import { arenaCopy } from './alphaArenaLabels';
import './crown.css';
import { Crown as CrownIcon, Trophy } from 'lucide-react';
import { alphaTest } from './alphaTest';
import { useRating } from './ratingView';
import { worldRatingGate } from '../liveSettlement/ratingLedger';
import type { CupProgress } from '../careerReputation/model';
import { duetMatchdayBackdrop } from '../duetVisualExcellence/matchdayArt';
import { CUP_GATE } from '../longTerm/rankedCup';
import { crownCall, defended, wasCall, type CrownCall } from './crown';
import { CUP_TITLE } from './worldPlace';
import { titleArt } from './titleStake';
import { pairFace } from './pairFace';
import { BounceMark, GROUND_NAME, GROUND_PLAY } from './GroundStrip';
import { groundOf, groundOfDraft } from './grounds';
import { ARENA_NAMES, type NextMatch } from '../waveX2/waveX2Model';
import { worldMeeting, worldOrigin, type ListPlanReadout } from './worldRivalReadout';
import type { ReactNode } from 'react';
import type { Ground } from '../livePractice/ground';
import { GUESTS, worldPairs } from '../longTerm/callPair';
import { guestWords } from './guests';
import { EVENINGS } from './guestStories';
import type { DeltaState } from '../w19/deltaEngine';
import { LIST_MARK, LIST_ROUNDS, pairList, PAIR_GAMES, type ListRow } from './ladder';
import { WORLD_PLAN } from './planNames';
import type { SetFact, WorldBlock } from './model';

/** Two round faces of one pair, as in the rivals' book. */
function PairFaces({ name }: { name: string }) {
  const a = pairFace(name, false), b = pairFace(name, true);
  return <span className="cw-crown-faces" aria-hidden="true">{a && <img src={a} alt="" decoding="async" />}{b && <img src={b} alt="" decoding="async" />}</span>;
}
const times = (n: number) => n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`;
/** Why this pair is here, in one line, and what they remember. Every word is read from the saved calls. */
export function crownWords(call: CrownCall): readonly [title: string, note: string] {
  const met = Object.hasOwn(call.crown.met, call.pair.id) ? call.crown.met[call.pair.id] : undefined;
  if (call.taken) return [arenaCopy('They hold your Crown'), call.crown.past && call.crown.lost === 0 ? `Taken from ${call.crown.past}` : 'Win to take it back'];
  if (call.back) return ['They want a rematch', call.changed ? 'Back with a new game' : `You beat them ${times(met?.[0] ?? 1)}`];
  return [arenaCopy('They came for your Crown'), `From ${call.home}`];
}
/** Match: an old friend, which evening of their story this is and what they come with. */
function GuestBand({ guest }: { guest: NonNullable<CrownCall['guest']> }) {
  return <section className="cw-crown cw-guest" data-testid="cw-guest"><img className="cw-crown-emblem" src="/assets/career-art/awards/team.webp" alt="" width={30} height={30} decoding="async" /><span className="cw-crown-text"><strong>Old friends</strong><small>{guest.come}</small></span><Evenings have={guest.evening - 1} /></section>;
}
const Evenings = ({ have }: { have: number }) => <span className="cw-evenings" role="img" aria-label={`${have} of ${EVENINGS} evenings of their story`}>{Array.from({ length: EVENINGS }, (_, i) => <i key={i} data-on={i < have || undefined} />)}</span>;
/** Match: what is at stake in this set. */
export function CrownBand({ call }: { call: CrownCall }) {
  if (call.guest) return <GuestBand guest={call.guest} />;
  const [title, note] = crownWords(call), run = call.crown.run;
  const emblem = call.taken ? '/assets/career-art/awards/defence.webp' : '/assets/career-art/awards/arena.webp';
  return <section className="cw-crown" data-testid="cw-crown" data-taken={call.taken || undefined}>
    <img className="cw-crown-emblem" src={emblem} alt="" width={30} height={30} decoding="async" /><span className="cw-crown-text"><strong>{arenaCopy(title)}</strong><small>{arenaCopy(note)}</small></span>
    {run > 0 && <span className="cw-crown-run" role="img" aria-label={arenaCopy(`Crown defended ${run} in a row`)}><b className="x2-num">{run}</b><small>in a row</small></span>}</section>;
}
const listTitle = (row: ListRow) => row.round > 1 ? `Round ${row.round} · pair ${row.no} of ${row.of}` : `Pair ${row.no} of ${row.of} on your list`;
/** Match: the next pair of the list, who they are and how far the list has come. */
function ListPlanCue({readout}:{readout:ListPlanReadout}) {
  return <small className="cw-list-plan-cue" id="cw-list-plan-consequence" data-testid="cw-list-plan-consequence" data-eligible={readout.eligible} aria-live="polite">{readout.text}</small>;
}
export function ListBand({ row, planReadout }: { row: ListRow;planReadout?:ListPlanReadout }) {
  return <section className="cw-crown cw-list-band" data-testid="cw-list-band"><img className="cw-crown-emblem" src="/assets/career-art/awards/match.webp" alt="" width={30} height={30} decoding="async" />
    <span className="cw-crown-text"><strong>{listTitle(row)}</strong>{planReadout?<ListPlanCue readout={planReadout}/>:<small>{listNote(row)}</small>}</span></section>;
}
/** Match after the Crown: why the pair came and how this court plays, one quiet caption under the scene. */
export function MatchStakes({ ground, call, list, planReadout, children }: { ground: Ground; call?: CrownCall; list?: ListRow; planReadout?:ListPlanReadout; children?: ReactNode }) {
  const guest = call?.guest, [title, note] = !call ? list ? [listTitle(list), listNote(list)] : [GROUND_PLAY[ground], undefined] : guest ? ['Old friends', guest.come] : crownWords(call), run = call && !guest ? call.crown.run : 0;
  return <div className="cn-stakes" data-testid="cn-match-stakes" data-taken={call?.taken || undefined}>
    {call ? <img src={`/assets/career-art/awards/${guest ? 'team' : call.taken ? 'defence' : 'arena'}.webp`} alt="" width={34} height={34} decoding="async" /> : <BounceMark ground={ground} />}
    <span><strong>{arenaCopy(title)}</strong>{!call&&list&&planReadout?<ListPlanCue readout={planReadout}/>:note && <small>{note}{run > 0 && ` · ${run} in a row`}</small>}{guest && <Evenings have={guest.evening - 1} />}{(call || list) && <small>{GROUND_PLAY[ground]}</small>}</span>{children}</div>;
}
/** What the wins for the Crown open: how many are left to the next cup, or that it has just opened. */
function roadWords(world: WorldBlock, road: Pick<CupProgress, 'gate' | 'open' | 'ratingJourney' | 'ratingGate'> | undefined): string | undefined {
  if(road?.ratingJourney){
    const gate=road.ratingGate;
    return gate&&!gate.earned?'Best rating '+gate.have+'/'+gate.need+' for '+CUP_TITLE[gate.tier]:undefined;
  }
  const won = defended(world), opened = road?.open.find(tier => CUP_GATE[tier] === won), left = road?.gate && road.gate.need - won;
  return opened ? `The ${CUP_TITLE[opened]} is open` : left && left > 0 ? `${left} more win${left === 1 ? '' : 's'} open${left === 1 ? 's' : ''} the ${CUP_TITLE[road!.gate!.tier]}` : undefined;
}
/** Pairs after the Crown: who stands on the other side of the net, on the court of that set, and how far the next cup is. */
export function CrownLead({ call, world, ground, list, state, actual, children }: { call: CrownCall; world: WorldBlock; ground: Ground | undefined; /** The next pair of the list, while no pair has come. */ list?: ListRow; state?:DeltaState; /** The same actual intent passed to the Career header. */ actual?:NextMatch|null; children?: ReactNode }) {
  const rating=useRating()?.ledger, ratingJourney=worldRatingGate(rating,'open')!==undefined;
  const won = defended(world), next = ratingJourney?undefined: (['open', 'regional', 'national', 'world'] as const).find(tier => CUP_GATE[tier] > won);
  const [title, note] = call.guest ? ['Old friends', call.guest.come] : crownWords(call);
  const picked=state?.draft??actual, pickedCall=state?.draft?.callV1??actual?.call, pickedName=picked?.rivalName;
  // A waiting Crown/list prediction cannot replace the actual chosen or frozen Arena/ordinary encounter.
  const here=call.wait===0 && (!state || pickedCall?.id===call.pair.id);
  const shownList=list && (!state || pickedCall?.id===list.pair.id) ? list:undefined;
  const selectedWorld=here?call.pair:shownList?.pair??pickedCall;
  const name=selectedWorld?.name??pickedName;
  const city=here?call.home:shownList?.home??(state&&selectedWorld?worldPairs(String(state.athlete.createdAtMs)).find(p=>p.id===selectedWorld.id)?.home:undefined);
  const event=picked?.arenaEvent;
  const court=state?(state.draft?groundOfDraft(state,state.draft):selectedWorld?groundOf(state,{call:selectedWorld.id}):event?groundOf(state,{event}):groundOf(state,{rival:pickedName})):ground;
  const venue=court===undefined?undefined:duetMatchdayBackdrop(court,true);
  const faces=name?[pairFace(name,false),pairFace(name,true)]:[];
  const status=here?title:call.taken?'They hold your Crown':'The Crown is yours';
  const headline=here?(state&&!call.guest&&!call.back&&!call.taken?undefined:note):shownList?`Pair ${shownList.no}/${shownList.of} · Crown in ${call.wait} set${call.wait===1?'':'s'}`:event?ARENA_NAMES.en[event]:state?.draft?'Set in progress':pickedName?'Selected pair':`Crown challenger arrives in ${call.wait} set${call.wait===1?'':'s'}`;
  const identity=state&&selectedWorld?.id.startsWith('n')?worldOrigin(city??'',selectedWorld.style):undefined;
  const meeting=state&&selectedWorld?.id.startsWith('n')?worldMeeting(state,world,selectedWorld):undefined;
  return <header className="cn-crown-lead" data-testid="cn-career-circuit-line" data-taken={call.taken || undefined}>
    <div className="cn-crown-scene" data-testid="cn-circuit-crown" data-world-context={state&&name?true:undefined} style={venue ? { backgroundImage: `linear-gradient(0deg,#10201ff5 4%,#10201f99 42%,#10201f22 78%),url("${venue}")` } : undefined}>
      <span className="cn-crown-over">{alphaTest()?<Trophy size={16} aria-hidden="true"/>:<CrownIcon size={16} aria-hidden="true"/>}{arenaCopy(status)}</span>
      {name?<><div className="cn-crown-pair" aria-hidden="true">{faces.map((f,i)=>f&&<img key={i} src={f} alt="" decoding="async"/>)}</div>
      <div className="cn-crown-name" data-testid={here?'cn-circuit-caller':shownList?'cn-circuit-list':'cn-circuit-selected'}><strong>{name}</strong>{headline&&<small>{arenaCopy(headline)}</small>}
      {identity&&<small data-testid="cn-circuit-origin">{identity}</small>}
      {state&&(court!==undefined||meeting)&&<small data-testid="cn-circuit-ground">{[court===undefined?undefined:GROUND_NAME[court],meeting].filter(Boolean).join(' · ')}</small>}</div></>:<div className="cn-crown-name"><strong>{arenaCopy(headline??'')}</strong></div>}
    </div>
    {next && <div className="cn-crown-road" data-testid="cn-crown-road"><img src={titleArt(`cup-${next}`) ?? '/assets/career-art/awards/cups.webp'} alt="" width={34} height={34} decoding="async" />
      <span><small>{CUP_TITLE[next]} opens</small><b className="x2-num" aria-label={arenaCopy(`${won} of ${CUP_GATE[next]} Crown wins`)}>{won}/{CUP_GATE[next]}</b><i aria-hidden="true"><u style={{ width: `${won / CUP_GATE[next] * 100}%` }} /></i></span></div>}
    {children}
  </header>;
}
/** Result: the Crown was kept, lost or taken back, or the next pair has arrived. One line, on the first screen. */
export function CrownResult({ state, world, fact, road }: { state: DeltaState; world: WorldBlock; fact: SetFact | undefined; road?: Pick<CupProgress, 'gate' | 'open' | 'ratingJourney' | 'ratingGate'> }) {
  const crown = world.crown, evening = guestWords(world, fact);
  if (evening) return <p className="cw-crown-line" data-testid="cw-result-guest"><PairFaces name={evening.pair.name} /><span><strong>{evening.pair.name}</strong><small>{evening.text}</small><Evenings have={evening.evening} /></span></p>;
  if (fact?.call && !(crown && wasCall(crown, fact))) return <ListResult state={state} world={world} fact={fact} />;
  if (fact?.call && crown) {
    const back = crown.run === 1 && crown.n > 1, moved = crown.holder && crown.holder.id !== fact.call.id ? crown.holder.name : undefined;
    const [title, note] = !fact.won ? moved ? ['The Crown has moved on', `${moved} took it from them`] : ['They have your Crown', 'Beat them to take it back'] : back ? ['The Crown is yours again', undefined] : ['Crown defended', crown.run > 1 ? `${crown.run} in a row${crown.run === crown.best && crown.n > crown.run ? ', your best' : ''}` : undefined];
    const way = fact.won ? roadWords(world, road) : undefined;
    const emblem = fact.won ? '/assets/career-art/awards/arena.webp' : '/assets/career-art/awards/defence.webp';
    return <p className="cw-crown-line" data-testid="cw-result-crown" data-lost={!fact.won || undefined}><img className="cw-crown-emblem" src={emblem} alt="" width={28} height={28} decoding="async" /><span><strong>{arenaCopy(title)}</strong>{note && <small>{arenaCopy(note)}</small>}{way && <small data-testid="cw-crown-road">{way}</small>}</span></p>;
  }
  const next = crownCall(state, world);
  return next && next.wait === 0 && !next.taken && (next.guest || next.crown.from === state.matchSeq)
    ? <p className="cw-crown-line" data-testid="cw-result-caller"><PairFaces name={next.pair.name} /><span><strong>{next.pair.name}</strong><small>{next.guest ? 'They have come to see you' : crownWords(next)[0]}</small></span></p> : null;
}
/** Under the pair's number: what is asked for now, or what has been taken off them before, or where they are from. */
const listNote = (row: ListRow): string => newWay(row) ?? (row.round === 1 && row.games > 0 && !row.beaten ? `Your best against them: ${row.games} of ${PAIR_GAMES} games` : `From ${row.home}`);
/** What the next set of a later round asks for: a plan that has not beaten them yet. */
const newWay = (row: ListRow): string | undefined => row.round > 1 ? `Win with ${(['balanced', 'net_pressure', 'patient_defense'] as const).filter(p => !row.won.includes(p)).map(p => WORLD_PLAN[p][0]).join(' or ')}` : undefined;
/** Result of a set of the list: how far the round has come and who is next. */
function ListResult({ state, world, fact }: { state: DeltaState; world: WorldBlock; fact: SetFact }) {
  const list = pairList(state, world), row = list?.rows.find(r => r.pair.name === fact.rival);
  if (!list || !row) return null;
  // A win counts when its plan beats them for the first time; a set whose plan changed counts only as the first win over them.
  const counted = fact.won && (fact.plan ? world.rivals[fact.key ?? fact.rival]?.plans[fact.plan]?.[0] === 1 : row.won.length === 0);
  const done = list.rows.filter(r => r.level >= row.level).length, ended = counted && done === list.of, mark = counted && (ended || done % LIST_MARK === 0);
  const call = crownCall(state, world), came = call && call.wait === 0 ? `${call.pair.name} ${call.guest ? 'have come to see you' : 'came for your Crown'}` : undefined;
  // The nearest set against a pair that still stands was this one: its games are now on the list.
  const closer = !fact.won && row.round === 1 && world.rivals[fact.key ?? fact.rival]?.near?.[0] === fact.seq && row.games > 0 ? `${row.games} of ${PAIR_GAMES} games taken off them` : undefined;
  const after = list.next, waits = after?.pair.name === fact.rival;
  const title = !counted ? fact.won ? 'Won, but not a new way' : closer ?? (waits ? `${fact.rival} stay next` : `${fact.rival} will wait`) : ended ? row.level === LIST_ROUNDS ? 'The whole list is beaten' : `Round ${row.level} complete`
    : mark ? `${done} pairs beaten` : `${done} of ${list.of} pairs beaten`;
  const note = came ?? (!counted && fact.won && waits ? newWay(row) : after && !waits ? `Next: ${after.pair.name}` : `${list.beaten} of ${list.of} pairs beaten`);
  return <p className="cw-crown-line" data-testid="cw-result-list" data-mark={mark || undefined} data-lost={!fact.won || undefined}><PairFaces name={counted && after ? after.pair.name : fact.rival} /><span><strong>{arenaCopy(title)}</strong>{note && <small>{arenaCopy(note)}</small>}</span></p>;
}
/** Rivals' book: the Crown and the last pairs that came for it. */
export function CrownShelf({ state, world }: { state: DeltaState; world: WorldBlock }) {
  const call = crownCall(state, world);
  if (!call || !call.crown.n) return null;
  const friends = GUESTS.filter(g => world.guests?.[g.id]).sort((a, b) => world.guests![b.id]![2] - world.guests![a.id]![2]);
  const { met, best, holder } = call.crown, last = Object.entries(met).sort((a, b) => b[1][2] - a[1][2]).slice(0, 4), names = new Map(worldPairs(String(state.athlete.createdAtMs)).map(p => [p.id, p]));
  return <section className="cw-crown-shelf" data-testid="cw-crown-shelf"><p>{alphaTest()?<Trophy size={20} aria-hidden="true"/>:<CrownIcon size={20} aria-hidden="true"/>}<strong>{arenaCopy(holder ? `${holder.name} hold your Crown` : 'The Crown is yours')}</strong>{best > 0 && <small>Best run <b className="x2-num">{best}</b></small>}</p>
    <ul>{last.map(([id, [won, lost, , style]]) => <li key={id}><PairFaces name={names.get(id)?.name ?? ''} /><span className="cw-crown-history-name"><strong>{names.get(id)?.name}</strong>{names.get(id)&&<small>{worldOrigin(names.get(id)!.home,style)}</small>}</span><b className="x2-num" role="img" aria-label={`${won} won, ${lost} lost`}>{won}–{lost}</b></li>)}</ul>
    {friends.length > 0 && <><p><strong>Old friends</strong></p><ul data-testid="cw-guest-shelf">{friends.map(g => <li key={g.id}><PairFaces name={g.name} /><span>{g.name}</span><Evenings have={world.guests![g.id]![0]} /></li>)}</ul></>}</section>;
}
