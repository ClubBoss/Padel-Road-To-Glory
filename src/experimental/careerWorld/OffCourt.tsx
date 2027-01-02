import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { CalendarDays, Check, Coins, Gift, Handshake, Heart, House, PawPrint, Star, Swords, X } from 'lucide-react';
import { formatCashCents } from '../../core/economy/ledger';
import { hourCents, type IncOp, type IncState } from '../incrementalV02/state';
import { clubMentor } from '../livingWorld7/boardModel';
import type { DeltaState } from '../w19/deltaEngine';
import { partnerPortrait } from '../waveX2/PlaytestKit';
import { PARTNERS_CATALOG } from '../../content/catalogs/gameCatalog';
import { brandOf, dealsOpen, GIFT_AFTER, HOME_THINGS, offers, ownedThings, starsOf, STARS, TASKS, thingById, thingOwned, thingsOpen, type Deal, type Place, type Thing } from './life';
import type { WorldBlock } from './model';
import { pairFace } from './pairFace';
import { BrandLogo, ThingArt } from './ThingArt';
import { speak, VOICES } from './voices';
import './life.css';
import './homeTour.css';
import { homeEvolution, HomeEvolutionDetails } from '../waveX2/HomeEvolution';
import { rivalShown } from './rivalIdentity';

/** Sponsor contracts, things for the home and one spoken line after a set. New text is English only for now. */
type Act = (op: IncOp) => unknown;
const dollars = (cents: number) => `$${Math.ceil(cents / 100).toLocaleString('en-US')}`;
const sets = (n: number) => `${n} ${n === 1 ? 'set' : 'sets'}`;
function useSave(act: Act | undefined) {
  const [failed, setFailed] = useState(false);
  return { run: (op: IncOp, saved?: () => void) => { setFailed(false); void Promise.resolve(act?.(op)).then(ok => { if (ok === false) setFailed(true); else saved?.(); }, () => setFailed(true)); },
    note: failed && <p role="status" className="x2-small">Not saved. Try again.</p> };
}
const Marks = ({ have, need }: { have: number; need: number }) => <span className="cw-pips" role="img" aria-label={`${have} of ${need}`}>{Array.from({ length: need }, (_, i) => <i key={i} data-on={i < have || undefined} />)}</span>;
/** How well the sponsor knows the player: stars, and the gift on the way to the second one. */
function Bond({ kept, labelled = false }: { kept: number; labelled?: boolean }) {
  const stars = starsOf(kept);
  if(labelled) return <span className="cw-bond cn-deal-bond"><Star size={13} aria-hidden="true" />Bond {stars}/{STARS.length}</span>;
  return <span className="cw-bond" role="img" aria-label={`${stars} of ${STARS.length} stars${kept < GIFT_AFTER ? `, a gift after ${GIFT_AFTER - kept} more` : ''}`}>
    {STARS.map((n, i) => <Star key={n} size={13} fill={i < stars ? 'currentColor' : 'none'} data-on={i < stars || undefined} />)}{kept < GIFT_AFTER && <Gift size={14} />}</span>;
}

