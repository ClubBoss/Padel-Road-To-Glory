import type { MatchPlan } from '../../core/match/rallyTrace';
import type { LiveSetReadout } from './liveMatchReadout';
import type { PracticeEvent, Style } from './simulation';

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

type BreakEvidence = Readonly<{ contacts:number; rallies:number }>;
export type BreakTacticalAdvice =
  | { readonly plan:'balanced'; readonly deep:BreakEvidence; readonly short:BreakEvidence }
  | { readonly plan:'patient_defense'|'net_pressure'; readonly evidence:BreakEvidence };

/** Optional first-break guidance, derived from actual returns in distinct scored rallies.
 * One contact counts once even if a lob was also a deep-corner decision. Glass
 * returns can describe the rival but don't independently justify moving up. */
export function breakTacticalAdvice(points:readonly Rally[],active:Style):BreakTacticalAdvice|undefined {
  let deepContacts=0,deepRallies=0,shortContacts=0,shortRallies=0;
  for(const {events} of points){
    let deep=0,short=0;
    for(const e of events){
      if(e.kind!=='stroke'||!(e.incoming>0)||(e.actor!=='mia'&&e.actor!=='leo'))continue;
      if(e.action==='lob'||e.rivalDecision==='deep_corner')deep++;
      else if(e.rivalDecision==='front_corner')short++;
    }
    deepContacts+=deep; shortContacts+=short;
    if(deep)deepRallies++;
    if(short)shortRallies++;
  }
  const deep=deepContacts>=3&&deepRallies>=2?{contacts:deepContacts,rallies:deepRallies}:undefined;
  const short=shortContacts>=3&&shortRallies>=2?{contacts:shortContacts,rallies:shortRallies}:undefined;
  if(deep&&short)return active==='balanced'?undefined:{plan:'balanced',deep,short};
  if(deep&&active!=='defensive')return {plan:'patient_defense',evidence:deep};
  if(short&&active!=='attacking')return {plan:'net_pressure',evidence:short};
}

export function breakTacticalAdviceCopy(advice:BreakTacticalAdvice|undefined,t:T):string|undefined {
  if(!advice)return;
  if(advice.plan==='balanced')return t(
    `Deep balls in ${advice.deep.rallies} rallies, short corners in ${advice.short.rallies}. Balanced leaves room to adjust either way.`,
    `Глубокие мячи: ${advice.deep.rallies} розыгр. Короткие углы: ${advice.short.rallies} розыгр. Баланс даёт возможность менять глубину.`);
  const {contacts,rallies}=advice.evidence;
  return advice.plan==='patient_defense'?t(
    `${contacts} deep balls across ${rallies} rallies. A deeper base may help, but leaves more space up front.`,
    `Глубокие мячи: ${contacts}, розыгрышей: ${rallies}. Глубокая позиция может помочь, но у сетки будет больше свободного места.`):t(
    `${contacts} short corners across ${rallies} rallies. A closer base may shorten the run, but leaves more space behind.`,
    `Короткие углы: ${contacts}, розыгрышей: ${rallies}. Позиция ближе к сетке может помочь, но за спиной будет больше свободного места.`);
}
