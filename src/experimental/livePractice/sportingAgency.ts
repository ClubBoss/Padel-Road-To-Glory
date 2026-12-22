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