export function DealCard({ noir = false, state, inc, act, disabled = false }: { noir?: boolean; state: DeltaState; inc: IncState; act?: Act; disabled?: boolean }) {
  const { run, note } = useSave(act), deals = inc.world?.deals, now = deals?.now, busy = disabled || !act || Boolean(state.draft);
  const [ending, setEnding] = useState<string>();
  const contract = now && `${now.brand}:${now.from}`;
  if (!inc.world || !dealsOpen(state)) return null;
  const list = offers(state, deals, hourCents(inc, state)), kept = (id: string) => deals?.kept[id as Deal['brand']] ?? 0;
  if (noir) {
    const activeBrand = now ? brandOf(now.brand) : undefined;
    const activeGift = activeBrand ? thingById(activeBrand.gift) : undefined;
    const activeKept = now ? kept(now.brand) : 0;
    const leftSets = now ? Math.max(0, now.by - state.matchSeq) : 0;
    const pct = now ? Math.min(100, Math.round((now.marks.length / Math.max(1, now.need)) * 100)) : 0;
    const giftLeft = Math.max(0, GIFT_AFTER - activeKept);
    const statusLabel = now?.end === 'kept' ? 'Contract kept' : now?.end === 'missed' ? 'Contract ended' : 'Active contract';
    return <section className="x2-card cw-deals" data-noir="" data-testid="cw-deals" data-state={now ? now.end ?? 'open' : 'offers'}>
      <header className="cn-deal-head">
        <h2><Handshake size={19} aria-hidden="true" />{now ? activeBrand?.name ?? 'Active contract' : 'Choose a sponsor'}</h2>
        {now ? <span className="cn-deal-badge" data-state={now.end ?? 'open'}>{statusLabel}</span>
          : <small className="cn-deal-sub cn-deal-offer-rules">One at a time<span>Gift: {GIFT_AFTER} kept per brand</span></small>}
      </header>
      {now ? <div className="cw-deal-now cn-deal-active">
        <div className="cn-deal-top">
          <BrandLogo id={now.brand} />
          <div className="cn-deal-id">
            {activeKept > 0 && <Bond kept={activeKept} labelled />}
            <strong>{TASKS[now.task].say(now.need)}</strong>
          </div>
          <div className="cn-deal-reward">
            <small>Reward</small>
            <b className="x2-num cw-deal-sum">{dollars(now.cents)}</b>
          </div>
        </div>
        <div className="cn-deal-meter">
          <div className="cn-deal-bar" aria-hidden="true"><i style={{ width: `${pct}%` }} /></div>
          <div className="cw-deal-row">
            <span className="cn-deal-progress">{now.marks.length}/{now.need} done</span>
            {!now.end && <span className="cw-deal-left" role="img" aria-label={`${sets(leftSets)} left`}><CalendarDays size={14} aria-hidden="true" /><b className="x2-num">{sets(leftSets)} left</b></span>}
          </div>
        </div>
        {activeGift && <div className="cn-deal-gift" data-testid="cn-deal-gift" data-earned={giftLeft === 0 || undefined}>
          <span className="cn-deal-gift-art" aria-hidden="true"><ThingArt id={activeGift.id} /></span>
          <div className="cn-deal-gift-copy">
            <strong>{giftLeft === 0 ? `Earned gift: ${activeGift.name}` : `Sponsor gift: ${activeGift.name}`}</strong>
            <small>{giftLeft === 0 ? 'Unlocked in Home Decor' : activeKept === 0 ? `Keep ${GIFT_AFTER} contracts to get it` : `${activeKept}/${GIFT_AFTER} kept contracts · ${giftLeft} more to unlock`}</small>
          </div>
        </div>}
        {now.end === 'kept' ? <button type="button" className="x2-cta is-block cw-deal-pay" data-testid="cw-deal-collect" disabled={busy} onClick={() => run({ op: 'world-deal', brand: null })}><Coins size={18} aria-hidden="true" /><span>Collect <b className="x2-num">+{dollars(now.cents)}</b></span></button>
          : now.end ? <button type="button" className="x2-btn is-quiet cn-deal-next" data-testid="cw-deal-next" disabled={busy} onClick={() => run({ op: 'world-deal', brand: null })}>See new offers</button>
            : null}
      </div> : <ul className="cn-deal-offers">{list.map(o => {
        const k = kept(o.brand.id), g = thingById(o.brand.gift), earned = k >= GIFT_AFTER;
        return <li key={o.brand.id}><button type="button" data-testid={`cw-deal-${o.brand.id}`} aria-label={`Accept ${o.brand.name}: ${TASKS[o.task].say(o.need)} within ${sets(o.sets)} for ${dollars(o.cents)}`} disabled={busy} onClick={() => run({ op: 'world-deal', brand: o.brand.id })}>
          <BrandLogo id={o.brand.id} />
          <span className="cn-deal-offer-brand"><strong>{o.brand.name}</strong>{k > 0 && <Bond kept={k} labelled />}</span>
          <b className="x2-num cn-deal-offer-cash">{dollars(o.cents)}</b>
          <span className="cn-deal-offer-task"><strong>{TASKS[o.task].say(o.need)}</strong><small className="cn-deal-offer-limit">Within {sets(o.sets)}</small></span>
          {g && <em className="cn-deal-offer-gift"><ThingArt id={g.id}/><span>{g.name}{(earned || k > 0) && <small>{earned ? 'Unlocked' : `${k}/${GIFT_AFTER} kept`}</small>}</span></em>}
          <span className="cw-deal-terms"><span className="cn-deal-accept">Accept</span></span>
        </button></li>;
      })}</ul>}
      {now && !now.end && state.matchSeq > now.from && <div className="cw-sponsor-end">
        {contract===ending ? <><p>End this contract and give up its {dollars(now.cents)} reward?</p>
          <button type="button" disabled={busy} data-testid="cw-deal-keep" onClick={()=>setEnding(undefined)}>Keep contract</button>
          <button type="button" disabled={busy} data-testid="cw-deal-end-confirm" onClick={()=>{setEnding(undefined);run({op:'world-deal',brand:null});}}>End contract</button></> :
          <button type="button" disabled={busy} data-testid="cw-deal-drop" onClick={()=>setEnding(contract)}>End contract…</button>}
      </div>}
      {state.archive?.comparableEconomyV1?.v===3&&<p className="cw-tasks-note">Only in-band rated sets count toward contract goals. All completed sets count toward the deadline.</p>}
      {note}
    </section>;
  }
  return <section className="x2-card cw-deals" data-testid="cw-deals" data-state={now ? now.end ?? 'open' : 'offers'}>
    <h2><Handshake size={20} aria-hidden="true" />Sponsors</h2>
    {now ? <div className="cw-deal-now"><BrandLogo id={now.brand} />
      <div><strong>{TASKS[now.task].say(now.need)}</strong><span className="cw-deal-row"><Marks have={now.marks.length} need={now.need} />
        {!now.end && <span className="cw-deal-left" role="img" aria-label={`${sets(now.by - state.matchSeq)} left`}><CalendarDays size={15} aria-hidden="true" /><b className="x2-num">{now.by - state.matchSeq}</b></span>}</span></div>
      {now.end === 'kept' ? <button type="button" className="cw-deal-pay" data-testid="cw-deal-collect" disabled={busy} onClick={() => run({ op: 'world-deal', brand: null })}><Coins size={18} aria-hidden="true" /><b className="x2-num">+{dollars(now.cents)}</b><span className="cw-sr">Take the money</span></button>
        : now.end ? <button type="button" className="x2-btn is-quiet" data-testid="cw-deal-next" disabled={busy} onClick={() => run({ op: 'world-deal', brand: null })}>New offers</button>
          : <><b className="x2-num cw-deal-sum">{dollars(now.cents)}</b>{state.matchSeq > now.from && <button type="button" className="cw-deal-drop" data-testid="cw-deal-drop" aria-label="Drop this contract. It costs nothing" disabled={busy} onClick={() => run({ op: 'world-deal', brand: null })}><X size={18} aria-hidden="true" /></button>}</>}
    </div> : <ul>{list.map(o => <li key={o.brand.id}><button type="button" data-testid={`cw-deal-${o.brand.id}`} disabled={busy} onClick={() => run({ op: 'world-deal', brand: o.brand.id })}>
      <BrandLogo id={o.brand.id} /><span className="cw-deal-text"><small>{o.brand.name}<Bond kept={kept(o.brand.id)} /></small><strong>{TASKS[o.task].say(o.need)}</strong></span>
      <span className="cw-deal-terms"><b className="x2-num">{dollars(o.cents)}</b><span role="img" aria-label={`within ${sets(o.sets)}`}><CalendarDays size={14} aria-hidden="true" />{o.sets}</span></span></button></li>)}</ul>}
    {note}
  </section>;
}

