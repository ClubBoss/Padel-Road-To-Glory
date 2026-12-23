import type { PracticeEvent } from './simulation';
import { appliedNetRush, appliedSoftAngle } from './clubhouseLiveCue';

type T = (en: string, ru: string) => string;

export interface PairSportingCounts {
  winners: number;
  lobs: number;
  smashes: number;
  bandejas: number;
  glassReturns: number;
  manualShots: number;
  softAngles: number;
  netRushes: number;
}

export interface RivalSportingCounts {
  winners: number;
  lobs: number;
  smashes: number;
  bandejas: number;
  glassReturns: number;
  pressureLobs: number;
  frontCorners: number;
  deepCorners: number;
}

export interface LiveSetReadout {
  readonly near: Readonly<PairSportingCounts>;
  readonly far: Readonly<RivalSportingCounts>;
}

/** Pure factual aggregation of real observed PracticeEvents across played points. */
export function summarizeLivePoints(points: readonly { readonly events: readonly PracticeEvent[] }[]): LiveSetReadout {
  const near: PairSportingCounts = {
    winners: 0, lobs: 0, smashes: 0, bandejas: 0, glassReturns: 0,
    manualShots: 0, softAngles: 0, netRushes: 0,
  };
  const far: RivalSportingCounts = {
    winners: 0, lobs: 0, smashes: 0, bandejas: 0, glassReturns: 0,
    pressureLobs: 0, frontCorners: 0, deepCorners: 0,
  };
  for (const point of points) {
    for (const event of point.events) {
      if (event.kind === 'point' && event.terminal?.kind === 'winner') {
        if (event.terminal.team === 'near') near.winners += 1;
        else far.winners += 1;
        continue;
      }
      if (event.kind !== 'stroke' || event.incoming <= 0) continue;
      if (event.actor === 'alex' || event.actor === 'mateo') {
        if (event.action === 'lob') near.lobs += 1;
        else if (event.action === 'smash') near.smashes += 1;
        else if (event.action === 'bandeja') near.bandejas += 1;
        if (event.offGlass) near.glassReturns += 1;
        if (event.actor === 'alex' && event.requested) near.manualShots += 1;
        if (appliedSoftAngle(event)) near.softAngles += 1;
        if (appliedNetRush(event)) near.netRushes += 1;
      } else {
        if (event.action === 'lob') far.lobs += 1;
        else if (event.action === 'smash') far.smashes += 1;
        else if (event.action === 'bandeja') far.bandejas += 1;
        if (event.offGlass) far.glassReturns += 1;
        if (event.rivalDecision === 'pressure_lob') far.pressureLobs += 1;
        else if (event.rivalDecision === 'front_corner') far.frontCorners += 1;
        else if (event.rivalDecision === 'deep_corner') far.deepCorners += 1;
      }
    }
  }
  return { near, far };
}

function joinParts(parts: readonly string[]): string {
  return parts.join(' · ');
}

