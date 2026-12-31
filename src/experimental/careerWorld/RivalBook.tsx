import './rivalBook.css';
import './careerNotebook.css';
import { recordedSets } from '../livingWorld7/worldModel';
import { useState } from 'react';
import { ChevronRight, ChevronsUp, Equal, History, Lock, Shield, Sparkles, Trophy, type LucideIcon } from 'lucide-react';
import type { DeltaState } from '../w19/deltaEngine';
import type { HorizonGoal } from '../waveX2/careerHorizonPlan';
import { CrownShelf } from './CrownCard';
import { ListShelf, type ListOffer } from './ListShelf';
import { pairFace } from './pairFace';
import { RivalVoice, rivalAccent } from './RivalVoice';
import { rivalEncounter, rivalIdentity } from './rivalPresentation';
import { DUET_CLUB_EMBLEMS } from '../duetVisualExcellence/careerArt';
import { clubChapter, pairClub } from './rivalHistory';
import { useRivalPage } from './RivalHistoryPage';
import { WORLD_PLAN } from './planNames';
import { rivalBook, STARS, starsOf, type StarId, type BookPair } from './rivalStars';
import { rivalRecordSummary, rivalTendency } from './matchupScout';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { rivalShown } from './rivalIdentity';
import { venueName } from '../waveX2/waveX2Model';
import { titleArt } from './titleStake';
import { AlbumPage } from './Album';
import { titlePage } from './albumPage';
import type { RivalMemory, WorldBlock } from './model';

const MARK: Readonly<Record<StarId, readonly [LucideIcon, string]>> = { balanced: [Equal, WORLD_PLAN.balanced[0]], net_pressure: [ChevronsUp, WORLD_PLAN.net_pressure[0]], patient_defense: [Shield, WORLD_PLAN.patient_defense[0]], clean: [Sparkles, '4:0'] };
/** The four stars of one pair. What is won is filled, what this set brought shines. */
export function RivalStars({ memory, stars = starsOf(memory), fresh = [] }: { memory?: RivalMemory; stars?: readonly StarId[]; fresh?: readonly StarId[] }) {
  return <span className="cw-stars" data-testid="cw-stars" role="img" aria-label={stars.length ? `Beaten with: ${stars.map(s => MARK[s][1]).join(', ')}` : 'Not beaten yet'}>{STARS.map(s => { const [Icon] = MARK[s];
    return <i key={s} data-star={s} data-won={stars.includes(s) || undefined} data-fresh={fresh.includes(s) || undefined}><Icon size={13} strokeWidth={3} aria-hidden="true" /></i>; })}</span>;
}

type BookProps = { state: DeltaState; world: WorldBlock; listOffer?: ListOffer; onGo?: (goal: HorizonGoal, keyboard: boolean) => void };
const goalFor = (p: BookPair): HorizonGoal | undefined => p.go && ({id:`book-${p.name}`, term:'season', title:[p.name,p.name], have:p.stars.length, need:STARS.length, ...p.go});
function Faces({name}:{name:string}) {
  return <span className="cw-book-faces" aria-hidden="true">{[false,true].map(second=>{const url=pairFace(name,second);return url?<img key={String(second)} src={url} alt="" decoding="async" />:null;})}</span>;
}
/**
 * Choose only between already legal invitations. A fresh opponent comes first, then an unfinished losing rivalry or the pair
 * that has waited longest. The book offers variety without silently changing Match's scheduled pair.
 */
export function featuredRival(world: WorldBlock, book: readonly BookPair[]): BookPair | undefined {
  const get = (name:string) => Object.hasOwn(world.rivals,name)?world.rivals[name]:undefined;
  const priority=(p:BookPair)=>p.stars.length===STARS.length?3:!p.met?0:(get(p.name)?.run??0)<=-2?1:2;
  // A pair known only from the older head-to-head has no set number here, so it counts as the longest wait.
  const lead=book.filter(p=>p.go).sort((a,b)=>priority(a)-priority(b)||(get(a.name)?.last[0]??0)-(get(b.name)?.last[0]??0))[0];
  return lead??[...book].filter(p=>get(p.name)).sort((a,b)=>get(b.name)!.last[0]-get(a.name)!.last[0])[0];
}
/** Book pairs by where they play: the current club first, then the clubs behind it, then the Arena regulars. */
export function clubGroups(state: DeltaState, book: readonly BookPair[]): readonly Readonly<{ club?: number; pairs: readonly BookPair[] }>[] {
  const groups = new Map<number | undefined, BookPair[]>();
  for (const pair of book) { const club = pairClub(state, pair.name); groups.set(club, [...(groups.get(club) ?? []), pair]); }
  return [...groups].sort((a, b) => (b[0] ?? -1) - (a[0] ?? -1)).map(([club, pairs]) => ({ ...(club === undefined ? {} : { club }), pairs }));
}
/** Title rivals are not ordinary book stars. Keep them in a separate earned history rather than making
 * an old champion appear playable or adding artificial mastery points. */
