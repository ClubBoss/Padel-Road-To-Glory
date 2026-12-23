import { techniqueCourtFeedbackForEvent, type EvidencedTechniqueId } from '../athleteMastery9/techniqueCourtFeedback';
import { ordinaryTechniqueName } from '../talentV03/ordinaryTechniqueCopy';
import type { PointResult } from '../livePractice/ball';
import type { ActorId, PracticeEvent, Terminal } from '../livePractice/simulation';
import { checkRecordShape, type LiveMatchRecord } from '../liveSettlement/record';
import type { T } from '../waveX2/waveX2Model';

type Names = Partial<Record<ActorId, string>>;
const near = (actor: ActorId) => actor === 'alex' || actor === 'mateo';

/** Reuse the live kernel classification and the decisive contact, not a
 * forecast, the score, or conjecture about player intent. */
export function isDecisiveGlassReturn(
  result: PointResult,
  terminal: Terminal | undefined,
  stroke: Extract<PracticeEvent, { kind: 'stroke' }> | undefined,
) {
  return result.reason === 'second_bounce' && terminal?.kind === 'winner' &&
    terminal.team === result.winner && Boolean(stroke?.offGlass && stroke.actor === terminal.actor &&
      (near(stroke.actor) ? 'near' : 'far') === result.winner);
}

export type DecisiveRallyContact = Readonly<{kind:'technique';id:EvidencedTechniqueId}|{kind:'smash'|'lob'|'bandeja'|'volley'|'glass'|'forehand'|'backhand'}>;

/** A useful outcome tells the player which actual racket shot finished the
 * point, not merely the common second-bounce rule. Never label a previous
 * contact after a reply, a serve, an error or a protected match. */
export function decisiveRallyContact(
  result:PointResult,terminal:Terminal|undefined,
  stroke:Extract<PracticeEvent,{kind:'stroke'}>|undefined,
  context:Parameters<typeof techniqueCourtFeedbackForEvent>[1],
):DecisiveRallyContact|undefined {
  if(!context.ordinary || result.reason!=='second_bounce'||terminal?.kind!=='winner'||
      terminal.team!==result.winner||!stroke||stroke.actor!==terminal.actor||stroke.action!==terminal.action||
      (near(stroke.actor)?'near':'far')!==result.winner||!Number.isFinite(stroke.incoming)||stroke.incoming<=0)return;
  return actualContact(stroke,context);
}

/** A direct error is attributed only to the recorded last losing-side strike.
 * A legal bounce followed by a winning out/net event is not that actor's error. */
export function terminalErrorContact(result:PointResult,terminal:Terminal|undefined,
  stroke:Extract<PracticeEvent,{kind:'stroke'}>|undefined,context:Parameters<typeof techniqueCourtFeedbackForEvent>[1]):DecisiveRallyContact|undefined {
  if(!context.ordinary||result.reason==='service_fault'||result.reason==='second_bounce'||
    !terminal||(terminal.kind!=='forced_error'&&terminal.kind!=='unforced_error')||terminal.team===result.winner||
    !stroke||stroke.actor!==terminal.actor||stroke.action!==terminal.action||
    (near(stroke.actor)?'near':'far')!==terminal.team||!Number.isFinite(stroke.incoming)||stroke.incoming<=0)return;
  return actualContact(stroke,context);
}
function actualContact(stroke:Extract<PracticeEvent,{kind:'stroke'}>,context:Parameters<typeof techniqueCourtFeedbackForEvent>[1]):DecisiveRallyContact|undefined {
  const applied=techniqueCourtFeedbackForEvent(stroke,context);
  if(applied)return {kind:'technique',id:applied.id};
  if(stroke.offGlass)return {kind:'glass'};
  if(stroke.action==='smash'||stroke.action==='lob'||stroke.action==='bandeja'||stroke.action==='forehand'||stroke.action==='backhand')return {kind:stroke.action};
  if(stroke.action==='volley_fh'||stroke.action==='volley_bh')return {kind:'volley'};
}
function contactName(contact:DecisiveRallyContact,t:T):string {
  switch(contact.kind){
    case 'technique':return t(ordinaryTechniqueName(contact.id,false),ordinaryTechniqueName(contact.id,true));
    case 'smash':return t('Smash','Смэш');
    case 'lob':return t('Lob','Свеча');
    case 'bandeja':return t('Bandeja','Бандеха');
    case 'volley':return t('Volley','Удар с лёта');
    case 'glass':return t('Glass return','Возврат от стекла');
    case 'forehand':return t('Forehand','Форхенд');
    case 'backhand':return t('Backhand','Бэкхенд');
  }
}

