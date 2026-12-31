import './courtEffect.css';
import { MatchDisclosure } from '../waveX2/MatchDisclosure';
import { careerWorldPage } from './flag';
import type { CSSProperties } from 'react';
import { ArrowRight, ChevronsUp, Crosshair, Dumbbell, Footprints, Grid3x3, HeartPulse, Undo2, type LucideIcon } from 'lucide-react';
import type { MatchPlan } from '../../core/match/rallyTrace';
import type { PrimaryAxisId } from '../../core/types';
import type { RpgState } from '../../lib/legacies/progression';
import type { CallPairV1 } from '../longTerm/callPair';
import type { TechniqueIdV1 } from '../athleteMastery9/techniqueRegistryV1';
import type { ArchiveLoadout } from '../bplus/archive';
import type { DeltaArenaEvent, DeltaState } from '../w19/deltaEngine';
import { LIVING_CAP, livingLevel } from '../livingHome/rules';
import type { T } from '../waveX2/waveX2Model';
import { courtDuel, courtForm, formOf, ordinaryAthlete, type CourtForm, type Duel } from './courtNumbers';
import { CALL_HABITS, HABITS } from './scouting';
import { AXIS_NAME } from './view';

type Row = 'shot' | 'run' | 'spread' | 'saved';
const ROWS: Readonly<Record<Row, { icon: LucideIcon; en: string; ru: string; unit: readonly [string, string]; digits: number; scale: number }>> = {
  shot: { icon: Dumbbell, en: 'Drive', ru: 'Удар', unit: ['m/s', 'м/с'], digits: 1, scale: 1 },
  run: { icon: Footprints, en: 'Running', ru: 'Бег', unit: ['m/s', 'м/с'], digits: 2, scale: 1 },
  spread: { icon: Crosshair, en: 'Accuracy', ru: 'Точность', unit: ['cm', 'см'], digits: 0, scale: 100 },
  saved: { icon: HeartPulse, en: 'Tiring', ru: 'Усталость', unit: ['%', '%'], digits: 0, scale: -100 },
};
const AXIS_ROW: Readonly<Record<PrimaryAxisId | 'endurance', Row>> = { power: 'shot', agility: 'run', control: 'spread', endurance: 'saved' };
const flat = (v: number) => ({ power: v, agility: v, control: v });
const LOW = courtForm(flat(0)), HIGH = courtForm(flat(200));
const HIGH_V7 = courtForm(flat(200),60,undefined,undefined,flat(20),0,0,true,88);
/** Bars run from an untrained player to the top of the match scale; for scatter the full bar is the smallest one. */
const part = (row: Row, f: CourtForm) => row === 'saved' ? f.saved / (f.highCourtV1?HIGH_V7.saved:.38) : (f[row] - LOW[row]) / ((f.highCourtV1?HIGH_V7:HIGH)[row] - LOW[row]);
/** A duel compares the reference values from zero on a shared scale.
 * Accuracy is inverse landing spread (smaller uncertainty is better). Individual
 * progression bars keep their existing untrained-to-cap scale. */
export function duelBarValues(row: Row, a: CourtForm, b: CourtForm): readonly [number, number] {
  const quality = (f: CourtForm) => row === 'spread' ? 1 / Math.max(1e-9, f.spread) : Math.max(0, f[row]);
  const left = quality(a), right = quality(b), high = Math.max(left, right);
  return high ? [left / high, right / high] : [0, 0];
}
/** Text of one value. Two values that differ but round to the same text get one more digit. */
export function courtValue(row: Row, value: number, ru: boolean, other?: number): string {
  const { digits, scale } = ROWS[row], at = (v: number, d: number) => (v * scale).toLocaleString(ru ? 'ru-RU' : 'en-US', { minimumFractionDigits: d, maximumFractionDigits: d }).replace(/^-0$/, '0');
  let d = digits;
  while (other !== undefined && d < 3 && Math.abs(other - value) > 1e-9 && at(value, d) === at(other, d)) d++;
  return (row === 'spread' ? '±' : '') + at(value, d);
}
const unit = (row: Row, ru: boolean) => ROWS[row].unit[ru ? 1 : 0];

