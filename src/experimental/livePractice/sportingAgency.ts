import type { MatchPlan } from '../../core/match/rallyTrace';
import type { LiveSetReadout } from './liveMatchReadout';
import type { PracticeEvent, Style } from './simulation';
import { COURT_WORLD } from '../integratedMatch/courtProjection';

type T = (en:string, ru:string)=>string;
type Rally = { readonly events:readonly PracticeEvent[] };

/** Presentation only: never advances a point, records a plan, or changes input authority. */
export const atOptionalBreak=(allowed:boolean, unified:boolean, boundary:boolean, optedIn:boolean)=>
  allowed && boundary && (!unified || optedIn);

export function opponentResponse(readout:LiveSetReadout|undefined,active:Style) {
  if (!readout) return;
  const { lobs, frontCorners, glassReturns } = readout.far;
  if (lobs >= 3 && frontCorners >= 3)
    return active === 'balanced' ? undefined : {plan:'balanced',kind:'mixed',count:lobs,shortCount:frontCorners} as const;
  if (lobs >= 3)
    return active === 'defensive' ? undefined : {plan:'patient_defense',kind:'lobs',count:lobs} as const;
  if (frontCorners >= 3)
    return active === 'attacking' ? undefined : {plan:'net_pressure',kind:'short',count:frontCorners} as const;
  if (glassReturns >= 3 && active !== 'attacking')
    return {plan:'net_pressure',kind:'glass',count:glassReturns} as const;
}

export function opponentResponseCopy(readout:LiveSetReadout|undefined,active:Style,t:T) {
  const x=opponentResponse(readout,active);
  if (!x) return;
  switch (x.kind) {
  case 'mixed': return t(
    `Lobs: ${x.count} · short corners: ${x.shortCount}. Balanced lets your pair adjust between both depths.`,
    `Свечи: ${x.count} · короткие в угол: ${x.shortCount}. Баланс позволит паре чаще менять глубину.`,
  );
  case 'lobs': return t(
    `Lobs: ${x.count}. Defend gives your pair a deeper base to cover them.`,
    `Свечи: ${x.count}. В обороне ваша пара займёт более глубокую позицию.`,
  );
  case 'short': return t(
    `Short corners: ${x.count}. Net pressure gives your pair a shorter run to the front.`,
    `Короткие в угол: ${x.count}. С давлением у сетки паре ближе добегать вперёд.`,
  );
  case 'glass': return t(
    `Returns off glass: ${x.count}. Try taking more space up front; watch for lobs.`,
    `Возвраты от стекла: ${x.count}. Можно занять переднюю зону, но следите за свечами.`,
  );
  }
}

export function tacticalTradeoff(plan:MatchPlan,t:T) {
  switch(plan){
    case 'net_pressure': return t('Base closer to the net · more room behind you', 'Позиция ближе к сетке · больше пространства за спиной');
    case 'patient_defense': return t('Deeper base · more front court to cover', 'Позиция глубже · дальше добегать к сетке');
    default: return t('Depth adapts more · less commitment to either zone', 'Пара чаще меняет глубину · без ставки на одну зону');
  }
}

export function phaseContactEvidence(points: readonly Rally[]) {
  let contacts=0,netContacts=0,glassReturns=0,manual=0;
  for (const {events} of points) for (const event of events) {
    if (event.kind!=='stroke' || event.incoming<=0 || (event.actor!=='alex'&&event.actor!=='mateo')) continue;
    if (!Number.isFinite(event.z)) continue;
    contacts++;
    if (Math.abs(event.z)<=3) netContacts++;
    if (event.offGlass) glassReturns++;
    if (event.requested) manual++;
  }
  return {rallies:points.length,contacts,netContacts,glassReturns,manual};
}

type Scored=Rally & {scoreAfter:{gamesPlayer:number;gamesOpponent:number}};
/** Compare equal early windows of scored rallies from a single verified replay,
 * excluding faults (already excluded by verifier), not pretending a counterfactual. */
export function summarizeAgencyChange(points:readonly Scored[]) {
  const boundary=points.findIndex(p=>p.scoreAfter.gamesPlayer+p.scoreAfter.gamesOpponent===1)+1;
  const count=Math.min(boundary,points.length-boundary,4);
  if(count<1)return;
  const before=phaseContactEvidence(points.slice(boundary-count,boundary));
  const after=phaseContactEvidence(points.slice(boundary,boundary+count));
  return before.contacts && after.contacts ? {before,after} : undefined;
}

type RivalActor = 'mia'|'leo';
type TacticalSignal = 'lob'|'short'|'deep'|'glass';
type ActorName = (actor: RivalActor|'mateo'|'alex')=>string;

