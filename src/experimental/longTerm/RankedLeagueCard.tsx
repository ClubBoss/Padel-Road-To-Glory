import {usePremiumVisualPilot} from '../premiumVisualPilot/flag';
import {useState} from 'react';
import type {T} from '../waveX2/waveX2Model';
import {d23RivalProfileBrief} from '../livePractice/d23RivalAdapter';
import {resolveX3PairArt} from '../waveX3/waveX3Assets';
import {visualWorldClubStage} from '../visualWorld/visualWorldAssets';
import './rankedLeagueCard.css';
import {RankedEntryActions} from './RankedEntryActions';
import type {RankedEntrySection} from './rankedEntryPreparation';

type Pair = Readonly<{id:string;name:string}>;
export type RankedLeagueStanding = Readonly<{id:string;name:string;played:number;wins:number;losses:number;gamesFor:number;gamesAgainst:number;rank:number}>;
export type RankedLeagueLeg = Readonly<{eventOrdinal:number;legIndex:number;seq:number;matchId:string;rivalId:string;won:boolean;gamesFor:number;gamesAgainst:number;setupDigest:string}>;
export type RankedLeagueView = Readonly<{
  /** Career World: the division that is played now and the wins in it. */ road?:Readonly<{div:0|1|2|3;have:number;need:number}>;/** The two pairs of its next event. */ field?:readonly string[];
  active?: Readonly<{div?:1|2|3;ordinal:number;played:number;next:Pair}>;
  last?: Readonly<{ordinal:number;playerLegs:readonly RankedLeagueLeg[];
    npc:Readonly<{a:Pair;b:Pair;gamesA:number;gamesB:number;winnerId:string;simulated:true}>;
    table:readonly RankedLeagueStanding[]}>;
  careerTable:readonly RankedLeagueStanding[];
  seasonTable:readonly RankedLeagueStanding[];
  season:number;
  seasonEvents:number;
  completedEvents:number;
}>;
type Props = Readonly<{
  view:RankedLeagueView;
  you:string;
  t:T;
  canStart:boolean;
  disabled:boolean;
  resume?:boolean;
  canAbandon?:boolean;
  unavailable?:string;
  sharedNote?:boolean;
  activeLegs?:readonly {rival:string;gamesFor:number;gamesAgainst:number;won:boolean}[];
  onReviewCups?:(keyboard:boolean)=>void;
  onReviewGear?:(keyboard:boolean)=>void;
  onReviewSection?:(section:RankedEntrySection,keyboard:boolean)=>void;
  techniquesAvailable?:boolean;
  onStart:(keyboard:boolean)=>void;
  onPlay:(keyboard:boolean)=>void;
  /** Career World: what the button does from this screen. */ playLabel?:string;
  onAbandon:(keyboard:boolean)=>void;
}>;

export function RankedRivalArt({name}:{name:string}){
  const art=resolveX3PairArt(name,true,true,true,true);
  return art.kind==='busts'?<div className="ranked-league-portraits" aria-hidden="true">
    <img src={art.thumbA} alt="" width="62" height="70" loading="lazy"/>
    <img src={art.thumbB} alt="" width="62" height="70" loading="lazy"/>
  </div>:<span className="ranked-league-crest" aria-hidden="true">{art.initials}</span>;
}

function LeagueTable({rows,you,t}:{rows:readonly RankedLeagueStanding[];you:string;t:T}){
  if(!rows.some(p=>p.played>0))return <p className="x2-small">{t('No completed events yet.','Завершённых событий пока нет.')}</p>;
  return <table className="ranked-league-table">
    <thead><tr><th scope="col">{t('Place / Pair','Место / Пара')}</th>
      <th scope="col" title={t('Matches won–lost','Победы–поражения')}>{t('W–L','В–П')}</th>
      <th scope="col" title={t('Games won–lost','Геймы за–против')}>{t('Games','Геймы')}</th></tr></thead>
    <tbody>{rows.map(row=><tr key={row.id} data-you={row.id==='you'||undefined}>
      <th scope="row"><span className="ranked-league-rank">{row.rank}</span>{row.id==='you'?you:row.name}</th>
      <td>{row.wins}–{row.losses}</td><td>{row.gamesFor}–{row.gamesAgainst}</td>
    </tr>)}</tbody>
  </table>;
}

