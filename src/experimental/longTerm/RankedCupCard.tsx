import {useState} from 'react';
import {Trophy} from 'lucide-react';
import type {T} from '../waveX2/waveX2Model';
import {d23RivalProfileBrief} from '../livePractice/d23RivalAdapter';
import {visualWorldClubStage} from '../visualWorld/visualWorldAssets';
import {RankedRivalArt} from './RankedLeagueCard';
import type {RankedNpcResult} from './rankedWorld';
import './rankedLeagueCard.css';

type CupPair = Readonly<{id:string;name:string;club:number;role:'ordinary'|'veteran'}>;
type CupLeg = Readonly<{rivalId:string;won:boolean;gamesFor:number;gamesAgainst:number}>;
type CupTotals = Readonly<{events:number;championships:number;finals:number;actualWins:number;actualLosses:number}>;
export type RankedCupAccess = Readonly<{ready:true;roster:readonly CupPair[];qualifiedBy:unknown;qualifiedOpenBy?:unknown}
  |{ready:false;reason:'mini-win-required'|'ordinary-unavailable'|'veteran-unavailable'|'open-champion-required'|'veteran-roster-required'}>;
export type RankedCupView = Readonly<{
  active?: Readonly<{ordinal:number;tier?:'open'|'regional';roster:readonly CupPair[];playerLegs:readonly CupLeg[];
    next:Readonly<{rivalId:string;rivalName:string;revisitClub?:number}>;
    npcSemi?:RankedNpcResult}>;
  last?: Readonly<{ordinal:number;tier?:'open'|'regional';roster:readonly CupPair[];playerLegs:readonly CupLeg[];
    npcSemi:RankedNpcResult;npcFinal?:RankedNpcResult;winnerId:string;placement:'semifinal'|'runner-up'|'champion'}>;
  career:CupTotals;
  season:CupTotals;
  seasonNumber:number;
  seasonEvents:number;
  abandonedEvents:number;
}>;
type Props=Readonly<{
  view:RankedCupView;access:RankedCupAccess;t:T;you:string;canStart:boolean;disabled:boolean;resume?:boolean;canAbandon?:boolean;unavailable?:string;
  leagueCompleted?:number;regionalAccess?:RankedCupAccess;canStartRegional?:boolean;onStartRegional?:(keyboard:boolean)=>void;onStart:(keyboard:boolean)=>void;onPlay:(keyboard:boolean)=>void;onAbandon:(keyboard:boolean)=>void;
}>;

function accessReason(access:RankedCupAccess,t:T){
  if(access.ready)return undefined;
  switch(access.reason){
    case 'mini-win-required': return t('Complete a World League event with at least one real Live win.','Завершите событие Мировой лиги хотя бы с одной реальной победой Live.');
    case 'ordinary-unavailable': return t('Finish the current career activity before entering.','Перед вступлением завершите текущее занятие карьеры.');
    case 'open-champion-required': return t('Win a completed Open Cup on court to qualify.','Выиграйте завершённый Open Cup на корте для квалификации.');
    case 'veteran-roster-required': return t('Three eligible veteran pairs are required for this Regional Cup.','Для этого регионального кубка нужны три доступные пары ветеранов.');
    case 'veteran-unavailable': return t('A lawful veteran opponent is not available in this career yet.','В этой карьере пока недоступен допустимый соперник-ветеран.');
  }
}
function RealLeg({title,leg,roster,you,t}:{title:string;leg:CupLeg;roster:readonly CupPair[];you:string;t:T}){
  const name=roster.find(p=>p.id===leg.rivalId)?.name??t('Opponent','Соперник');
  return <div className="ranked-cup-match" data-testid="ranked-cup-real-leg">
    <span className="ranked-cup-round">{title} · {t('Played Live','Сыграно Live')}</span>
    <strong>{you} {leg.gamesFor}–{leg.gamesAgainst} {name}</strong>
    <small data-won={leg.won||undefined}>{leg.won?t('Won','Победа'):t('Lost','Поражение')}</small>
  </div>;
}
function NpcLeg({title,match,t}:{title:string;match:RankedNpcResult;t:T}){
  return <div className="ranked-cup-match ranked-cup-npc" data-testid="ranked-cup-npc">
    <span className="ranked-cup-round">{title} · {t('NPC simulation','Симуляция NPC')}</span>
    <strong>{match.a.name} {match.gamesA}–{match.gamesB} {match.b.name}</strong>
    <small>{t('Not a match you played.','Это не сыгранный вами матч.')}</small>
  </div>;
}
function verifiedPlacement(last:RankedCupView['last']){
  if(!last)return;
  const [semi,final]=last.playerLegs;
  if(last.placement==='semifinal'&&last.playerLegs.length===1&&semi&&!semi.won)return 'semifinal';
  if(last.playerLegs.length!==2||!semi?.won||!final)return;
  if(last.placement==='runner-up'&&!final.won)return 'runner-up';
  if(last.placement==='champion'&&final.won&&last.winnerId==='you')return 'champion';
}
function cupName(tier:'open'|'regional'|undefined,t:T){return tier==='regional'?t('Regional Cup','Региональный кубок'):t('Open Cup','Открытый кубок');}
function placementLabel(placement:ReturnType<typeof verifiedPlacement>,t:T,tier?:'open'|'regional'){
  if(tier==='regional')return placement==='champion'?t('Regional Cup champion','Чемпион регионального кубка'):placement==='runner-up'?t('Regional Cup runner-up','Финалист регионального кубка'):t('Regional Cup semifinal','Полуфинал регионального кубка');
  return placement==='champion'?t('Cup champion','Чемпион кубка'):placement==='runner-up'?t('Runner-up','Финалист'):t('Semifinal finish','Выход в полуфинал');
}
function CupTotalsLine({totals,t}:{totals:CupTotals;t:T}){
  return <div className="ranked-cup-totals">
    <span><strong>{totals.events}</strong><small>{t('Cups played','Кубков сыграно')}</small></span>
    <span><strong>{totals.championships>0&&<Trophy size={18} color="var(--x2-gold)" aria-hidden="true"/>} {totals.championships}</strong><small>{t('Titles','Титулов')}</small></span>
    <span><strong>{totals.actualWins}–{totals.actualLosses}</strong><small>{t('Live W–L','В–П Live')}</small></span>
  </div>;
}