/** Repeated, observed opponent intent, not a catalogue personality or a predicted stroke.
 * Count distinct rallies as well as contacts: one long exchange cannot create a scouting trend. */
export function scoutPressure(points: readonly Rally[]): {actor:RivalActor; kind:TacticalSignal; contacts:number; rallies:number}|undefined {
  const signals: {actor:RivalActor; kind:TacticalSignal; contacts:number; rallies:number}[] = [];
  for (const actor of ['mia','leo'] as const) for (const kind of ['lob','short','deep','glass'] as const) {
    let contacts=0,rallies=0;
    for(const point of points) {
      const count=point.events.filter(e=>e.kind==='stroke' && e.incoming>0 && e.actor===actor &&
        (kind==='lob'?e.action==='lob':kind==='short'?e.rivalDecision==='front_corner':
          kind==='deep'?e.rivalDecision==='deep_corner':e.offGlass)).length;
      contacts+=count;
      if(count)rallies++;
    }
    if(contacts>=3 && rallies>=2)signals.push({actor,kind,contacts,rallies});
  }
  return signals.sort((a,b)=>b.rallies-a.rallies || b.contacts-a.contacts)[0];
}

export function scoutPressureCopy(signal: ReturnType<typeof scoutPressure>, name:ActorName,t:T) {
  if(!signal)return;
  const player=name(signal.actor);
  const label=signal.kind==='lob'?t('lobs','свечи'):signal.kind==='short'?t('short corners','короткие углы'):
    signal.kind==='deep'?t('deep corners','глубокие углы'):t('glass returns','возвраты от стекла');
  return t(`${player}: ${signal.contacts} ${label} across ${signal.rallies} rallies`,
    `${player}: ${label} — ${signal.contacts}, розыгрышей: ${signal.rallies}`);
}

export function pairContribution(points:readonly Rally[]) {
  let alex=0,mateo=0,cover=0,partnerGlass=0;
  for(const {events} of points) for(const e of events) {
    if(e.kind==='stroke' && e.incoming>0) {
      if(e.actor==='alex')alex++;
      if(e.actor==='mateo'){mateo++;if(e.offGlass)partnerGlass++;}
    }
    if(e.kind==='coverage' && e.cover==='mateo' && e.chaser==='alex')cover++;
  }
  return {alex,mateo,cover,partnerGlass};
}

export function pairContributionCopy(value:ReturnType<typeof pairContribution>|undefined,name:ActorName,t:T) {
  if(!value || !value.mateo)return;
  const partner=name('mateo');
  if(value.partnerGlass>0)return t(`${partner}: ${value.mateo} returns, ${value.partnerGlass} off glass`,
    `${partner}: возвраты — ${value.mateo}, от стекла — ${value.partnerGlass}`);
  return t(`${partner}: ${value.mateo} of ${value.alex+value.mateo} pair returns`,
    `${partner}: ${value.mateo} из ${value.alex+value.mateo} возвратов пары`);
}

/** Deep-corner pressure is an actionable observed alternative to overheads/lobs.
 * Preserve the existing mixed/short/lob reads. Never set a plan automatically. */
export function observedTacticalOption(readout:LiveSetReadout|undefined,active:Style,signal:ReturnType<typeof scoutPressure>) {
  return opponentResponse(readout,active)?.plan ??
    (signal?.kind==='deep' && active!=='defensive' && (readout?.far.lobs??0)<3 && (readout?.far.frontCorners??0)<3 ? 'patient_defense' : undefined);
}
export function deepPressureResponseCopy(signal:ReturnType<typeof scoutPressure>,active:Style,t:T) {
  if(signal?.kind!=='deep' || active==='defensive')return;
  return t('Repeated deep corners: a deeper starting base may shorten the chase. Keep the front court in mind.',
    'Повторные глубокие углы: глубокая стартовая позиция может сократить путь за мячом. Следите за передней зоной.');
}

/** The immediately preceding scored rally with pair contacts, not a favorable historical selection. */
export function precedingContactRally(points:readonly Rally[]) {
  const last=points[points.length-1];
  if(!last)return;
  const evidence=phaseContactEvidence([last]);
  return evidence.contacts?evidence:undefined;
}

type Depth = 'deep'|'short';
type Stroke = Extract<PracticeEvent,{kind:'stroke'}>;
type Point = Extract<PracticeEvent,{kind:'point'}>;
type ResponseFacts = {
  attempts:number; lobs:number; intercepted:number; bouncedDeep:number; bouncedShort:number;
  glassReturns:number; stretched:number; returnErrors:number; comfortable:number;
  unreturned:number; inconclusive:number; pressure:number; pressureRallies:number;
};
type BreakEvidence = Readonly<ResponseFacts>;
export type RivalResponseObservation = Readonly<Record<Depth,BreakEvidence>>;
export type BreakTacticalAdvice =
  | { readonly plan:'balanced'; readonly deep:BreakEvidence; readonly short:BreakEvidence }
  | { readonly plan:'patient_defense'|'net_pressure'; readonly evidence:BreakEvidence };