/** One line per court quality. `then` draws the change, `them` marks the opponents. */
export function CourtBars({ now, then, them, rows = ['shot', 'run', 'spread'], ru, label }: {
  now: CourtForm; then?: CourtForm; them?: CourtForm; rows?: readonly Row[]; ru: boolean; label: string }) {
  return <dl className="cw-court-bars" aria-label={label} data-duel={them ? true : undefined}>{rows.map(row => {
    const { icon: Icon, ...copy } = ROWS[row], next = then?.[row], moved = next !== undefined && Math.abs(next - now[row]) > 1e-9;
    const duel = them && duelBarValues(row, now, them);
    const a = duel ? duel[0] : part(row, now), b = then ? part(row, then) : a, rival = duel?.[1], ahead = rival !== undefined && Math.abs(a - rival) > .005 ? a > rival : undefined;
    return <div key={row} data-row={row} data-dir={moved ? b > a ? 'up' : 'down' : undefined} data-ahead={ahead}>
      <dt><Icon size={16} aria-hidden="true" />{ru ? copy.ru : copy.en}</dt>
      <dd>
        <i aria-hidden="true" style={{ '--a': duel ? a : Math.max(.02, Math.min(a, b)), '--b': duel ? a : Math.max(.02, a, b), ...(rival === undefined ? {} : { '--r': rival }) } as CSSProperties} />
        <span className="x2-num">{courtValue(row, now[row], ru, next ?? them?.[row])}{moved && <> <ArrowRight size={13} aria-label={ru ? 'станет' : 'to'} /> <b>{courtValue(row, next!, ru, now[row])}</b></>}
          {them ? <em><span className="cw-sr">{ru ? 'у них' : 'theirs'}</span> {courtValue(row, them[row], ru, now[row])}</em> : null} <small>{unit(row, ru)}</small></span>
      </dd>
    </div>; })}</dl>;
}

