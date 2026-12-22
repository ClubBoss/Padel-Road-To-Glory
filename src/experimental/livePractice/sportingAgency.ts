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
  if (readout.far.lobs>=3 && active!=='defensive')
    return {plan:'patient_defense',kind:'lobs',count:readout.far.lobs} as const;
  if (readout.far.lobs<3 && readout.far.glassReturns>=3 && active!=='attacking')
    return {plan:'net_pressure',kind:'glass',count:readout.far.glassReturns} as const;
}

export function opponentResponseCopy(readout:LiveSetReadout|undefined,active:Style,t:T) {
  const x=opponentResponse(readout,active);
  return x?.kind==='lobs' ? t(
    `They played ${x.count} lobs in Game 1. Defend gives your pair a deeper base to cover them.`,
    `Соперники сыграли ${x.count} свечи в первом гейме. Оборона даёт вашей паре более глубокую позицию для ответа.`,
  ) : x?.kind==='glass' ? t(
    `They made ${x.count} returns off glass in Game 1. Try Net pressure to take more space up front; watch for lobs.`,
    `Соперники вернули мяч от стекла ${x.count} раза в первом гейме. Давление у сетки поможет занять переднюю зону; следите за свечами.`,
  ) : undefined;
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