export function TitleRivals({state,world,onGo}:Pick<BookProps,'state'|'world'|'onGo'>) {
  const history = useRivalPage(state,world,onGo);
  const [selected,setSelected] = useState<{id:string; opener: HTMLButtonElement}>();
  const rows=FRONTIERS.slice(0,state.cleared+1).flatMap(f=>{
    const id=`club-${f.index}`, title=world.titles.find(t=>t[0]===id), key=title?.[2]??f.champion.name;
    const memory=Object.hasOwn(world.rivals,key)?world.rivals[key]:undefined;
    return title||memory||f.index<state.cleared?[{id,club:f.index,name:title||memory?rivalShown(key):venueName(f.name,false),key,memory,title,earned:f.index<state.cleared}]:[];
  });
  if(!rows.length)return null;
  return <details className="cn-book-fold cn-title-rivals" data-testid="cn-title-rivals">
    <summary><span><Trophy size={17} aria-hidden="true"/> Title rivals</span><small>{rows.length}</small></summary>
    <ul className="cn-contacts">{rows.map(row=>{
      const last=row.memory?.last, score=row.title?`Title won ${row.title[3]}:${row.title[4]}`:row.earned?'Title earned · score not recorded':last?`Last set · ${last[1]?'Won':'Lost'} ${last[2]}:${last[3]}`:'Title earned';
      return <li key={row.id}><button type="button" aria-haspopup="dialog" data-testid={`cn-title-rival-${row.club}`} aria-label={`History of ${venueName(FRONTIERS[row.club]!.name,false)} title rivals: ${row.name}`} onClick={e=>row.memory?history.open(row.key,e.currentTarget):setSelected({id:row.id,opener:e.currentTarget})}>
        <span className="cn-title-rival-art">{row.title||row.memory?<Faces name={row.name}/>:<img src={titleArt(row.id)} alt="" width={40} height={40}/>}</span><span><strong>{row.name}</strong>{(row.title||row.memory)&&<small>{venueName(FRONTIERS[row.club]!.name,false)}</small>}<small data-title-earned={row.earned||undefined}>{score}</small></span><History size={18} aria-hidden="true"/>
      </button></li>;
    })}</ul>
    {history.page}{selected&&<AlbumPage key={selected.id} page={titlePage(selected.id,{state,world})} art={<img src={titleArt(selected.id)} alt=""/>} state={state} world={world} returnFocus={selected.opener} onClose={()=>setSelected(undefined)} ru={false}/>}
  </details>;
}
function MatchNotebook({state,world,onGo,listOffer,book}:BookProps & {book:readonly BookPair[]}) {
  const get = (name:string) => Object.hasOwn(world.rivals,name)?world.rivals[name]:undefined;
  const history = useRivalPage(state, world, onGo);
  const featured=featuredRival(world,book), lead=featured?.go?featured:undefined;
  const rest=book.filter(p=>p!==featured), featuredRecord=featured&&recordedSets(state,featured.name), featuredMemory=featured&&get(featured.name);
  const featuredAccent = featured ? rivalAccent(featured.name) : undefined;
  const introduction = featured && !featured.met && !featuredRecord ? rivalIdentity(featured.name)?.opening : undefined;
  const speech = introduction ?? (featured && featuredMemory ? rivalEncounter(state, featured.name, featuredMemory.last).speech : undefined);
  const featuredTendency = featured ? rivalTendency(featured.name) : undefined;
  const waited = featuredMemory ? state.matchSeq - featuredMemory.last[0] : 0;
  const winShare = featuredRecord && featuredRecord.played > 0 ? Math.round((featuredRecord.won / featuredRecord.played) * 100) : 50;
  const score=(p:BookPair)=>{const m=get(p.name), total=recordedSets(state,p.name);return m?`Last set · ${m.last[1]?'Won':'Lost'} ${m.last[2]}:${m.last[3]}`:total?`${total.won} won · ${total.lost} lost`:p.met?'Met before':state.matchSeq===0?'First meeting':'On the draw';};
  const pick=(p:BookPair,k:boolean)=>{const g=goalFor(p);if(g)onGo?.(g,k);};
  const detail=(p:BookPair)=>{const m=get(p.name),rec=rivalRecordSummary(m),all=recordedSets(state,p.name),streak=m&&m.run<=-2?`${-m.run} straight losses${m.near?.[2]!==undefined?` · closest ${m.near[2]}:${m.near[3]}`:''}`:undefined;
    return <li key={p.name}><div className="cn-scout-head"><Faces name={p.name}/><div><strong>{p.name}</strong><span>{[rivalTendency(p.name)?.label,all&&`${all.won}–${all.lost} head-to-head`,rec&&`${rec.won}–${rec.lost} fixed-plan sets`,streak].filter(Boolean).join(' · ') || 'No scouting record'}</span></div></div><RivalStars stars={p.stars}/></li>;};
  return <div className="cn-booklet" data-testid="cw-rival-book">
    <ListShelf state={state} world={world} onGo={onGo} listOffer={listOffer}/>
    {featured&&<article className="cn-matchup" data-testid={`cw-book-${featured.name}`} data-rival-identity={featuredAccent ? featured.name : undefined} style={featuredAccent}>
      <div className="cn-matchup-kicker">
        <small>{!lead?'Latest in this book':featuredRecord || lead.met ? waited>1 ? `Meet again · ${waited} sets ago` : 'Meet again' : 'On the draw'}</small>
        {featuredTendency&&<span className="cn-rival-style-pill" data-testid="cn-rival-style">{featuredTendency.label}</span>}
      </div>
      <div className="cn-matchup-title"><Faces name={featured.name}/><strong>{featured.name}</strong></div>
      {featuredRecord&&featuredRecord.played>0&&<div className="cn-rival-record" data-testid="cn-rival-record">
        <span><b>{featuredRecord.won}</b><small>Won</small></span>
        <strong>Head-to-head</strong>
        <span><b>{featuredRecord.lost}</b><small>Lost</small></span>
        <span className="cn-h2h-bar" aria-hidden="true"><i style={{width:`${winShare}%`}}/></span>
      </div>}
      {speech && <RivalVoice name={featured.name} speech={speech} testId="cn-rival-voice" />}
      {!introduction && <span className="cn-matchup-last">{score(featured)}{featuredMemory?.run!==undefined&&featuredMemory.run<=-2? ` · ${-featuredMemory.run} losses in a row`:''}</span>}
      <div className="cn-rival-progress" data-testid="cn-rival-progress" role="group" aria-label={`Ways to beat them: ${featured.stars.length} of ${STARS.length} done`}>
        <small>Beat them <b>{featured.stars.length}/{STARS.length} ways</b></small>
        <ul>{STARS.map(s=>{const [Icon,name]=MARK[s],won=featured.stars.includes(s);return <li key={s} data-won={won||undefined} aria-label={`${name}: ${won?'done':'not yet'}`}><Icon size={17} strokeWidth={2.6} aria-hidden="true"/><span>{name}</span></li>;})}</ul>
      </div>
      {lead&&onGo&&<button type="button" className="x2-cta is-block" data-name={lead.name} data-testid="cn-rival-prepare" onClick={e=>pick(lead,e.detail===0)}>Prepare set <ChevronRight size={16} aria-hidden="true"/></button>}
      {featuredMemory && <button type="button" className="cn-history" aria-haspopup="dialog" data-testid="cn-rival-history" onClick={e=>history.open(featured.name,e.currentTarget)}><History size={16} aria-hidden="true" />Your history with them</button>}</article>}
    {state.tour?.active?<p>New matches after the Arena tour</p>:state.draft?<p>Finish your current set first</p>:null}
    {rest.length>0&&<details className="cn-book-fold" open={!featured||undefined}><summary>{featured?'Other pairs':'Pairs'} · {rest.length}</summary>{clubGroups(state,rest).map(group=>{
      const chapter=group.club===undefined?undefined:clubChapter(state,world,group.club);
      return <section key={group.club??'arena'} className="cn-club" data-testid={`cn-club-${group.club??'arena'}`} data-state={chapter?.state}>
        <header>{chapter&&<img src={DUET_CLUB_EMBLEMS[chapter.club]} alt="" width={30} height={30} loading="lazy" decoding="async" />}<span><strong>{chapter?.name??'Arena cups'}</strong><small>{chapter?.line??'Cup regulars'}</small></span></header>
        <ul className="cn-contacts">{group.pairs.map(p=>{
          const style=rivalTendency(p.name)?.label;
          const child=<><Faces name={p.name}/><span><strong>{p.name}</strong><small>{[style,score(p)].filter(Boolean).join(' · ')}</small><RivalStars stars={p.stars}/></span></>;
          return <li key={p.name} data-testid={`cw-book-${p.name}`} data-full={p.stars.length===STARS.length||undefined} data-history={get(p.name)?true:undefined}>{p.go&&onGo?<button type="button" aria-label={`Prepare against ${p.name}`} onClick={e=>pick(p,e.detail===0)}>{child}<ChevronRight size={16} aria-hidden="true"/></button>:<div>{child}</div>}
            {get(p.name)&&<button type="button" className="cn-history-mark" aria-haspopup="dialog" aria-label={`Your history with ${p.name}`} data-testid={`cn-history-${p.name}`} onClick={e=>history.open(p.name,e.currentTarget)}><History size={18} aria-hidden="true" /></button>}</li>;
        })}</ul></section>;
    })}</details>}
    {book.length>0&&<details className="cn-book-fold" data-testid="cn-rival-scouting"><summary>Scouting &amp; stars</summary><ul className="cw-book-key">{STARS.map(s=>{const [Icon,name]=MARK[s];return <li key={s}><Icon size={14} aria-hidden="true"/>{name}</li>;})}</ul><ul className="cn-scout-list">{book.map(detail)}</ul></details>}
    <TitleRivals state={state} world={world} onGo={onGo}/>
    <CrownShelf state={state} world={world}/>
    {history.page}
  </div>;
}
/** Every pair that can still be met, with the ways it has been beaten. A tap arranges the next set with them. */
export function RivalBook({ state, world, onGo, listOffer, notebook=false }: BookProps & {notebook?:boolean}) {
  const [open, setOpen] = useState(false), book = rivalBook(state, world), tour = Boolean(state.tour?.active);
  if(notebook) return <MatchNotebook state={state} world={world} onGo={onGo} listOffer={listOffer} book={book}/>;
  // Pairs with something left come first; a finished pair moves to the end. Six fit a phone, the rest open on a tap.
  const sorted = book.map((p, i) => ({ p, i })).sort((a, b) => Number(a.p.stars.length === STARS.length) - Number(b.p.stars.length === STARS.length) || Number(!a.p.go) - Number(!b.p.go) || a.i - b.i).map(x => x.p), shown = open ? sorted : sorted.slice(0, 6);
  return <div className="cw-book" data-testid="cw-rival-book">
    <CrownShelf state={state} world={world} />
    <ListShelf state={state} world={world} onGo={onGo} listOffer={listOffer} />
    <ul className="cw-book-key">{STARS.map(s => { const [Icon, name] = MARK[s]; return <li key={s}><Icon size={15} strokeWidth={3} aria-hidden="true" />{name}</li>; })}</ul>
    {tour && <p className="cw-book-wait"><Lock size={14} aria-hidden="true" />New matches after the Arena tour</p>}
    <ul className="cw-book-pairs">{shown.map(({ name, met, stars, go }) => {
      const a = pairFace(name, false), b = pairFace(name, true);
      const tendency = rivalTendency(name), mem = Object.hasOwn(world.rivals, name) ? world.rivals[name] : undefined, rec = rivalRecordSummary(mem);
      const streak = mem && mem.run <= -2
        ? `${-mem.run} straight losses${mem.near?.[2] ? ` (closest ${mem.near[2]}:${mem.near[3]})` : ''}`
        : undefined;
      const meta = [tendency?.label ?? (!met ? 'Unscouted' : undefined), rec ? `${rec.won}–${rec.lost} fixed-plan sets` : (!met ? 'not met yet' : undefined), streak].filter(Boolean).join(' · ');
      const body = <><span className="cw-book-faces" aria-hidden="true">{a && <img src={a} alt="" loading="lazy" decoding="async" />}{b && <img src={b} alt="" loading="lazy" decoding="async" />}</span>
        <span className="cw-book-text"><strong>{name}</strong>{meta && <small className="cw-book-meta" data-testid={`cw-book-meta-${name}`}>{meta}</small>}<RivalStars stars={stars} /></span></>;
      return <li key={name} data-testid={`cw-book-${name}`} data-met={met || undefined} data-full={stars.length === STARS.length || undefined}>{go && onGo
        ? <button type="button" aria-label={`Play ${name}. Stars: ${stars.length} of ${STARS.length}`} onClick={e => onGo({ id: `book-${name}`, term: 'season', title: [name, name], have: stars.length, need: STARS.length, ...go }, e.detail === 0)}>{body}<ChevronRight size={18} aria-hidden="true" /></button> : <div>{body}</div>}</li>; })}</ul>
    {!open && sorted.length > 6 && <button type="button" className="cw-book-all" data-testid="cw-book-all" onClick={() => setOpen(true)}>All {sorted.length} pairs</button>}
  </div>;
}