const halfSideDepth=COURT_WORLD.HALF_L/2;
const emptyResponse = ():ResponseFacts=>({attempts:0,lobs:0,intercepted:0,bouncedDeep:0,bouncedShort:0,
  glassReturns:0,stretched:0,returnErrors:0,comfortable:0,unreturned:0,inconclusive:0,pressure:0,pressureRallies:0});
const nearActor=(actor:Stroke['actor'])=>actor==='alex'||actor==='mateo';
const landingDepth=(z:number):Depth|undefined=>Number.isFinite(z)&&z>=0&&z<=COURT_WORLD.HALF_L+0.04
  ? z>halfSideDepth?'deep':'short' : undefined;

/** Inspect the next actual response to one rival stroke, not its intended
 * target or the final score of an unrelated later exchange. */
function responseTo(events:readonly PracticeEvent[],index:number,shot:Stroke,depth:Depth,out:ResponseFacts):boolean {
  let bounce:Depth|undefined, floors=0, glass=false;
  for(let j=index+1;j<events.length;j++){
    const e=events[j]!;
    if(e.kind==='surface'){
      if(e.team!=='near')break;
      if(e.surface==='floor'){
        floors++;
        if(floors===1){
          bounce=landingDepth(e.z);
          if(!bounce)break;
          if(bounce==='deep')out.bouncedDeep++;else out.bouncedShort++;
        }
      }else if(e.surface==='glass'&&floors===1)glass=true;
      else break; // Illegal or unresolved trajectory, not a proven tactical failure.
    }else if(e.kind==='stroke'){
      if(!nearActor(e.actor)||!(e.incoming>0)||floors>1||!Number.isFinite(e.stretch))break;
      if(!floors)out.intercepted++;
      if(glass&&e.offGlass)out.glassReturns++;
      const stretched=e.stretch>=0.7; // Same existing forced-error reach threshold.
      if(stretched)out.stretched++;
      const next=events.slice(j+1).find(event=>event.kind==='stroke'||event.kind==='point');
      const error=next?.kind==='point'&&next.winner==='far'&&next.terminal?.actor===e.actor&&
        next.terminal.team==='near'&&(next.terminal.kind==='forced_error'||next.terminal.kind==='unforced_error');
      if(error)out.returnErrors++;
      if(!stretched&&!error)out.comfortable++;
      // For an intercepted lob, the high-ball overhead is observable even
      // before a landing. For corner drives use the actual contact zone.
      const reachedZone=bounce??(!floors&&shot.action==='lob'&&(e.action==='smash'||e.action==='bandeja')
        ? 'deep':landingDepth(e.z));
      return reachedZone===depth&&(stretched||Boolean(error));
    }else if(e.kind==='point'){
      if(floors===2&&e.reason==='second_bounce'&&e.winner==='far'&&e.terminal?.kind==='winner'&&
        e.terminal.team==='far'&&e.terminal.actor===shot.actor&&e.terminal.action===shot.action){
        out.unreturned++;
        return bounce===depth;
      }
      break;
    }
  }
  out.inconclusive++;
  return false;
}

/** Shared read-only projection of completed scored rallies. Actual bounce,
 * contact and terminal outcomes are distinct from the chosen shot. Ignore
 * partial tape, count each contact once, and keep a separate rally count. */
export function observeRivalResponses(points:readonly Rally[]):RivalResponseObservation {
  const result={deep:emptyResponse(),short:emptyResponse()};
  for(const {events} of points){
    const endings=events.filter((e):e is Point=>e.kind==='point');
    if(endings.length!==1||events.at(-1)?.kind!=='point'||endings[0]!.reason==='service_fault')continue;
    const pressured={deep:false,short:false};
    for(let i=0;i<events.length;i++){
      const shot=events[i]!;
      if(shot.kind!=='stroke'||!(shot.incoming>0)||nearActor(shot.actor))continue;
      const depth=shot.action==='lob'||shot.rivalDecision==='deep_corner'?'deep':
        shot.rivalDecision==='front_corner'?'short':undefined;
      if(!depth)continue;
      const out=result[depth];
      out.attempts++;
      if(shot.action==='lob')out.lobs++;
      if(responseTo(events,i,shot,depth,out)){out.pressure++;pressured[depth]=true;}
    }
    if(pressured.deep)result.deep.pressureRallies++;
    if(pressured.short)result.short.pressureRallies++;
  }
  return result;
}