/** Use the completed attempt, never the next server shown by LiveSet.next(). */
export function pointFeedback(result: PointResult, terminal: Terminal | undefined, fault: 'fault' | 'double' | undefined,
  names: Names, rival: string, t: T, decisiveGlassReturn = false, decisive?:DecisiveRallyContact,errorContact?:DecisiveRallyContact) {
  const us = names.alex && names.mateo ? `${names.alex} & ${names.mateo}` : t('Your pair', 'Ваша пара');
  const them = rival || t('Opponents', 'Соперники');
  const pair = result.winner === 'near' ? us : them;
  const point = t(`Point · ${pair}`, `Очко · ${pair}`);
  const actor = terminal && near(terminal.actor) === (terminal.team === 'near') ? names[terminal.actor] : undefined;
  if (result.reason === 'service_fault') {
    const server = terminal?.kind === 'service_fault' && terminal.team !== result.winner ? actor : undefined;
    const servingPair = result.winner === 'near' ? them : us;
    if (result.serviceFence && fault) {
      const fence = t('Fence after the bounce','Мяч попал в ограду после отскока');
      return fault === 'fault'
        ? { title:t('First serve fault','Ошибка первой подачи'), detail:fence + ' · ' + t('Second serve','Вторая подача') }
        : { title:point, detail:fence + ' · ' + t('Double fault','Двойная ошибка') };
    }
    if (fault === 'fault') return { title: t('First serve fault', 'Ошибка первой подачи'),
      detail: t(`${server || servingPair} · Second serve`, `${server || servingPair} · Вторая подача`) };
    if (fault === 'double') return { title: point, detail: t(`${server || servingPair} · Double fault`, `${server || servingPair} · Двойная ошибка`) };
    return { title: t('Service fault', 'Ошибка подачи'), detail: '' };
  }
  if (result.reason === 'second_bounce') {
    const confirmed=terminal?.kind==='winner'&&terminal.team===result.winner;
    const label=confirmed&&decisive ? contactName(decisive,t)
      : confirmed&&decisiveGlassReturn?t('Glass return','Возврат от стекла'):undefined;
    const bounce=label ? label+' · '+t('second bounce','второй отскок') : t('Second bounce','Второй отскок');
    return { title: point, detail: actor && terminal?.kind === 'winner' && terminal.team === result.winner ? `${actor} · ${bounce}` : bounce };
  }
  // A legal bounce can send a winning ball back into the net or out.
  // The terminal classifier alone would call even those shots errors.
  const error = terminal && terminal.team !== result.winner &&
    (terminal.kind === 'forced_error' || terminal.kind === 'unforced_error');
  const shot = actor || (result.winner === 'near' ? them : us);
  let detail = '';
  switch (result.reason) {
    case 'own_floor': detail = t('Landed on own side', 'Мяч на своей стороне'); break;
    case 'direct_wall': detail = t('Wall or fence before bounce', 'В ограждение до отскока'); break;
    case 'own_mesh': detail = t('Hit own fence', 'В своё ограждение'); break;
    case 'net': detail = error ? t('Into the net', 'Удар в сетку') : t('Net contact', 'Касание сетки'); break;
    case 'out': detail = t('Ball out', 'Мяч за кортом'); break;
  }
  return { title: point, detail: error && detail ? [shot,errorContact?contactName(errorContact,t):undefined,detail].filter(Boolean).join(" · ") : detail };
}

/** In a settled, replay-verified record each second attempt follows exactly one missed first serve.
 * Read the schedule directly so a reward render never runs another set simulation. */
export function firstServes(record: LiveMatchRecord) {
  if ('ok' in checkRecordShape(record)) return;
  const ours = { in: 0, total: 0 };
  const theirs = { in: 0, total: 0 };
  for (const { spec } of record.attempts) {
    const pair = near(spec.server) ? ours : theirs;
    if (spec.attempt === 1) { pair.total++; pair.in++; }
    else pair.in--;
  }
  if (ours.total && theirs.total && ours.total + theirs.total === record.outcome.scoredPoints) return { ours, theirs };
}