/** Concise factual summary of Game 1 for the once-per-set mid-match changeover. */
export function gameOneChangeoverSummary(readout: LiveSetReadout, rivalName: string, t: T): string | undefined {
  const rivalParts: string[] = [];
  if (readout.far.lobs > 0) rivalParts.push(t(`${readout.far.lobs} lob${readout.far.lobs === 1 ? '' : 's'}`, `свечи: ${readout.far.lobs}`));
  if (readout.far.smashes > 0) rivalParts.push(t(`${readout.far.smashes} smash${readout.far.smashes === 1 ? '' : 'es'}`, `смэши: ${readout.far.smashes}`));
  if (readout.far.bandejas > 0) rivalParts.push(t(`${readout.far.bandejas} bandeja${readout.far.bandejas === 1 ? '' : 's'}`, `бандехи: ${readout.far.bandejas}`));
  if (readout.far.frontCorners > 0) rivalParts.push(t(`${readout.far.frontCorners} short volley${readout.far.frontCorners === 1 ? '' : 's'}`, `короткие с лёта: ${readout.far.frontCorners}`));
  if (readout.far.glassReturns > 0) rivalParts.push(t(`${readout.far.glassReturns} off glass`, `от стекла: ${readout.far.glassReturns}`));
  if (readout.far.winners > 0) rivalParts.push(t(`${readout.far.winners} winner${readout.far.winners === 1 ? '' : 's'}`, `виннеры: ${readout.far.winners}`));

  const ownParts: string[] = [];
  if (readout.near.winners > 0) ownParts.push(t(`${readout.near.winners} winner${readout.near.winners === 1 ? '' : 's'}`, `виннеры: ${readout.near.winners}`));
  if (readout.near.glassReturns > 0) ownParts.push(t(`${readout.near.glassReturns} off glass`, `от стекла: ${readout.near.glassReturns}`));
  if (readout.near.lobs > 0) ownParts.push(t(`${readout.near.lobs} lob${readout.near.lobs === 1 ? '' : 's'}`, `свечи: ${readout.near.lobs}`));

  if (!rivalParts.length && !ownParts.length) return undefined;
  const segments: string[] = [];
  if (rivalParts.length) segments.push(`${rivalName}: ${joinParts(rivalParts.slice(0, 3))}`);
  if (ownParts.length) segments.push(`${t('Your pair', 'Ваша пара')}: ${joinParts(ownParts.slice(0, 2))}`);
  return `${t('Game 1 read', 'Итог 1-го гейма')} — ${segments.join(' | ')}`;
}

/** Concise EN/RU sporting breakdown lines for the post-set replay drawer. */
export function setSportingDebriefLines(readout: LiveSetReadout, rivalName: string, t: T): {
  readonly own: string;
  readonly rival: string;
} | undefined {
  const nearOverheads = readout.near.smashes + readout.near.bandejas;
  const farOverheads = readout.far.smashes + readout.far.bandejas;
  const totalActivity =
    readout.near.winners + readout.near.lobs + nearOverheads + readout.near.glassReturns +
    readout.far.winners + readout.far.lobs + farOverheads + readout.far.glassReturns;
  if (totalActivity === 0) return undefined;

  const ownParts = [
    t(`Winners: ${readout.near.winners}`, `Виннеры: ${readout.near.winners}`),
    ...(nearOverheads > 0 ? [t(`Overheads: ${nearOverheads}`, `Над головой: ${nearOverheads}`)] : []),
    ...(readout.near.lobs > 0 ? [t(`Lobs: ${readout.near.lobs}`, `Свечи: ${readout.near.lobs}`)] : []),
    ...(readout.near.glassReturns > 0 ? [t(`Off glass: ${readout.near.glassReturns}`, `От стекла: ${readout.near.glassReturns}`)] : []),
    ...(readout.near.softAngles > 0 ? [t(`Soft Angle: ${readout.near.softAngles}`, `Мягкий угол: ${readout.near.softAngles}`)] : []),
    ...(readout.near.netRushes > 0 ? [t(`Net Rush: ${readout.near.netRushes}`, `Атака у сетки: ${readout.near.netRushes}`)] : []),
    ...(readout.near.manualShots > 0 ? [t(`Manual shots: ${readout.near.manualShots}`, `Ручные удары: ${readout.near.manualShots}`)] : []),
  ];
  const rivalParts = [
    t(`Winners: ${readout.far.winners}`, `Виннеры: ${readout.far.winners}`),
    ...(farOverheads > 0 ? [t(`Overheads: ${farOverheads}`, `Над головой: ${farOverheads}`)] : []),
    ...(readout.far.lobs > 0 ? [t(`Lobs: ${readout.far.lobs}`, `Свечи: ${readout.far.lobs}`)] : []),
    ...(readout.far.glassReturns > 0 ? [t(`Off glass: ${readout.far.glassReturns}`, `От стекла: ${readout.far.glassReturns}`)] : []),
  ];
  return {
    own: `${t('Your pair', 'Ваша пара')} · ${joinParts(ownParts)}`,
    rival: `${rivalName} · ${joinParts(rivalParts)}`,
  };
}