/** Optional suggestion, not a causal prediction: require repeated difficult
 * responses across distinct points and at least half of the attempted
 * direction. A comfortable intercept or an illegal/missing reply provides
 * no reason by itself to move the pair. */
export function observedPressureAdvice(observation:RivalResponseObservation,active:Style):BreakTacticalAdvice|undefined {
  const enough=(x:BreakEvidence)=>x.pressure>=3&&x.pressureRallies>=2&&x.pressure*2>=x.attempts;
  const deep=enough(observation.deep)?observation.deep:undefined;
  const short=enough(observation.short)?observation.short:undefined;
  if(deep&&short)return active==='balanced'?undefined:{plan:'balanced',deep,short};
  if(deep&&active!=='defensive')return {plan:'patient_defense',evidence:deep};
  if(short&&active!=='attacking')return {plan:'net_pressure',evidence:short};
}

export function breakTacticalAdvice(points:readonly Rally[],active:Style):BreakTacticalAdvice|undefined {
  return observedPressureAdvice(observeRivalResponses(points),active);
}

export function breakTacticalAdviceCopy(advice:BreakTacticalAdvice|undefined,t:T):string|undefined {
  if(!advice)return;
  if(advice.plan==='balanced')return t(
    `Difficult replies to deep balls in ${advice.deep.pressureRallies} rallies and short balls in ${advice.short.pressureRallies}. Balanced may leave room to adjust either way.`,
    `Трудные ответы: глубокие мячи в ${advice.deep.pressureRallies} розыгр., короткие — в ${advice.short.pressureRallies}. Баланс позволит менять глубину.`);
  const {attempts,pressure,intercepted}=advice.evidence;
  return advice.plan==='patient_defense'?t(
    `${pressure} of ${attempts} deep/lob attempts drew difficult replies or no return (${intercepted} met before bounce). A deeper base may help.`,
    `На ${pressure} из ${attempts} глубоких мячей и свечей ответить было трудно или не удалось (${intercepted} приняты до отскока). Можно попробовать оборону.`):t(
    `${pressure} of ${attempts} short-ball attempts drew difficult replies or no return (${intercepted} met before bounce). A closer base may help.`,
    `На ${pressure} из ${attempts} попыток укоротить ответить было трудно или не удалось (${intercepted} приняты до отскока). Можно попробовать давление у сетки.`);
}

/** Compact facts for preparation when the evidence is insufficient for a
 * directional suggestion. Do not imply a pre-bounce reply actually landed. */
export function responseObservationCopy(observation:RivalResponseObservation,t:T):string|undefined{
  const depth=observation.deep.attempts>=observation.short.attempts?'deep':'short';
  const {attempts,pressure,intercepted}=observation[depth];
  if(!attempts)return;
  return depth==='deep'?t(
    `Deep/lob attempts: ${attempts} · before bounce: ${intercepted} · difficult or missed: ${pressure}.`,
    `Попытки глубоких ударов и свечей: ${attempts} · до отскока: ${intercepted} · трудные или без ответа: ${pressure}.`):t(
    `Short-ball attempts: ${attempts} · before bounce: ${intercepted} · difficult or missed: ${pressure}.`,
    `Попытки укоротить: ${attempts} · до отскока: ${intercepted} · трудные или без ответа: ${pressure}.`);
}

/** A factual, played return after a tactical decision. Never include the serve
 * or infer a stroke from a profile, recommendation or point winner. */
export function firstPlayedPairReply(events: readonly PracticeEvent[]) {
  for(const e of events) if(e.kind==='stroke'&&e.incoming>0&&(e.actor==='alex'||e.actor==='mateo'))return {actor:e.actor,action:e.action};
}
export function pairReplyCopy(reply:NonNullable<ReturnType<typeof firstPlayedPairReply>>,name:ActorName,t:T):string {
  const action=(()=>{
    switch(reply.action){
      case 'lob':return t('lob','свеча');
      case 'forehand':return t('forehand','форхенд');
      case 'backhand':return t('backhand','бэкхенд');
      case 'volley_fh':case 'volley_bh':return t('volley','удар с лёта');
      case 'glass_recover_fh':case 'glass_recover_bh':return t('glass return','удар от стекла');
      case 'smash':return t('smash','смэш');
      case 'bandeja':return t('bandeja','бандеха');
      default:return t('return','возврат');
    }
  })();
  return t(`First reply: ${name(reply.actor)} · ${action}`,`Первый ответ: ${name(reply.actor)} · ${action}`);
}
