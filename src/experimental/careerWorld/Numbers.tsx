import { Footprints, Target, Trophy, Users, Zap } from 'lucide-react';
import type { CSSProperties } from 'react';
import type { RpgState } from '../../lib/legacies/progression';
import { createInitialAthleteState } from '../../core/engine';
import { recordedSets } from '../livingWorld7/worldModel';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import type { DeltaState } from '../w19/deltaEngine';
import type { T } from '../waveX2/waveX2Model';
import { X3PairArt } from '../waveX3/X3PairArt';
import { CourtBars, courtValue } from './CourtEffect';
import { courtForm, formOf, ordinaryAthlete } from './courtNumbers';
import { Versus } from './Visual';
import { titleArt } from './titleStake';
import { visualWorldClubStage } from '../visualWorld/visualWorldAssets';
import { venueName } from '../waveX2/waveX2Model';
import { rivalShown } from './rivalIdentity';

export const NUMBERS_FROM = 5;
/** The pair beaten most and the pair that has won most against us, each only when it is true. */
export function rivalExtremes(state: DeltaState) {
  const rows = Object.keys(state.world?.rivals ?? {}).flatMap(name => { const sets = recordedSets(state, name); return sets ? [{ name: rivalShown(name), ...sets }] : []; });
  const lead = (r: typeof rows[number]) => r.won - r.lost;
  const best = rows.filter(r => lead(r) > 0).sort((a, b) => lead(b) - lead(a))[0], hard = rows.filter(r => lead(r) < 0).sort((a, b) => lead(a) - lead(b))[0];
  return { ...(best ? { best } : {}), ...(hard ? { hard } : {}), met: rows.length, beaten: rows.filter(r => r.won > 0).length };
}
/** The whole career at a glance: sets, pairs, clubs and how far the athlete has come. Saved facts only. */
export function CareerNumbers({ notebook=false,state, rpg, ru, t }: { notebook?:boolean; state: DeltaState; rpg?: RpgState; ru: boolean; t: T }) {
  const played = state.matchSeq, won = state.wins, share = Math.round(won / Math.max(1, played) * 100), pairs = rivalExtremes(state);
  const start = courtForm(createInitialAthleteState(state.athlete.backgroundId, 0, '').axes,0,undefined,undefined,undefined,0,0,state.archive?.rarityPoolV1===7), now = formOf(ordinaryAthlete(state, rpg));
  const rows = (['shot', 'run', 'spread', 'saved'] as const).filter(r => r !== 'saved' || now.saved > start.saved);
  const growth=<div className="cw-court-effect"><h3>{t('First set to today', 'С первого сета до сегодня')}</h3><CourtBars now={start} then={now} rows={rows} ru={ru} label={t('On court at the start and today', 'На корте в начале и сегодня')} /></div>;
  if (notebook && !ru) {
    const cleared=Math.min(state.cleared,FRONTIERS.length), at=Math.max(0,cleared-1);
    const trophy=titleArt(`club-${at}`), club=venueName(FRONTIERS[at]!.name,false);
    return <div className="cw-numbers cn-stats-page">
      <section className="cn-stats-summary cn-career-hall" data-testid="cn-stats-summary">
        <div className="cn-career-trophy" data-testid="cn-career-trophy" data-earned={cleared>0||undefined} style={{backgroundImage:`linear-gradient(90deg,#142a2c33,#122127e8),url("${visualWorldClubStage(at)}")`}}>{trophy?<img src={trophy} alt="" width={112} height={112} decoding="async"/>:<Trophy size={70} aria-hidden="true"/>}<div><small>{cleared?'Club champion':'First title ahead'}</small><strong>{club}</strong><span>{cleared}/{FRONTIERS.length} club titles</span></div></div>
        <ol className="cn-career-title-path" aria-label="Club titles">{FRONTIERS.map((f,i)=><li key={f.name} data-earned={i<cleared||undefined} aria-label={`${venueName(f.name,false)}: ${i<cleared?'earned':'not earned'}`}><img src={titleArt(`club-${i}`)} alt="" width={46} height={46} decoding="async"/><span>{i<cleared?'✓':i===cleared?'Next':i+1}</span></li>)}</ol>
        <header><span><strong>{played} <small>sets played</small></strong></span><b>{played?share+'%':'—'}<small>Win rate</small></b></header>
        <div className="cn-stats-bar" data-played={played>0||undefined} role="img" aria-label={`${won} of ${played} sets won`}><span style={{width:`${share}%`}}/></div>
        <div className="cn-stats-set-split" data-testid="cn-stats-set-split"><strong>{won} wins</strong><span>{played-won} losses</span></div>
        <div className="cn-career-rivals-total"><Users size={19} aria-hidden="true"/><span>Rival pairs beaten</span><b>{pairs.beaten}/{pairs.met}</b></div>
      </section>
      <section className="cn-stats-rivals" data-testid="cn-stats-rivals"><h3>Head-to-head record</h3>
        {!pairs.best&&!pairs.hard?<p className="cn-stats-empty">No leading or trailing head-to-head record yet.</p>:null}
        {[['best',pairs.best,'Best head-to-head'],['hard',pairs.hard,'Toughest rival']].map(row=>{const [id,r,label]=row as [string,typeof pairs.best,string];return r&&<div key={id} className="cw-numbers-pair" data-testid={`cw-numbers-${id}`}><span className="cw-art"><X3PairArt name={r.name}/></span><div><small>{label}</small><strong>{r.name}</strong><Versus won={r.won} lost={r.lost} label={`${r.won} won, ${r.lost} lost`}/></div></div>;})}
      </section>
      <details className="cn-book-fold" data-testid="cn-stats-growth"><summary>Athlete growth</summary><section className="cn-growth-glance" data-testid="cn-stats-growth-glance">
        <header><strong>Athlete development</strong><small>Start vs. current kit</small></header>
        <dl>{([{row:'shot',label:'Drive',unit:'m/s',Icon:Zap},{row:'run',label:'Movement',unit:'m/s',Icon:Footprints},{row:'spread',label:'Accuracy',unit:'cm',Icon:Target}] as const).map(({row,label,unit,Icon})=><div key={row}><dt><Icon size={16} aria-hidden="true"/>{label}</dt><dd><small>{courtValue(row,start[row],false,now[row])}</small><span aria-hidden="true">→</span><b>{courtValue(row,now[row],false,start[row])}</b><small>{unit}</small></dd></div>)}</dl>
        <small>Reference, not match results</small>
      </section>{growth}</details>
    </div>;
  }
  return <div className="cw-numbers">
    <div className="cw-numbers-top">
      <span className="cw-ring" style={{ '--part': `${share}%` } as CSSProperties} role="img" aria-label={t(`${won} of ${played} sets won`, `Выиграно сетов: ${won} из ${played}`)}><b className="x2-num">{share}%</b></span>
      <dl>
        <div><dt>{t('Sets won', 'Победы')}</dt><dd className="x2-num">{won}<small>/{played}</small></dd></div>
        <div><dt>{t('Pairs beaten', 'Пары')}</dt><dd className="x2-num">{pairs.beaten}<small>/{pairs.met}</small></dd></div>
        <div><dt>{t('Clubs', 'Клубы')}</dt><dd className="x2-num">{Math.min(state.cleared, FRONTIERS.length)}<small>/{FRONTIERS.length}</small></dd></div>
      </dl>
    </div>
    {[['best', pairs.best, notebook?'Best head-to-head':t('Beaten most', 'Чаще побеждаете')], ['hard', pairs.hard, t('Toughest', 'Труднее всего')]].map(row => {
      const [id, r, label] = row as [string, typeof pairs.best, string];
      return r && <div key={id} className="cw-numbers-pair" data-testid={`cw-numbers-${id}`}><span className="cw-art"><X3PairArt name={r.name} /></span>
        <div><small>{label}</small><strong>{r.name}</strong><Versus won={r.won} lost={r.lost} label={t(`${r.won} won, ${r.lost} lost`, `Побед ${r.won}, поражений ${r.lost}`)} /></div></div>; })}
    {notebook?<details className="cn-book-fold" data-testid="cn-stats-growth"><summary>Athlete growth</summary>{growth}</details>:growth}
  </div>;
}