/** Where a thing stands: centre, foot and width in % of the room's plate. A wall thing hangs by its lower edge. */
type Spot = readonly [x: number, foot: number, w: number, tilt?: number];
const ROOM: readonly Readonly<Record<Place, Spot>>[] = [
  { pet: [42, 81, 10], floor: [64, 83, 13], wall: [87, 47, 9, 26] },
  { pet: [33, 88, 11], floor: [54, 95, 13], wall: [89.5, 45, 10, 26] },
  { pet: [43, 92, 11], floor: [60, 93, 14], wall: [48.5, 29, 12] },
  { pet: [39, 91, 11], floor: [61, 93, 14], wall: [50, 20, 12] },
  { pet: [39, 93, 11], floor: [60, 60, 11], wall: [50, 20, 12] },
  { pet: [41, 94, 11], floor: [84, 81, 11], wall: [50, 20, 12] },
  { pet: [43, 91, 11], floor: [85, 80, 11], wall: [50, 20, 12] },
  { pet: [52, 94, 11], floor: [59, 64, 13], wall: [50, 20, 12] },
];
/** Whether the last set was won, as the memory of that pair keeps it. */
export const lastWon = (world: WorldBlock): boolean | undefined => Object.values(world.rivals).find(r => r.last[0] === world.seq)?.last[1] === 1 || (Object.values(world.rivals).some(r => r.last[0] === world.seq) ? false : undefined);

