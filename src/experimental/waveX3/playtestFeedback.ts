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

/** Use the completed attempt, never the next server shown by LiveSet.next(). */
export function pointFeedback(result: PointResult, terminal: Terminal | undefined, fault: 'fault' | 'double' | undefined,
  names: Names, rival: string, t: T, decisiveGlassReturn = false) {
  const us = names.alex && names.mateo ? `${names.alex} & ${names.mateo}` : t('Your pair', 'Ваша пара');
  const them = rival || t('Opponents', 'Соперники');
  const pair = result.winner === 'near' ? us : them;
  const point = t(`Point · ${pair}`, `Очко · ${pair}`);
  const actor = terminal && near(terminal.actor) === (terminal.team === 'near') ? names[terminal.actor] : undefined;
  if (result.reason === 'service_fault') {
    const server = terminal?.kind === 'service_fault' && terminal.team !== result.winner ? actor : undefined;
    const servingPair = result.winner === 'near' ? them : us;
    if (fault === 'fault') return { title: t('First serve fault', 'Ошибка первой подачи'),
      detail: t(`${server || servingPair} · Second serve`, `${server || servingPair} · Вторая подача`) };
    if (fault === 'double') return { title: point, detail: t(`${server || servingPair} · Double fault`, `${server || servingPair} · Двойная ошибка`) };
    return { title: t('Service fault', 'Ошибка подачи'), detail: '' };
  }
  if (result.reason === 'second_bounce') {
    const bounce = decisiveGlassReturn && terminal?.kind === 'winner' && terminal.team === result.winner
      ? t('Glass return · second bounce', 'Возврат от стекла · второй отскок')
      : t('Second bounce', 'Второй отскок');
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
  return { title: point, detail: error && detail ? `${shot} · ${detail}` : detail };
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