/** Presentation of verified league state only. The callbacks own all writes and
 * Live admission; this component never predicts results or increments standings. */
export function RankedLeagueCard({view,you,t,canStart,disabled,resume=false,canAbandon=!resume,unavailable,sharedNote=false,activeLegs=[],onStart,onPlay,onAbandon,onReviewCups,onReviewGear,onReviewSection,techniquesAvailable,playLabel}:Props){
  const visualPilot=usePremiumVisualPilot();
  const [confirmOrdinal,setConfirmOrdinal]=useState<number>();
  const active=view.active, last=view.last;
  const confirming=Boolean(active&&confirmOrdinal===active.ordinal);
  const rank=last?.table.find(row=>row.id==='you')?.rank;
  const lastPlayed=last?.playerLegs.length??0;
  const issue=unavailable||(!canStart&&!active?t('Finish the current career activity first.','Сначала завершите текущее занятие карьеры.'):undefined);
  return <section className="x2-card ranked-league-card" data-testid="ranked-league-card" data-ranked-journey={visualPilot || undefined} aria-label={t('World League TEST','Мировая лига TEST')}>
    <div className="ranked-league-hero" style={{backgroundImage:`linear-gradient(110deg,rgba(8,19,35,.97),rgba(8,19,35,.55)),url("${visualWorldClubStage(3)}")`}}>
      <div className="ranked-league-badge">{t('PLAYABLE · TEST','ИГРОВАЯ · TEST')}</div>
      <h3>{t('World League','Мировая лига')}</h3>
      <p>{t(`Season ${view.season} · two real Live sets`,`Сезон ${view.season} · два реальных сета Live`)}</p>
      <span className="ranked-league-season">{t(`${view.seasonEvents} completed this season`,`Завершено за сезон: ${view.seasonEvents}`)}</span>
    </div>

    {active?<div className="ranked-league-body">
      <div className="ranked-league-progress">
        <strong>{t(`Event ${active.ordinal} · set ${active.played+1} of 2`,`Событие ${active.ordinal} · сет ${active.played+1} из 2`)}</strong>
        <div className="ranked-league-segments" aria-label={t(`${active.played} of 2 played`,`Сыграно ${active.played} из 2`)}>
          {[0,1].map(i=><span key={i} data-played={i<active.played||undefined}/>)}
        </div>
      </div>
      {activeLegs.length>0&&<ul className="ranked-league-legs" aria-label={t('Played sets','Сыгранные сеты')}>
        {activeLegs.map((leg,i)=><li key={i}><span>{leg.rival}</span><strong>{leg.gamesFor}–{leg.gamesAgainst}</strong>
          <small data-won={leg.won||undefined}>{leg.won?t('Won','Победа'):t('Lost','Поражение')}</small></li>)}
      </ul>}
      <div className="ranked-league-next" data-testid="ranked-league-next">
        <RankedRivalArt name={active.next.name}/>
        <div className="ranked-league-next-copy">
          <small className="x2-eyebrow">{t('Next opponent','Следующий соперник')}</small>
          <strong>{active.next.name}</strong>
          <span>{d23RivalProfileBrief(active.next.name,t)||t('Balanced all-court play.','Сбалансированная игра по всему корту.')}</span>
        </div>
      </div>
      <button className={`${playLabel?'x2-cta is-block':'x2-btn'} ranked-league-primary`} type="button" data-testid="ranked-league-play" disabled={disabled}
        onClick={event=>onPlay(event.detail===0)}>{resume?t('Resume league set','Продолжить сет лиги'):playLabel??t('Prepare next Live set','Подготовить следующий сет Live')}</button>
      {!confirming?<button className="x2-btn is-quiet ranked-league-secondary" type="button" disabled={disabled||!canAbandon}
        data-testid="ranked-league-abandon" onClick={()=>setConfirmOrdinal(active.ordinal)}>
        {t('Abandon event…','Покинуть событие…')}</button>:<div className="ranked-league-confirm" role="group" aria-label={t('Confirm abandonment','Подтверждение выхода')}>
        <p>{t('Played sets stay in your career. An incomplete event earns no league standing.','Сыгранные сеты останутся в карьере. Незавершённое событие не учитывается в таблице лиги.')}</p>
        <button className="x2-btn is-quiet" type="button" onClick={()=>setConfirmOrdinal(undefined)}>{t('Keep playing','Продолжить игру')}</button>
        <button className="x2-btn is-quiet" data-testid="ranked-league-confirm-abandon" type="button" disabled={disabled||!canAbandon} onClick={event=>{setConfirmOrdinal(undefined);onAbandon(event.detail===0);}}>{t('Abandon event','Покинуть событие')}</button>
      </div>}
      {issue&&<p className="x2-small" role="status">{issue}</p>}
    </div>:<div className="ranked-league-body">
      {last&&rank!==undefined&&lastPlayed===2?<div className="ranked-league-outcome" data-testid="ranked-league-last-result">
        <div><span className="x2-eyebrow">{t(`Event ${last.ordinal} complete`,`Событие ${last.ordinal} завершено`)}</span>
          <strong>{t(`Place ${rank} of ${last.table.length}`,`Место ${rank} из ${last.table.length}`)}</strong></div>
        <span className="ranked-league-outcome-record">{t(`${last.playerLegs.filter(l=>l.won).length}/${lastPlayed} Live wins`,`Побед Live: ${last.playerLegs.filter(l=>l.won).length}/${lastPlayed}`)}</span>
      </div>:<p className="ranked-league-intro">{t('Earn your place against two named pairs. Your sets decide your standing; the third fixture is simulated.', 'Заработайте место в матчах с двумя знакомыми парами. Ваши сеты определяют место; третий матч моделируется.')}</p>}
      {visualPilot&&canStart&&onReviewGear&&<RankedEntryActions id="ranked-league-review" t={t} disabled={disabled}
        techniques={techniquesAvailable} onGear={onReviewGear} onSection={onReviewSection}/>}
      <button className="x2-btn ranked-league-primary" type="button" data-testid="ranked-league-start"
        disabled={disabled||!canStart} onClick={event=>onStart(event.detail===0)}>{last?t('Enter next event','Вступить в следующее событие'):t('Enter league event','Вступить в событие лиги')}</button>
      {visualPilot&&last&&lastPlayed===2&&onReviewCups&&<button type="button" className="x2-btn is-quiet ranked-league-primary" data-testid="ranked-league-review-cups" disabled={disabled} onClick={e=>onReviewCups(e.detail===0)}>{t("Review qualified cups","Доступные кубки")}</button>}
      {issue&&<p className="x2-small" role="status">{issue}</p>}
    </div>}

    {last&&lastPlayed===2&&<div className="ranked-league-body ranked-league-results">
      <h4>{t(`Event ${last.ordinal} standings`,`Таблица события ${last.ordinal}`)}</h4>
      <LeagueTable rows={last.table} you={you} t={t}/>
      <div className="ranked-league-npc" data-testid="ranked-league-npc">
        <span>{t('The other two pairs','Модельный матч двух пар NPC')}</span>
        <strong>{last.npc.a.name} {last.npc.gamesA}–{last.npc.gamesB} {last.npc.b.name}</strong>
        <small>{t('Not a match you played.','Это не сыгранный вами матч.')}</small>
      </div>
    </div>}
    <details className="ranked-league-history">
      <summary>{t(`Season & career standings · ${view.completedEvents} completed`,`Таблицы сезона и карьеры · завершено: ${view.completedEvents}`)}</summary>
      <h4>{t(`Season ${view.season}`,`Сезон ${view.season}`)}</h4>
      <LeagueTable rows={view.seasonTable} you={you} t={t}/>
      <h4>{t('Career standings','Таблица карьеры')}</h4>
      <LeagueTable rows={view.careerTable} you={you} t={t}/>
    </details>
    {!sharedNote&&<p className="ranked-league-note">{t('Separate from simulated world ranking. No new prize or stat bonus.','Отдельно от симуляции мирового рейтинга. Без новых призов и бонусов характеристик.')}</p>}
  </section>;
}