/** One player semifinal, an actual final only after victory, NPC matches shown
 * separately. All state/admission/reward decisions remain with the caller. */
export function RankedCupCard({view,access,t,you,canStart,disabled,resume=false,canAbandon=!resume,unavailable,leagueCompleted,regionalAccess,canStartRegional=false,onStartRegional,onStart,onPlay,onAbandon}:Props){
  const [confirmOrdinal,setConfirmOrdinal]=useState<number>();
  const active=view.active,last=view.last;
  const lastPlacement=verifiedPlacement(last);
  const activeFinal=active?.playerLegs.length===1&&active.playerLegs[0]?.won===true;
  const confirming=Boolean(active&&active.ordinal===confirmOrdinal);
  const pendingNpc=active&&!activeFinal?active.roster.filter(pair=>pair.id!==active.next.rivalId):[];
  const cause=unavailable??(active?undefined:accessReason(access,t)??(!canStart?t('Finish the current career activity before entering.','Перед вступлением завершите текущее занятие карьеры.'):undefined));
  return <section className="x2-card ranked-league-card ranked-cup-card" aria-label={t('World Knockout Cup TEST','Мировой кубок на выбывание TEST')} data-testid="ranked-cup-card">
    <div className="ranked-league-hero ranked-cup-hero" style={{backgroundImage:`linear-gradient(110deg,rgba(17,14,32,.97),rgba(17,14,32,.52)),url("${visualWorldClubStage(3)}")`}}>
      <div className="ranked-league-badge">{t('KNOCKOUT · TEST','НА ВЫБЫВАНИЕ · TEST')}</div>
      <h3>{active?.tier==='regional'?t('Regional Knockout Cup','Региональный кубок'):t('World Knockout Cup','Мировой кубок')}</h3>
      <p>{t('Four pairs · one semifinal · win to reach the final','Четыре пары · полуфинал · победа открывает финал')}</p>
      <span className="ranked-league-season">{t(`Cup season ${view.seasonNumber} · ${view.seasonEvents} completed`,`Сезон кубка ${view.seasonNumber} · завершено: ${view.seasonEvents}`)}</span>
    </div>
    {active?<div className="ranked-league-body">
      <div className="ranked-league-progress" data-testid="ranked-cup-round">
        <strong>{active.tier==='regional'?t(`Regional Cup ${active.ordinal} · ${activeFinal?'Final':'Semifinal'}`,`Региональный кубок ${active.ordinal} · ${activeFinal?'финал':'полуфинал'}`):t(`Cup ${active.ordinal} · ${activeFinal?'Final':'Semifinal'}`,`Кубок ${active.ordinal} · ${activeFinal?'финал':'полуфинал'}`)}</strong>
        <div className="ranked-league-segments" aria-hidden="true"><span data-played={activeFinal||undefined}/><span/></div>
      </div>
      <div className="ranked-league-next">
        <RankedRivalArt name={active.next.rivalName}/>
        <div className="ranked-league-next-copy">
          <small className="x2-eyebrow">{activeFinal?t('Final opponent','Соперник в финале'):t('Semifinal opponent','Соперник в полуфинале')}</small>
          <strong>{active.next.rivalName}</strong>
          <span>{d23RivalProfileBrief(active.next.rivalName,t)??t('Balanced all-court play.','Сбалансированная игра по всему корту.')}</span>
        </div>
      </div>
      <button type="button" className="x2-btn ranked-league-primary" data-testid="ranked-cup-play" disabled={disabled}
        onClick={e=>onPlay(e.detail===0)}>{resume?t('Resume cup set','Продолжить сет кубка'):activeFinal?t('Prepare Live final','Подготовить финал Live'):t('Prepare Live semifinal','Подготовить полуфинал Live')}</button>
      {!confirming?<button type="button" className="x2-btn is-quiet ranked-league-secondary" data-testid="ranked-cup-abandon" disabled={disabled||!canAbandon}
        onClick={()=>setConfirmOrdinal(active.ordinal)}>{t('Abandon cup…','Покинуть кубок…')}</button>:
        <div className="ranked-league-confirm" role="group" aria-label={t('Confirm abandonment','Подтверждение выхода')}>
          <p>{t('Played sets stay in your career. Leaving an incomplete cup earns no placement or title.','Сыгранные сеты останутся в карьере. Выход из незавершённого кубка не даёт места или титула.')}</p>
          <button type="button" className="x2-btn is-quiet" onClick={()=>setConfirmOrdinal(undefined)}>{t('Keep playing','Продолжить игру')}</button>
          <button type="button" className="x2-btn is-quiet" data-testid="ranked-cup-confirm-abandon" disabled={disabled||!canAbandon}
            onClick={e=>{setConfirmOrdinal(undefined);onAbandon(e.detail===0);}}>{t('Abandon cup','Покинуть кубок')}</button>
        </div>}
      {cause&&<p className="x2-small" role="status">{cause}</p>}
      <div className="ranked-cup-bracket" aria-label={t('Current bracket','Текущая сетка')}>
        {active.playerLegs[0]&&<RealLeg title={t('Semifinal','Полуфинал')} leg={active.playerLegs[0]} roster={active.roster} you={you} t={t}/>}
        {active.npcSemi?<NpcLeg title={t('Other semifinal','Другой полуфинал')} match={active.npcSemi} t={t}/>:
          <div className="ranked-cup-match ranked-cup-npc"><span className="ranked-cup-round">{t('Other semifinal · NPC fixture','Другой полуфинал · матч NPC')}</span>
            {pendingNpc.length===2&&<strong>{pendingNpc[0]!.name} {t('vs','против')} {pendingNpc[1]!.name}</strong>}
            <small>{t('Result not yet available','Результат пока недоступен')}</small></div>}
        <div className="ranked-cup-final-pending"><span>{t('Final','Финал')}</span><strong>{activeFinal?active.next.rivalName:t('Win your semifinal to qualify','Выиграйте полуфинал для выхода в финал')}</strong></div>
      </div>
    </div>:<div className="ranked-league-body">
      {lastPlacement?<div className="ranked-league-outcome" data-testid="ranked-cup-last-result">
        <div>{lastPlacement==='champion'&&<Trophy size={28} color="var(--x2-gold)" data-testid="ranked-earned-cup-recognition" aria-hidden="true"/>}<span className="x2-eyebrow">{last!.tier==='regional'?t(`Regional Cup ${last!.ordinal} complete`,`Региональный кубок ${last!.ordinal} завершён`):t(`Cup ${last!.ordinal} complete`,`Кубок ${last!.ordinal} завершён`)}</span><strong>{placementLabel(lastPlacement,t,last!.tier)}</strong></div>
        <span className="ranked-league-outcome-record">{t(`${last!.playerLegs.filter(l=>l.won).length}/${last!.playerLegs.length} Live wins`,`Побед Live: ${last!.playerLegs.filter(l=>l.won).length}/${last!.playerLegs.length}`)}</span>
      </div>:<p className="ranked-league-intro">{t('Earn your place through results on court. No automatic title or new prize.', 'Заработайте место результатами на корте. Без автоматического титула или нового приза.')}</p>}
      <div className="ranked-cup-qualification" data-testid="ranked-cup-qualification">
        <strong>{access.ready?t('Qualified through a real league win','Квалификация за реальную победу в лиге'):t('Qualification required','Требуется квалификация')}</strong>
        <span>{access.ready?(typeof access.qualifiedBy==='number'?t(`League event ${access.qualifiedBy} earned your entry.`,`Допуск заработан в событии лиги ${access.qualifiedBy}.`):t('Your completed league result earned entry.','Допуск заработан результатом завершённой лиги.')):accessReason(access,t)}</span>
        {leagueCompleted!==undefined&&<small>{t(`Completed league events: ${leagueCompleted}`,`Завершено событий лиги: ${leagueCompleted}`)}</small>}
      </div>
      {regionalAccess&&<small className="x2-eyebrow ranked-cup-open-label">{cupName(undefined,t)}</small>}
      <button type="button" className="x2-btn ranked-league-primary" data-testid="ranked-cup-start" disabled={disabled||!canStart||!access.ready}
        onClick={e=>onStart(e.detail===0)}>{regionalAccess?t('Enter Open Cup','Вступить в открытый кубок'):lastPlacement?t('Enter next cup','Вступить в следующий кубок'):t('Enter knockout cup','Вступить в кубок')}</button>
      {cause&&access.ready&&<p className="x2-small" role="status">{cause}</p>}
      {regionalAccess&&onStartRegional&&<div className="ranked-cup-regional-entry" data-testid="ranked-regional-entry">
        <strong>{t('Regional Cup','Региональный кубок')}</strong>
        <p>{regionalAccess.ready?t('Unlocked by an actual Open Cup championship. Three eligible veteran pairs await.','Допуск заработан реальной победой в Open Cup. Вас ждут три доступные пары ветеранов.'):accessReason(regionalAccess,t)}</p>
        <button type="button" className="x2-btn is-quiet ranked-league-primary" data-testid="ranked-regional-start" disabled={disabled||!canStartRegional||!regionalAccess.ready} onClick={event=>onStartRegional(event.detail===0)}>{t('Enter Regional Cup','Вступить в региональный кубок')}</button>
      </div>}
    </div>}
    {last&&lastPlacement&&<div className="ranked-league-body ranked-league-results">
      <h4>{last.tier==='regional'?t(`Regional Cup ${last.ordinal} · bracket results`,`Региональный кубок ${last.ordinal} · результаты сетки`):t(`Cup ${last.ordinal} · bracket results`,`Кубок ${last.ordinal} · результаты сетки`)}</h4>
      <div className="ranked-cup-bracket" data-testid="ranked-cup-result-bracket">
        {last.playerLegs[0]&&<RealLeg title={t('Semifinal','Полуфинал')} leg={last.playerLegs[0]} roster={last.roster} you={you} t={t}/>}
        <NpcLeg title={t('Other semifinal','Другой полуфинал')} match={last.npcSemi} t={t}/>
        {last.playerLegs[1]?<RealLeg title={t('Final','Финал')} leg={last.playerLegs[1]} roster={last.roster} you={you} t={t}/>:last.npcFinal&&
          <NpcLeg title={t('Final','Финал')} match={last.npcFinal} t={t}/>}
      </div>
    </div>}
    <details className="ranked-league-history">
      <summary>{t(`Cup season & career · ${view.career.events} completed`,`Сезон и карьера кубка · завершено: ${view.career.events}`)}</summary>
      <h4>{t(`Season ${view.seasonNumber}`,`Сезон ${view.seasonNumber}`)}</h4><CupTotalsLine totals={view.season} t={t}/>
      <h4>{t('Career','Карьера')}</h4><CupTotalsLine totals={view.career} t={t}/>
      {view.abandonedEvents>0&&<p className="x2-small">{t(`Abandoned cups: ${view.abandonedEvents}`,`Покинуто кубков: ${view.abandonedEvents}`)}</p>}
    </details>
    <p className="ranked-league-note">{t('Separate from simulated world rankings and existing Arena Cups. No new reward or stat bonus.','Отдельно от симуляции мирового рейтинга и существующих Кубков Арены. Без новых наград и бонусов характеристик.')}</p>
  </section>;
}