const standing = ([x, foot, w, tilt]: Spot, front: boolean): CSSProperties => ({ left: `${x}%`, bottom: `${100 - foot}%`, width: `${w}%`, zIndex: front ? Math.round(foot) : 1, ...(tilt ? { '--tilt': `${tilt}deg` } as CSSProperties : {}) });
/** The player's own room with the looked-at thing already in its place. Nothing is bought or moved by looking. */
function TryOn({ tier, thing, show }: { tier: number; thing: Thing; show: Partial<Record<Place, string>> }) {
  const home = homeEvolution(tier, 8, false, true), at = ROOM[Math.max(0, Math.min(ROOM.length - 1, tier))]!, [x, foot] = at[thing.place];
  if (!home) return null;
  const mid = (value: number, slack: number) => Math.max(-slack, Math.min(slack, 50 - value));
  return <div className="cn-try" data-testid="cn-decor-try" role="img" aria-label={`${thing.name} preview in your room`}>
    <span className="cn-try-label" aria-hidden="true">Room preview</span>
    <div className="cn-try-room" style={{ left: `${50 + mid(x, 8)}%`, translate: `0 ${mid(foot - 7, 28)}%` }}><img src={home.plate.src} alt="" decoding="async" /><HomeEvolutionDetails tier={tier} authored={home.authored} />
      {(['wall', 'floor', 'pet'] as const).map(place => { const it = place === thing.place ? thing : thingById(show[place]); return it && <span key={it.id} className="cw-lived" data-place={place} data-try={place === thing.place || undefined} style={standing(at[place], place !== 'wall')}><ThingArt id={it.id} /></span>; })}
    </div></div>;
}

export function RoomThings({ tier, world, disabled, onShop }: { tier: number; world: WorldBlock; disabled: boolean; onShop?: () => void }) {
  const [hop, setHop] = useState(0), show = world.things?.show ?? {}, at = ROOM[Math.max(0, Math.min(ROOM.length - 1, tier))]!, won = lastWon(world);
  const box = standing;
  return <>
    {(['wall', 'floor'] as const).map(place => { const thing = thingById(show[place]); return thing && <span key={thing.id} className="cw-lived" data-place={place} data-testid={`cw-room-${place}`} role="img" aria-label={thing.name} style={box(at[place], place === 'floor')}><ThingArt id={thing.id} /></span>; })}
    {(() => { const pet = thingById(show.pet); return pet && <button type="button" className="cw-lived cw-pet" data-place="pet" data-testid="cw-room-pet" data-mood={won === undefined ? undefined : won ? 'glad' : 'near'} aria-label={pet.name} disabled={disabled} style={box(at.pet, true)} onClick={() => setHop(n => n + 1)}>
      <span key={hop} data-hop={hop > 0 || undefined}><ThingArt id={pet.id} /></span>{hop > 0 && <Heart key={`h${hop}`} size={18} fill="#ff6b81" strokeWidth={0} aria-hidden="true" />}</button>; })()}
    {onShop && <button type="button" className="cw-room-shop" data-testid="cw-room-shop" disabled={disabled} aria-label="Things for your home" onClick={onShop}><PawPrint size={20} aria-hidden="true" /><span className="cn-room-decor" aria-hidden="true"><ThingArt id="cactus" /><small>Decor</small></span></button>}
  </>;
}