/** Training: what the next rank of this attribute adds on court. */
export function DrillEffect({ state, rpg, axis, ru, t }: { state: DeltaState; rpg?: RpgState; axis: PrimaryAxisId; ru: boolean; t: T }) {
  const me = ordinaryAthlete(state, rpg), now = formOf(me), row = AXIS_ROW[axis];
  const atRankCap = state.livingV1 ? livingLevel(state, axis) >= LIVING_CAP : state.athlete.axes[axis] >= 30;
  const then = atRankCap ? now : formOf(me, { [axis]: 1 });
  const moved = Math.abs(then[row] - now[row]) > 1e-9;
  const capNote = !ru && (atRankCap
    ? 'Training rank at maximum (30). Review equipment or tactics.'
    : !moved ? 'No gain in this reference shot at court scale cap. Match context may leave room.' : undefined);
  return <>
    <CourtBars now={now} then={then} rows={[row]} ru={ru} label={atRankCap && !ru ? 'Current court reference' : t('On court after the next rank', 'На корте после следующего ранга')} />
    {capNote && <p className="x2-small cw-cap-note" data-testid="cw-drill-cap-note">{capNote}</p>}
  </>;

}
/** The same three reference values as CourtBars. Direction only, never a win forecast or automatic choice. */
export function kitTradeoff(now:CourtForm, then:CourtForm) {
  const rows = [
    {key:'shot',value:then.shot-now.shot,gain:'Harder drive',loss:'Slower drive'},
    {key:'run',value:then.run-now.run,gain:'Faster running',loss:'Slower running'},
    {key:'spread',value:now.spread-then.spread,gain:'Tighter accuracy',loss:'Wider scatter'},
  ] as const;
  const gains=rows.filter(row=>row.value>1e-9).map(row=>row.gain),losses=rows.filter(row=>row.value< -1e-9).map(row=>row.loss);
  return {gains,losses};
}
/** What the worn kit alone adds to one reference value, in the same units; for scatter fewer centimetres are better. */
export function gearGives(row:'shot'|'run'|'spread', bare:CourtForm, worn:CourtForm): string|undefined {
  const {digits,scale}=ROWS[row],raw=(worn[row]-bare[row])*scale;
  if(Math.abs(raw)<1e-9)return undefined;
  let d=digits; while(d<3&&!Number(Math.abs(raw).toFixed(d)))d++;
  return `${raw>0?'+':'−'}${Math.abs(raw).toFixed(d)}`;
}
/** Gear: what the worn kit gives, or what changes if the reviewed item is put on. */
export function KitEffect({ state, rpg, kit, ru, t, compactDecision=false, compactStats=false, decisionPart='all' }: {
  state: DeltaState; rpg?: RpgState; kit?: ArchiveLoadout; ru: boolean; t: T;
  compactDecision?:boolean; compactStats?:boolean; decisionPart?:'all'|'glance'|'details';
}) {
  const worn = formOf(ordinaryAthlete(state, rpg));
  const before=kit?worn:formOf(ordinaryAthlete(state,rpg,{})),after=kit?formOf(ordinaryAthlete(state,rpg,kit)):worn;
  const read=compactDecision&&kit&&!ru?kitTradeoff(before,after):undefined;
  const exact=<details className="cn-library-more cn-fit-exact" data-testid="cn-fit-court-details"><summary>Exact court numbers</summary><CourtBars now={before} then={after} ru={ru} label={t('Before and after', 'До и после')}/></details>;
  if(read&&decisionPart==='details')return exact;
  const stats=compactStats&&!kit&&!ru;
  return <section className="cw-court-effect" data-testid={kit ? 'cw-kit-change' : 'cw-kit-effect'}>
    <h3>{stats?'You on court':kit ? t('On court if you wear it', 'На корте, если надеть') : t('What the kit gives on court', 'Что комплект даёт на корте')}</h3>
    {read ? <>
      <div className="cn-fit-tradeoff" data-testid="cn-fit-tradeoff" aria-label="Court reference trade-off">
        {read.gains.length>0&&<p data-change="gain"><span>Gains</span><strong>{read.gains.join(' · ')}</strong></p>}
        {read.losses.length>0&&<p data-change="loss"><span>Trade-offs</span><strong>{read.losses.join(' · ')}</strong></p>}
        {!read.gains.length&&!read.losses.length&&<strong>No change in these court references</strong>}
      </div>
      {decisionPart!=='glance'&&exact}
    </> : stats ? <>
      <dl className="cn-kit-glance" data-testid="cn-kit-glance" aria-label="Equipped court reference values">
        {(['shot','run','spread'] as const).map(row=>{const Icon=ROWS[row].icon,a=part(row,before),b=part(row,after),given=gearGives(row,before,after);return <div key={row} data-row={row}>
          <dt><Icon size={16} aria-hidden="true"/>{ROWS[row].en}</dt>
          <dd><b>{courtValue(row,after[row],false)}</b> <small>{unit(row,false)}</small></dd>
          <dd className="cn-kit-glance-bar" aria-hidden="true"><i style={{width:`${Math.max(2,Math.min(a,b)*100)}%`}}/><u data-dir={b<a?'down':undefined} style={{width:`${Math.abs(b-a)*100}%`}}/></dd>
          <dd className="cn-kit-glance-gear">{given?<><b>{row==='spread'?`${given.slice(1)} cm ${given[0]==='−'?'tighter':'wider'}`:given}</b> from gear</>:'No gear bonus'}</dd>
        </div>;})}
      </dl>
    </> : <CourtBars now={before} then={after} ru={ru} label={t('Before and after', 'До и после')}/>}
  </section>;
}
/** How this pair plays, in three counted habits. No advice: which plan answers them is the player's call. */
export function RivalHabits({ rival, call, ru }: { rival: string; call?: CallPairV1; ru: boolean }) {
  const habits = call ? CALL_HABITS[call.style] : Object.hasOwn(HABITS, rival) ? HABITS[rival] : undefined;
  if (!habits) return null;
  const rows = [[Grid3x3, 'At the net', 'У сетки'], [Undo2, 'Lobs', 'Свечи'], [ChevronsUp, 'Smashes', 'Смэши']] as const;
  return <dl className="cw-habits" data-testid="cw-rival-habits" aria-label={ru ? `Как играют ${rival}` : `How ${rival} play`}>{rows.map(([Icon, en, name], i) =>
    <div key={en}><dt><Icon size={15} aria-hidden="true" />{ru ? name : en}</dt><dd className="x2-num">≈{habits[i]}%<i aria-hidden="true"><em style={{ width: `${habits[i]! * 2}%` }} /></i></dd></div>)}</dl>;
}
/** Called only for a matchup without an established rival edge. Match the
 * existing 0.4% comparison threshold; spread is better when it is smaller. */
export function scoutFormRead(you: CourtForm, rival: CourtForm): string {
  const edge = [you.shot > rival.shot * 1.004 && 'drive', you.run > rival.run * 1.004 && 'speed',
    you.spread < rival.spread * (1 - .004) && 'accuracy'].filter(Boolean);
  return edge.length === 3 ? 'You lead in drive, speed and accuracy'
    : edge.length ? 'Your edge: ' + edge.join(' and ') : 'Similar drive, speed and accuracy';
}
/** Read a reference characteristic in plain language. Use the same
 * small 0.4% cutoff as the existing duel summary; no win-odds estimate. */
