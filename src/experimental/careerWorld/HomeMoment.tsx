import { useEffect, useRef, useState } from 'react';
import { effectLines, HOME_BENEFITS, PROJECTS, type Pair } from '../careerReputation/model';
import { configOf, type IncState } from '../incrementalV02/state';
import { PEAK_HOME_TIERS, PEAK_ROMAN } from '../peakMastery/peakMastery';
import { homeEvolution } from '../waveX2/HomeEvolution';
import { venueName, type T } from '../waveX2/waveX2Model';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { closeSheets } from './Sheet';
import { PROJECT_PLACE, clubStyle, projectArt } from './clubs';

export type Moment = Readonly<{ kind: 'move'; tier: number } | { kind: 'wing'; wing: number } | { kind: 'project'; number: number }>;
type Seen = Readonly<{ tier: number; wings: number; projects: number }>;
const seenOf = (inc: IncState): Seen => ({ tier: inc.tier, wings: inc.legacyWings ?? 0, projects: inc.career?.projects ?? 0 });
/** What was bought between two saved states. Only a real, saved step up counts. */
export function momentBetween(before: Seen, now: Seen): Moment | undefined {
  return now.tier > before.tier ? { kind: 'move', tier: now.tier } : now.wings > before.wings ? { kind: 'wing', wing: now.wings } : now.projects > before.projects ? { kind: 'project', number: now.projects } : undefined;
}

/** The new place itself, full width: the room moved into, the wing opened or the club that has just changed. */
export function MomentCard({ moment, inc, onClose, t, ru }: { moment: Moment; inc: IncState; onClose: () => void; t: T; ru: boolean }) {
  const l = (p: Pair) => p[ru ? 1 : 0], max = configOf(inc).maxTiers;
  const room = (tier: number) => homeEvolution(tier, max, ru, true);
  const home = room(moment.kind === 'move' ? moment.tier : max - 1), old = moment.kind === 'move' ? room(moment.tier - 1) : undefined;
  const project = moment.kind === 'project' ? PROJECTS[moment.number - 1]! : undefined, place = moment.kind === 'project' ? PROJECT_PLACE[moment.number - 1]! : 0;
  const benefit = moment.kind === 'move' ? HOME_BENEFITS[moment.tier] : undefined;
  const title = project ? l(project.title) : moment.kind === 'wing' ? t(`Legacy Wing ${moment.wing}`, `Крыло наследия ${moment.wing}`) : home?.name ?? '';
  const lines: readonly string[] = project ? [t('+3 renown', '+3 к известности'), t('+5% fans per set', '+5% фанатов за сет')]
    : moment.kind === 'wing' ? [t(`Peak ${PEAK_ROMAN[PEAK_HOME_TIERS + moment.wing - 1]} is open`, `Открыт пик ${PEAK_ROMAN[PEAK_HOME_TIERS + moment.wing - 1]}`)]
      : [...(benefit ? effectLines(benefit).map(l).map(x => x.charAt(0).toUpperCase() + x.slice(1)) : []), t(`Home ${(moment as { tier: number }).tier + 1} of ${max}`, `Дом ${(moment as { tier: number }).tier + 1} из ${max}`)];
  return <section className="x2-sheet cw-moment" data-testid="cw-moment" data-kind={moment.kind}>
    {project ? <div className="cw-moment-club" style={clubStyle(place, moment.kind === 'project' ? moment.number - 1 : 0)}><span style={{ backgroundImage: `url("${projectArt(moment.kind === 'project' ? moment.number : 1)}")` }} /></div>
      : <div className="cw-moment-room">{old && <img src={old.plate.src} alt="" decoding="async" />}{home && <img className="cw-moment-new" src={home.plate.src} alt="" decoding="async" />}</div>}
    <small>{project ? venueName(FRONTIERS[place]!.name, ru) : moment.kind === 'wing' ? t('Your estate grows', 'Поместье растёт') : t('Welcome home', 'С новосельем')}</small>
    <h2 id="cw-moment-title">{title}</h2>
    <p>{lines.map(x => <span key={x}>{x}</span>)}</p>
    <button type="button" className="x2-cta is-block" autoFocus data-testid="cw-moment-close" onClick={onClose}>{project ? t('Good', 'Отлично') : t('Look around', 'Осмотреться')}</button>
  </section>;
}

/** Shows an accomplishment once, right after it was bought on Home. A reload never repeats it. */
export function HomeMoment({ inc, t, ru }: { inc: IncState; t: T; ru: boolean }) {
  const now = seenOf(inc), seen = useRef(now), [moment, setMoment] = useState<Moment>();
  const { tier, wings, projects } = now;
  useEffect(() => {
    const next = { tier, wings, projects }, found = momentBetween(seen.current, next);
    seen.current = next;
    // A purchase is made in the Invest sheet, which lies over the whole page: it steps aside, or the new home stays hidden behind it.
    if (found) { closeSheets(); setMoment(found); }
  }, [tier, wings, projects]);
  const close = () => {
    const room = moment?.kind !== 'project'; setMoment(undefined);
    if (room) window.setTimeout(() => document.querySelector('.cw-room')?.scrollIntoView({ block: 'center' }), 0);
  };
  if (!moment) return null;
  return <div className="x2-sheet-backdrop cw-moment-wrap" role="dialog" aria-modal="true" aria-labelledby="cw-moment-title" onKeyDown={e => { if (e.key === 'Escape') close(); if (e.key === 'Tab') e.preventDefault(); }}>
    <MomentCard moment={moment} inc={inc} onClose={close} t={t} ru={ru} /></div>;
}