const SHELF: readonly (readonly [Place, string])[] = [['pet', 'Friends'], ['floor', 'Corner'], ['wall', 'Wall']];
/** One sheet with everything for the home. A tap shows the thing; the button below buys it, puts it out or away, and the room shows it at once. */
export function HomeShop({ noir = false, state, inc, act, disabled = false, onClose }: { noir?: boolean; state: DeltaState; inc: IncState; act?: Act; disabled?: boolean; onClose: () => void }) {
  const { run, note } = useSave(act), world = inc.world, cash = state.athlete.economy.cashCents, sheet = useRef<HTMLElement>(null), back = useRef<Element>(null);
  const things = world?.things, deals = world?.deals, own = (t: Thing) => thingOwned(t, things, deals);
  const [picked, pick] = useState(() => (HOME_THINGS.find(t => !t.from && !own(t) && t.cents <= cash) ?? HOME_THINGS[0]!).id);
  useEffect(() => { back.current = document.activeElement; sheet.current?.querySelector<HTMLElement>('[aria-pressed="true"]')?.focus({ preventScroll: true }); return () => { if (back.current instanceof HTMLElement) back.current.focus({ preventScroll: true }); }; }, []);
  // Heard by the page: saving switches the buttons off for a moment, and the focus leaves the sheet with them.
  const close = useRef(onClose); close.current = onClose;
  useEffect(() => { const esc = (e: globalThis.KeyboardEvent) => { if (e.key === 'Escape') close.current(); }; document.addEventListener('keydown', esc); return () => document.removeEventListener('keydown', esc); }, []);
  if (!world || !thingsOpen(state)) return null;
  const thing = thingById(picked)!, mine = own(thing), out = things?.show[thing.place] === thing.id, sponsor = brandOf(thing.from), left = sponsor ? GIFT_AFTER - (deals?.kept[sponsor.id] ?? 0) : 0, busy = disabled || !act || Boolean(state.draft);
  const price = noir ? formatCashCents : dollars;
  const unaffordable=!mine&&!sponsor&&thing.cents>cash;
  const category=(place:Place) => {
    if (thing.place===place) return;
    const shelf=HOME_THINGS.filter(t=>t.place===place);
    const next=shelf.find(t=>!own(t)&&!t.from&&t.cents<=cash)??shelf.find(t=>own(t))??shelf[0];
    if (next) pick(next.id);
    const list=sheet.current?.querySelector<HTMLElement>('.cw-shop-shelves');
    if (list) list.scrollTop=0;
  };
  const keys = (e: KeyboardEvent) => {
    if (e.key !== 'Tab') return;
    const all = [...sheet.current!.querySelectorAll<HTMLElement>('button:not(:disabled)')].filter(el=>el.getClientRects().length>0), edge = e.shiftKey ? all[0] : all.at(-1);
    if (document.activeElement === edge) { e.preventDefault(); (e.shiftKey ? all.at(-1) : all[0])?.focus(); }
  };
  return <div className="x2-sheet-backdrop cw-shop-wrap" role="dialog" aria-modal="true" aria-labelledby="cw-shop-title" onKeyDown={keys} onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
    <section className="x2-sheet cw-shop" data-noir={noir||undefined} data-testid="cw-shop" ref={sheet}>
      <header><h2 id="cw-shop-title">Make it yours</h2><b className="x2-num">{price(cash)}</b><button type="button" className="cw-shop-close" aria-label="Close" onClick={onClose}><X size={20} aria-hidden="true" /></button></header>
      {noir && <TryOn tier={inc.tier} thing={thing} show={things?.show ?? {}} />}
      {noir && <nav className="cn-decor-categories" aria-label="Room decor categories">{SHELF.map(([place,name])=><button type="button" key={place} data-testid={`cn-decor-${place}`} aria-pressed={thing.place===place} onClick={()=>category(place)}>{name}</button>)}</nav>}
      <div className="cw-shop-shelves">{SHELF.map(([place, name]) => <div key={place} hidden={noir&&thing.place!==place||undefined}>{!noir&&<h3>{name}</h3>}<ul>{HOME_THINGS.filter(t => t.place === place).map(t => { const has = own(t), shown = things?.show[place] === t.id;
        return <li key={t.id}><button type="button" data-testid={`cw-shop-${t.id}`} aria-pressed={picked === t.id} aria-label={`${t.name}${shown ? ', in the room' : has ? ', yours' : t.from ? ', a sponsor gift' : `, ${dollars(t.cents)}`}`} data-own={has || undefined} data-dear={!has && !t.from && t.cents > cash || undefined} onClick={() => pick(t.id)}>
          {noir ? <span className="cn-decor-tile-art"><ThingArt id={t.id} /></span> : <ThingArt id={t.id} />}<small className="x2-num">{shown ? <House size={14} /> : has ? <Check size={14} strokeWidth={3} /> : t.from ? <Gift size={14} /> : dollars(t.cents)}</small></button></li>; })}</ul></div>)}</div>
      <footer data-testid="cw-shop-pick">{!noir && <span className="cw-shop-art"><ThingArt id={thing.id} /></span>}<div><strong>{thing.name}</strong><p>{thing.line}</p>{noir&&unaffordable&&<small className="cn-decor-price">Price {price(thing.cents)}</small>}</div>
        {sponsor && !mine ? <span className="cw-shop-gift"><BrandLogo id={sponsor.id} /><span><Marks have={GIFT_AFTER - left} need={GIFT_AFTER} /><small>A gift after {GIFT_AFTER} kept contracts</small></span></span>
          : <button type="button" className={mine ? 'x2-btn is-quiet' : 'x2-cta is-block'} data-testid="cw-shop-do" disabled={busy || (!mine && thing.cents > cash)} onClick={() => run({ op: 'world-thing', id: thing.id }, out ? undefined : () => { onClose(); window.setTimeout(() => document.querySelector('.cw-room')?.scrollIntoView({ block: 'center' }), 0); })}>{mine ? out ? 'Put away' : 'Put in the room' : noir&&unaffordable ? <>Save {price(thing.cents-cash)} more</> : <>Bring home · {price(thing.cents)}</>}</button>}
      </footer>{note}
    </section></div>;
}
export const homeCount = (world: WorldBlock) => ownedThings(world.things, world.deals).length;