export function scoutAxisLeads(a: CourtForm,b: CourtForm): readonly {label:string;lead:'you'|'them'|'close'}[] {
  const lead = (now: number, other: number) => now > other * 1.004 ? 'you' as const : other > now * 1.004 ? 'them' as const : 'close' as const;
  return [{label:'Drive',lead:lead(a.shot,b.shot)}, {label:'Movement',lead:lead(a.run,b.run)},
    {label:'Accuracy',lead:a.spread < b.spread * (1-.004) ? 'you' : b.spread < a.spread * (1-.004) ? 'them' : 'close'}];
}

/** The pre-match glance: two attributed reference values, not a win prediction.
 * Exact relative bars and opponent habits remain available in the detail disclosure. */
export function ScoutDuelRows({you, rival, me, them}: {you:string; rival:string; me:CourtForm; them:CourtForm}) {
  const leads=scoutAxisLeads(me,them);
  return <table className="road11-scout-table" data-testid="road11-scout-leads">
    <caption>Reference strengths · not a win forecast</caption>
    <thead><tr><th scope="col">{you}</th><th scope="col">On court</th><th scope="col">{rival}</th></tr></thead>
    <tbody>{(['shot','run','spread'] as const).map((row,index)=>{
      const {label,lead}=leads[index]!, [a,b]=duelBarValues(row,me,them);
      const {icon:Icon}=ROWS[row];
      return <tr key={row} data-row={row} data-lead={lead}>
        <td data-side="you"><b>{lead==='you'&&<span aria-hidden="true">▴ </span>}{courtValue(row,me[row],false,them[row])}</b><i aria-hidden="true"><em style={{width:`${a*100}%`}}/></i></td>
        <th scope="row"><Icon size={15} aria-hidden="true"/><span>{label}<small>{unit(row,false)}</small></span><span className="cw-sr">{lead==='you'?'Your edge':lead==='them'?'Rival edge':'Close'}</span></th>
        <td data-side="them"><b>{courtValue(row,them[row],false,me[row])}{lead==='them'&&<span aria-hidden="true"> ▴</span>}</b><i aria-hidden="true"><em style={{width:`${b*100}%`}}/></i></td>
      </tr>;
    })}</tbody>
  </table>;
}

/** The visible comparison already carries the values and bars. Details explain
 * their scale and retain the separate, authored opponent habits. */
export function ScoutReferenceDetails({rival, call}: {rival:string; call?:CallPairV1}) {
  return <div className="scout-reference-detail" data-testid="scout-reference-detail">
    <RivalHabits rival={rival} call={call} ru={false}/>
    <p className="x2-small">Longer bars mean stronger reference values. Smaller accuracy spread is better. These are not match odds.</p>
  </div>;
}

/** Matchday: both sides on one scale and, where they lead, the one drill that answers it. */
export function CourtDuel({ state, you = state.athlete.athleteName, rpg, rival, plan, title, club, cup, elite, call, onDrill, disabled, ru, t }: { /** The pair that came for the Crown. */ call?: CallPairV1; state: DeltaState; /** The player's own name. */ you?: string; rpg?: RpgState; rival: string; plan: MatchPlan; title: boolean; club?: number; cup?: DeltaArenaEvent; elite?: boolean;
  onDrill?: (axis: PrimaryAxisId, keyboard: boolean) => void; disabled?: boolean; ru: boolean; t: T }) {
  const duel: Duel | undefined = courtDuel(state, rpg, { rival, plan, title, ...(club === undefined ? {} : { club }), ...(cup ? { cup, elite: Boolean(elite) } : {}), ...(call ? { call } : {}) });
  if (!duel) return null;
  const busy = Boolean(state.development?.home || state.development?.coach || state.training);
  const gapCapped = duel.gap ? (state.livingV1 ? livingLevel(state, duel.gap) >= LIVING_CAP : state.athlete.axes[duel.gap] >= 30) : false;
  const brief = !ru && careerWorldPage();
  const comparisons = <><h3><b>{you}</b><span>{rival}</span></h3>
    {!ru && <small className="road10-duel-scale">Relative strength · longer is better</small>}
    <CourtBars now={duel.me} them={duel.them} ru={ru} label={t(`${you} and ${rival} on court`, `${you} и ${rival} на корте`)} />
    <RivalHabits rival={rival} call={call} ru={ru} />
    </>;
  const edge = duel.gap === 'power' ? 'They hit harder' : duel.gap === 'agility' ? 'They move faster' : duel.gap === 'control' ? 'They place shots more precisely' : undefined;
  return <section className="cw-court-effect" data-testid="cw-court-duel">
    {brief && edge && <p className="duel-edge"><b>{edge}</b></p>}
    {brief && <ScoutDuelRows you={you} rival={rival} me={duel.me} them={duel.them}/>}
    {brief ? <MatchDisclosure id="road8-scout-compare" title="Rival habits & court reference"><ScoutReferenceDetails rival={rival} call={call}/></MatchDisclosure> : comparisons}
    {duel.gap && onDrill && !busy && !gapCapped && <button type="button" className="x2-btn is-small is-quiet" data-testid="cw-duel-drill" data-axis={duel.gap} disabled={disabled} onClick={e => onDrill(duel.gap!, e.detail === 0)}>
      <Dumbbell size={16} aria-hidden="true" />{state.livingV1 && !ru ? `Train ${AXIS_NAME[duel.gap][0]}` : t(`Train ${AXIS_NAME[duel.gap][0]} · 1 min`, `Тренировать: ${AXIS_NAME[duel.gap][1]} · 1 мин`)}</button>}
    {duel.gap && gapCapped && !ru && <p className="x2-small cw-cap-note" data-testid="cw-duel-capped">{AXIS_NAME[duel.gap][0]} is at max rank (30) · adjust kit or game plan</p>}
  </section>;
}