/** Only the single terminal event of a scored point contributes. Call from a
 * verified Live record, not from partial training rallies or NPC projections. */
export interface LostPointReadout {
  total:number;
  directWall:number;
  net:number;
  service:number;
  otherOwn:number;
  rivalWinner:number;
  other:number;
}
export function summarizeLostPoints(points:readonly {readonly events:readonly PracticeEvent[]}[]):LostPointReadout {
  const result:LostPointReadout={total:0,directWall:0,net:0,service:0,otherOwn:0,rivalWinner:0,other:0};
  for(const point of points){
    const endings=point.events.filter(e=>e.kind==='point');
    if(endings.length!==1)continue;
    const end=endings[0]!;
    if(end.winner!=='far')continue;
    result.total++;
    const terminal=end.terminal;
    if(terminal?.team==='near'&&terminal.kind==='service_fault'&&end.reason==='service_fault')result.service++;
    else if(terminal?.team==='near'&&(terminal.kind==='unforced_error'||terminal.kind==='forced_error')){
      if(end.reason==='direct_wall')result.directWall++;
      else if(end.reason==='net')result.net++;
      else result.otherOwn++;
    }else if(terminal?.team==='far'&&terminal.kind==='winner'&&end.reason==='second_bounce')result.rivalWinner++;
    else result.other++;
  }
  return result;
}

export function pointLossLesson(readout:LostPointReadout,t:T,premiumLesson=false){
  const kinds=['directWall','net','service','otherOwn','rivalWinner','other'] as const;
  const kind=kinds.reduce((best,current)=>readout[current]>readout[best]?current:best,kinds[0] as typeof kinds[number]);
  const n=readout[kind],total=readout.total;
  if(n<2||kind==='other')return;
  const count=t(`${n} of ${total} lost points:`,`${n} из ${total} проигранных очков:`);
  const copy={
    directWall:{fact:premiumLesson?t('your pair hit the opponents’ glass or fence before the first bounce.','ваша пара попала в стекло или ограждение на стороне соперников до первого отскока.'):t('your pair hit the wall or fence before the bounce.','ваша пара попала в стену или ограждение до отскока.'),lesson:t('When taking manual control, aim with more margin inside the court. Review Control and shot placement before your next match.','При переходе на ручное управление прицеливайтесь с запасом до границ корта. Перед следующим матчем уделите внимание контролю и размещению мяча.')},
    net:{fact:t('your pair hit the net.','ваша пара попала в сетку.'),lesson:t('In Manual, allow more clearance rather than forcing a flat shot from a low contact.','В ручном режиме оставляйте запас по высоте и не форсируйте плоский удар с низкого мяча.')},
    service:{fact:t('your pair lost the point on a service fault.','ваша пара проиграла очко из-за ошибки на подаче.'),lesson:premiumLesson?t('The serve is automatic. Take control on a return if you want to play the next rally manually.','Подача автоматическая. Если хотите играть вручную, возьмите управление на приёме.'):t('When serving manually, use a safer target inside the service box.','При ручной подаче выбирайте более надёжную цель внутри квадрата подачи.')},
    otherOwn:{fact:t('your pair lost the point on other shot errors.','ваша пара проиграла очко из-за других ошибок при ударе.'),lesson:t('Review the final point for a concrete example; the errors alone do not tell you which tactic is best.','Разберите последнее очко как пример: сами ошибки не определяют лучшую тактику.')},
    rivalWinner:{fact:t('your opponents hit winners.','соперники сыграли навылет.'),lesson:t('Try leaving more time for a defensive return, then reassess against this pair.','Попробуйте оставлять больше времени на защитный ответ, затем снова оцените игру этой пары.')},
  }[kind];
  return {kind,fact:`${count} ${copy.fact}`,lesson:copy.lesson};
}