/** Result: what the last set did for the contract. */
export function ResultDeal({ world }: { world: WorldBlock }) {
  const now = world.deals?.now;
  if (!now || now.from >= world.seq) return null;
  // A kept contract stays news until its money is taken; one that ran out is news once.
  if (now.end === 'missed' && now.by !== world.seq) return null;
  return <p className="cw-result-deal" data-testid="cw-result-deal" data-state={now.end ?? 'open'}><BrandLogo id={now.brand} /><strong>{now.end === 'kept' ? 'Contract kept' : now.end ? 'Contract ran out' : TASKS[now.task].say(now.need)}</strong>
    {now.end === 'kept' ? <b className="x2-num">+{dollars(now.cents)}</b> : <Marks have={now.marks.length} need={now.need} />}</p>;
}
/** Result: one person, one sentence about this set. */
export function ResultVoice({ state, world, partner }: { state: DeltaState; world: WorldBlock; partner?: string }) {
  const said = world.said;
  if (!said || said[0] !== world.seq) return null;
  const by = VOICES[said[1]].by, rival = rivalShown(Object.entries(world.rivals).find(([, r]) => r.last[0] === world.seq)?.[0] ?? ''), second = said[0] % 2 === 1, mentor = by === 'mentor' ? clubMentor(Math.min(3, state.cleared), false) : undefined;
  // A current selection is not proof of who played the recorded set.
  if (by === 'partner' && (!partner || !Object.hasOwn(PARTNERS_CATALOG, partner))) return null;
  const name = by === 'rival' ? rival.split(' & ')[second ? 1 : 0] ?? rival : by === 'partner' ? PARTNERS_CATALOG[partner ?? '']?.name.split(' ')[0] : mentor?.face.name;
  const face = by === 'rival' ? pairFace(rival, second) : by === 'partner' ? partnerPortrait(partner ?? '', true) : mentor?.face.src;
  return <figure className="cw-voice" data-testid="cw-result-voice" data-by={by}>{face ? <img className="cw-face" src={face} alt="" width={52} height={52} decoding="async" /> : <span className="cw-face"><Swords size={22} aria-hidden="true" /></span>}
    <blockquote>{speak(said, partner)}</blockquote><figcaption>{name}</figcaption></figure>;
}