type Spot = readonly [x: number, z: number];
/** Court plan in metres, ours at the bottom. The scene each technique is made for, as its rule in the match kernel reads. */
const SCENES: Readonly<Record<TechniqueIdV1, { me: Spot; from: Spot; via?: Spot; to: Spot; rivals: readonly [Spot, Spot]; high?: true; lob?: true }>> = {
  flat_drive: { me: [2.2, 7.6], from: [1.2, -6.4], to: [-3.6, -8], rivals: [[1.6, -5], [-1, -5.4]] },
  net_rush: { me: [2, 2.4], from: [1, -6.2], to: [4.1, -3], rivals: [[1, -6.4], [-2.2, -6.4]] },
  soft_angle: { me: [2.2, 2.4], from: [1.4, -6], to: [-4.2, -2.6], rivals: [[1.6, -6.2], [-1.8, -6.4]] },
  overhead_finish: { me: [1.4, 3.4], from: [-1.4, -7], to: [-3.6, -5.4], rivals: [[2.4, -6.6], [.2, -7]], high: true },
  glass_counter: { me: [1.8, 7.6], from: [1, -2.8], via: [3, 9.9], to: [-3.7, -8], rivals: [[1.4, -2.8], [-1.6, -2.8]] },
  reset_lob: { me: [2.2, 8.4], from: [1, -2.8], to: [-1.8, -8.2], rivals: [[1.4, -2.6], [-1.6, -2.6]], lob: true },
  patient_bandeja: { me: [1.4, 4.2], from: [-1.4, -7], to: [2.8, -8.4], rivals: [[2, -5], [-1.6, -5]], high: true },
};
const px = ([x, z]: Spot) => `${(x + 5) * 10},${(z + 10) * 10}`;
/** Where the player stands, where the ball comes from and where the technique sends it. The sentence beside it says the same. */
export function TechniqueCourt({ id }: { id: TechniqueIdV1 }) {
  const s = SCENES[id], [mx, mz] = s.me, [tx, tz] = s.to, bend: Spot = s.lob ? [mx + 3.4, (mz + tz) / 2] : [(mx + tx) / 2, (mz + tz) / 2];
  const dot = ([x, z]: Spot, kind: string, r: number) => <circle className={`is-${kind}`} cx={(x + 5) * 10} cy={(z + 10) * 10} r={r} />;
  return <svg className="cw-technique-court" viewBox="-4 -4 108 208" aria-hidden="true" data-scene={id}>
    <rect className="is-floor" width="100" height="200" rx="2" />
    <path className="is-line" d="M0 30.5H100M0 169.5H100M50 30.5V169.5" /><path className="is-net" d="M-4 100H104" />
    {s.via && <path className="is-glass" d="M0 200H100" />}
    <polyline className="is-in" points={[s.from, ...(s.via ? [s.via] : []), s.me].map(px).join(' ')} />
    <path className="is-out" pathLength="1" d={`M${px(s.me)}Q${px(bend)} ${px(s.to)}`} />
    {dot(s.to, 'aim', 11)}{dot(s.to, 'aim-core', 4)}
    {s.rivals.map((r, i) => <g key={i}>{dot(r, 'rival', 7)}</g>)}
    {dot([mx > 0 ? -2.4 : 2.4, mz], 'mate', 7)}{s.high && dot(s.me, 'high', 14)}{dot(s.me, 'me', 9)}
  </svg>;
}
