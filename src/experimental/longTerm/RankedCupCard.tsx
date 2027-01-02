import { alphaTest } from '../careerWorld/alphaTest';
import type { CupProgress } from '../careerReputation/model';
import { arenaCopy } from '../careerWorld/alphaArenaLabels';
import {usePremiumVisualPilot} from '../premiumVisualPilot/flag';
import {VeteranPartnerReadout} from './VeteranPartnerReadout';
import type {PartnerGrowthV1} from './partnerVeteranGrowth';
import {useState} from 'react';
import {Trophy} from 'lucide-react';
import type {DeltaState} from '../w19/deltaEngine';
import {PARTNERS_CATALOG} from '../../content/catalogs/gameCatalog';
import type {T} from '../waveX2/waveX2Model';
import {d23RivalProfileBrief} from '../livePractice/d23RivalAdapter';
import {careerWorldPage} from '../careerWorld/flag';
import {CUP_HOME} from '../careerWorld/grounds';
import {visualWorldClubStage} from '../visualWorld/visualWorldAssets';
import {RankedRivalArt} from './RankedLeagueCard';
import type {RankedNpcResult} from './rankedWorld';
import {premiumSport4Enabled} from './flag';
import './rankedLeagueCard.css';
import {RankedEntryActions} from './RankedEntryActions';
import type {RankedEntrySection} from './rankedEntryPreparation';
import { rivalKey } from '../careerWorld/rivalIdentity';

type CupTier='open'|'regional'|'national'|'world';
export type CupOpponentProfile=Readonly<{rating:number;style:'power'|'agility'|'control';level:'amateur'|'professional'|'national'|'international'|'elite'}>;
type CupPair = Readonly<{id:string;name:string;club:number;role:'ordinary'|'veteran'|'world';worldProfile?:CupOpponentProfile}>;
type CupLeg = Readonly<{rivalId:string;won:boolean;gamesFor:number;gamesAgainst:number}>;
type CupTotals = Readonly<{events:number;championships:number;finals:number;actualWins:number;actualLosses:number}>;
export type RankedCupAccess = Readonly<{ready:true;roster:readonly CupPair[];qualifiedBy:unknown;qualifiedOpenBy?:unknown;rotatingDraw?:1;qualifiedTierBy?:unknown;worldWeek?:number}
  |{ready:false;reason:'mini-win-required'|'rating-required'|'defences-required'|'ordinary-unavailable'|'veteran-unavailable'|'open-champion-required'|'veteran-roster-required'|'regional-champion-required'|'national-champion-required'|'world-roster-required'}>;
export type RankedCupView = Readonly<{
  active?: Readonly<{ordinal:number;tier?:CupTier;roster:readonly CupPair[];playerLegs:readonly CupLeg[];
    next:Readonly<{rivalId:string;rivalName:string;revisitClub?:number;worldProfile?:CupOpponentProfile}>;
    npcSemi?:RankedNpcResult}>;
  last?: Readonly<{ordinal:number;tier?:CupTier;roster:readonly CupPair[];playerLegs:readonly CupLeg[];
    npcSemi:RankedNpcResult;npcFinal?:RankedNpcResult;winnerId:string;placement:'semifinal'|'runner-up'|'champion'}>;
  career:CupTotals;
  season:CupTotals;
  seasonNumber:number;
  seasonEvents:number;
  abandonedEvents:number;
}>;
type Props=Readonly<{
  view:RankedCupView;access:RankedCupAccess;ratingGate?:CupProgress['ratingGate'];ratingJourney?:true;t:T;you:string;canStart:boolean;disabled:boolean;resume?:boolean;canAbandon?:boolean;unavailable?:string;
  veteranReturn?:Readonly<{rival:string;prepare:(keyboard:boolean)=>void}>;
  /** Career World: what the button does from this screen. */ playLabel?:string;
  showTierProgress?:boolean;sharedNote?:boolean;onReviewGear?:(tier:CupTier,keyboard:boolean)=>void;onReviewSection?:(tier:CupTier,section:RankedEntrySection,keyboard:boolean)=>void;techniquesAvailable?:boolean;leagueCompleted?:number;regionalAccess?:RankedCupAccess;canStartRegional?:boolean;onStartRegional?:(keyboard:boolean)=>void;nationalAccess?:RankedCupAccess;canStartNational?:boolean;onStartNational?:(keyboard:boolean)=>void;worldAccess?:RankedCupAccess;canStartWorld?:boolean;onStartWorld?:(keyboard:boolean)=>void;history?:readonly {ordinal:number;tier?:CupTier;legs:readonly CupLeg[]}[];careerState?:Pick<DeltaState,'world'|'athlete'|'rivalIdentityV1'>;partnerForm?:PartnerGrowthV1;onStart:(keyboard:boolean)=>void;onPlay:(keyboard:boolean)=>void;onAbandon:(keyboard:boolean)=>void;
}>;

function accessReason(access:RankedCupAccess,t:T){
  if(access.ready)return undefined;
  switch(access.reason){
    case 'mini-win-required': return t('Complete a World League event with at least one real Live win.','Завершите событие Мировой лиги хотя бы с одной реальной победой Live.');
    case 'rating-required': return t('Reach the required rating to enter.','Reach the required rating to enter.');
    case 'defences-required': return t(arenaCopy('Win more sets for your Crown to enter.'),arenaCopy('Win more sets for your Crown to enter.'));
    case 'ordinary-unavailable': return t('Finish the current career activity before entering.','Перед вступлением завершите текущее занятие карьеры.');
    case 'open-champion-required': return t('Win a completed Open Cup on court to qualify.','Выиграйте завершённый Open Cup на корте для квалификации.');
    case 'veteran-roster-required': return t('Three eligible veteran pairs are required for this Regional Cup.','Для этого регионального кубка нужны три доступные пары ветеранов.');
    case 'regional-champion-required': return t('Win a completed Regional Cup on court to qualify.','Для допуска выиграйте завершённый региональный кубок на корте.');
    case 'national-champion-required': return t('Win a completed National Cup on court to qualify.','Для допуска выиграйте завершённый национальный кубок на корте.');
    case 'world-roster-required': return t('Three eligible pairs in this strength band are not available yet. Continue real competition progression.','Пока нет трёх подходящих пар этого уровня. Продолжайте реальные соревнования.');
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
function cupName(tier:CupTier|undefined,t:T){
  switch(tier){case 'regional':return t('Regional Cup','Региональный кубок');case 'national':return t('National Cup','Национальный кубок');case 'world':return t('World Cup','Мировой чемпионат');default:return t('Open Cup','Открытый кубок');}
}
function tierEvent(tier:CupTier|undefined,ordinal:number,t:T){return tier&&tier!=='open'?`${cupName(tier,t)} ${ordinal}`:t(`Cup ${ordinal}`,`Кубок ${ordinal}`);}
function placementLabel(placement:ReturnType<typeof verifiedPlacement>,t:T,tier?:CupTier){
  if(tier==='world')return placement==='champion'?t(alphaTest()?'World Cup · Crown Champion':'World Cup winner · TEST','Победитель мирового чемпионата · TEST'):placement==='runner-up'?t('World Cup finalist','Финалист мирового чемпионата'):t('World Cup semifinal','Полуфинал мирового чемпионата');
  if(tier==='national')return placement==='champion'?t('National Cup champion','Чемпион национального кубка'):placement==='runner-up'?t('National Cup runner-up','Финалист национального кубка'):t('National Cup semifinal','Полуфинал национального кубка');
  if(tier==='regional')return placement==='champion'?t('Regional Cup champion','Чемпион регионального кубка'):placement==='runner-up'?t('Regional Cup runner-up','Финалист регионального кубка'):t('Regional Cup semifinal','Полуфинал регионального кубка');
  return placement==='champion'?t('Cup champion','Чемпион кубка'):placement==='runner-up'?t('Runner-up','Финалист'):t('Semifinal finish','Выход в полуфинал');
}
function opponentLevel(profile:CupOpponentProfile,t:T){
  const level={amateur:t('Amateur','Любительский'),professional:t('Professional','Профессиональный'),national:t('National','Национальный'),international:t('International','Международный'),elite:t('World elite','Мировая элита')}[profile.level];
  return `${level} · ${t('rating','рейтинг')} ${profile.rating}`;
}
function opponentStyle(profile:CupOpponentProfile,t:T){return profile.style==='power'?t('Power-focused athlete style','Силовой стиль'):profile.style==='agility'?t('Agility-focused athlete style','Ставка на ловкость'):t('Control-focused athlete style','Ставка на контроль');}
function HigherCupEntry({tier,access,canStart,disabled,onStart,t,ratingJourney}:{ratingJourney?:true;tier:'national'|'world';access:RankedCupAccess;canStart:boolean;disabled:boolean;onStart:(keyboard:boolean)=>void;t:T}){
  const name=cupName(tier,t);
  return <div className="ranked-cup-regional-entry ranked-cup-higher-entry" data-tier={tier} data-testid={`ranked-${tier}-entry`}>
    <strong>{name}</strong>
    <p>{access.ready?ratingJourney?'Qualified by the previous cup title and earned rating.':t(`Qualified by an actual ${tier==='national'?'Regional':'National'} Cup championship.`,`Допуск заработан реальной победой в ${tier==='national'?'региональном':'национальном'} кубке.`):accessReason(access,t)}</p>
    {access.ready&&<details className="ranked-cup-roster"><summary>{t('Eligible opponent field','Допущенные соперники')}</summary>
      <ul>{access.roster.map(pair=><li key={pair.id}><strong>{pair.name}</strong>{pair.worldProfile&&<small>{opponentLevel(pair.worldProfile,t)} · {opponentStyle(pair.worldProfile,t)}</small>}</li>)}</ul>
    </details>}
    <button type="button" className="x2-btn is-quiet ranked-league-primary" data-testid={`ranked-${tier}-start`} disabled={disabled||!canStart||!access.ready} onClick={event=>onStart(event.detail===0)}>
      {tier==='national'?t('Enter National Cup','Вступить в национальный кубок'):t('Enter World Cup','Вступить в мировой чемпионат')}
    </button>
  </div>;
}
function EarnedHonors({history,t}:{history:NonNullable<Props['history']>;t:T}){
  const earned=history.filter(event=>event.legs.length===2&&event.legs.every(leg=>leg.won));
  if(!earned.length)return null;
  const tiers:readonly CupTier[]=['open','regional','national','world'];
  const latest=earned.reduce((a,b)=>a.ordinal>b.ordinal?a:b);
  return <div className="ranked-cup-earned-history" data-testid="ranked-cup-earned-history">
    <p><Trophy size={16} color="var(--x2-gold)" aria-hidden="true"/> {t('Latest earned championship','Последний заработанный титул')}: <strong>{tierEvent(latest.tier,latest.ordinal,t)}</strong></p>
    <ul>{tiers.flatMap(tier=>{const n=earned.filter(event=>(event.tier??'open')===tier).length;return n?[<li key={tier} data-tier={tier}><Trophy size={14} aria-hidden="true"/><span>{cupName(tier,t)}</span><strong>{n}</strong></li>]:[];})}</ul>
  </div>;
}
/** Read-only honors: no NPC matches or partially played cups become titles. */
function tierRecord(history:NonNullable<Props['history']>,tier:CupTier){
  const completed=history.filter(event=>(event.tier??'open')===tier&&
    ((event.legs.length===1&&!event.legs[0]?.won)||
      (event.legs.length===2&&event.legs[0]?.won)));
  const latest=completed.reduce<(typeof completed)[number]|undefined>((a,b)=>!a||b.ordinal>a.ordinal?b:a,undefined);
  return {titles:completed.filter(event=>event.legs.length===2&&event.legs[1]?.won).length,
    finals:completed.filter(event=>event.legs.length===2).length,
    latestChampion:latest?.legs.length===2&&latest.legs[1]?.won===true};
}
function TierJourney({history,accesses,t}:{history:NonNullable<Props['history']>;accesses:Readonly<Partial<Record<CupTier,RankedCupAccess>>>;t:T}){
  const tiers:readonly CupTier[]=['open','regional','national','world'];
  return <div className="ranked-tier-journey" data-testid="ranked-tier-journey">
    <strong>{t('Your championship journey','Ваш путь к чемпионству')}</strong>
    <ul>{tiers.map(tier=>{const record=tierRecord(history,tier),access=accesses[tier];
      const state=record.titles?(record.latestChampion?t('Champion · defend your title','Чемпион · защитите титул'):t('Champion · pursue another title','Чемпион · завоюйте новый титул')):
        record.finals?t('Finalist · return for the title','Финалист · вернитесь за титул'):
        access?.ready?t('Qualified · aim for your first title','Допуск · ваш первый титул'):
        t('Qualification required','Требуется квалификация');
      return <li key={tier} data-tier={tier} data-testid={`ranked-tier-${tier}-journey`}><Trophy size={17} color={record.titles?'var(--x2-gold)':'currentColor'} aria-hidden="true"/><div><strong>{cupName(tier,t)}</strong><small>{state}{record.titles>1?t(` · ${record.titles} titles`,` · титулов: ${record.titles}`):''}</small></div></li>;
    })}</ul>
  </div>;
}
export function RelationshipFacts({state,rival,worldId,t}:{state:NonNullable<Props['careerState']>;rival:string;/** World id of a generated cup opponent (rivalIdentity.ts). */worldId?:string;t:T}){
  const record=state.world?.rivals[rivalKey(state,rival,worldId)],partner=PARTNERS_CATALOG[state.athlete.selectedPartnerId],shared=partner&&state.athlete.story.pairHistory?.[partner.id];
  if(!record?.played&&!shared?.played)return null;
  return <div className="ranked-cup-relationships" data-testid="ranked-cup-relationships">
    {record?.played? <span>{t('Career vs this pair','Карьера против этой пары')}: <strong>{record.won}–{record.played-record.won}</strong> {t('W–L','В–П')}</span>:null}
    {shared?.played&&partner?<span>{partner.name} · <strong>{shared.played}</strong> {t('shared sets','совместных сетов')}</span>:null}
  </div>;
}
/** The same facts on the set of an event: the opponent's world id comes from the event that is on. */
export function EventRecord({state,cup,league,t}:{state:NonNullable<Props['careerState']>;cup?:Readonly<{next:Readonly<{rivalName:string;rivalId:string}>}>;league?:Readonly<{next:Readonly<{name:string;id:string}>}>;t:T}){
  const next=cup?{name:cup.next.rivalName,id:cup.next.rivalId}:league&&{name:league.next.name,id:league.next.id};
  return next?<RelationshipFacts state={state} rival={next.name} worldId={next.id} t={t}/>:null;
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
export function RankedCupCard({view,playLabel,access,ratingGate,ratingJourney,t,you,veteranReturn,canStart,disabled,resume=false,canAbandon=!resume,unavailable,leagueCompleted,regionalAccess,canStartRegional=false,onStartRegional,nationalAccess,canStartNational=false,onStartNational,worldAccess,canStartWorld=false,onStartWorld,history,careerState,partnerForm,showTierProgress,sharedNote=false,onStart,onPlay,onAbandon,onReviewGear,onReviewSection,techniquesAvailable}:Props){
  const visualPilot=usePremiumVisualPilot();
  const [confirmOrdinal,setConfirmOrdinal]=useState<number>();
  const active=view.active,last=view.last;
  const prestige=showTierProgress??(typeof location!=='undefined'&&premiumSport4Enabled(new URLSearchParams(location.search)));
  const stakes=prestige&&history&&active?tierRecord(history,active.tier??'open'):undefined;
  const activeProfile=active?.next.worldProfile??active?.roster.find(pair=>pair.id===active.next.rivalId)?.worldProfile;
  const activeTier=active?.tier;
  const heroTone=activeTier==='world'?'rgba(18,14,34,.98),rgba(74,43,13,.55)':activeTier==='national'?'rgba(5,20,37,.98),rgba(13,71,85,.50)':'rgba(17,14,32,.97),rgba(17,14,32,.52)';
  const lastPlacement=verifiedPlacement(last);
  const activeFinal=active?.playerLegs.length===1&&active.playerLegs[0]?.won===true;
  const confirming=Boolean(active&&active.ordinal===confirmOrdinal);
  const pendingNpc=active&&!activeFinal?active.roster.filter(pair=>pair.id!==active.next.rivalId):[];
  const gateAccess=ratingGate?.tier==='open'?access:ratingGate?.tier==='regional'?regionalAccess:ratingGate?.tier==='national'?nationalAccess:worldAccess;
  const gateLine=ratingGate&&gateAccess?.ready===false&&gateAccess.reason==='rating-required'?'Rating '+ratingGate.current+' · Best '+ratingGate.have+'/'+ratingGate.need:undefined;
  const cause=unavailable??(active?undefined:accessReason(access,t)??(!canStart?t('Finish the current career activity before entering.','Перед вступлением завершите текущее занятие карьеры.'):undefined));
  const currentBracket = active ? (
      <div className="ranked-cup-bracket" aria-label={t('Current bracket','Текущая сетка')}>
        {active.playerLegs[0]&&<RealLeg title={t('Semifinal','Полуфинал')} leg={active.playerLegs[0]} roster={active.roster} you={you} t={t}/>}
        {active.npcSemi?<NpcLeg title={t('Other semifinal','Другой полуфинал')} match={active.npcSemi} t={t}/>:
          <div className="ranked-cup-match ranked-cup-npc"><span className="ranked-cup-round">{t('Other semifinal · NPC fixture','Другой полуфинал · матч NPC')}</span>
            {pendingNpc.length===2&&<strong>{pendingNpc[0]!.name} {t('vs','против')} {pendingNpc[1]!.name}</strong>}
            <small>{t('Result not yet available','Результат пока недоступен')}</small></div>}
        <div className="ranked-cup-final-pending"><span>{t('Final','Финал')}</span><strong>{activeFinal?active.next.rivalName:t('Win your semifinal to qualify','Выиграйте полуфинал для выхода в финал')}</strong></div>
      </div>
  ) : null;
  const pastBracket = last&&lastPlacement ? <>
      <h4>{tierEvent(last.tier,last.ordinal,t)} · {t('bracket results','результаты сетки')}</h4>
      <div className="ranked-cup-bracket" data-testid="ranked-cup-result-bracket">
        {last.playerLegs[0]&&<RealLeg title={t('Semifinal','Полуфинал')} leg={last.playerLegs[0]} roster={last.roster} you={you} t={t}/>}
        <NpcLeg title={t('Other semifinal','Другой полуфинал')} match={last.npcSemi} t={t}/>
        {last.playerLegs[1]?<RealLeg title={t('Final','Финал')} leg={last.playerLegs[1]} roster={last.roster} you={you} t={t}/>:last.npcFinal&&
          <NpcLeg title={t('Final','Финал')} match={last.npcFinal} t={t}/>}
      </div>
  </> : null;
  const qualification = (<div className="ranked-cup-qualification" data-testid="ranked-cup-qualification">
        <strong>{access.ready?ratingJourney?'Qualified by earned rating and the Arena title':t('Qualified through a real league win','Квалификация за реальную победу в лиге'):t('Qualification required','Требуется квалификация')}</strong>
        <span>{access.ready?(ratingJourney?'Your qualification is retained. Enter on court when available.':typeof access.qualifiedBy==='number'?access.qualifiedBy===0?t(arenaCopy('Your Crown earned your entry.'),arenaCopy('Your Crown earned your entry.')):t(`League event ${access.qualifiedBy} earned your entry.`,`Допуск заработан в событии лиги ${access.qualifiedBy}.`):t('Your completed league result earned entry.','Допуск заработан результатом завершённой лиги.')):accessReason(access,t)}</span>
        {leagueCompleted!==undefined&&<small>{t(`Completed league events: ${leagueCompleted}`,`Завершено событий лиги: ${leagueCompleted}`)}</small>}
      </div>);
  const openEntry = <>{regionalAccess&&<small className="x2-eyebrow ranked-cup-open-label">{cupName(undefined,t)}</small>}
      <button type="button" className="x2-btn ranked-league-primary" data-testid="ranked-cup-start" disabled={disabled||!canStart||!access.ready}
        onClick={e=>onStart(e.detail===0)}>{regionalAccess?t('Enter Open Cup','Вступить в открытый кубок'):lastPlacement?t('Enter next cup','Вступить в следующий кубок'):t('Enter knockout cup','Вступить в кубок')}</button></>;
  const regionalEntry = regionalAccess&&onStartRegional&&<div className="ranked-cup-regional-entry" data-testid="ranked-regional-entry">
        <strong>{t('Regional Cup','Региональный кубок')}</strong>
        {regionalAccess.ready&&regionalAccess.rotatingDraw===1
          ? (!visualPilot||disabled||!canStartRegional||canStartNational&&nationalAccess?.ready||canStartWorld&&worldAccess?.ready)&&<p>
              {t('Your semifinal: ','Ваш полуфинал: ')}{regionalAccess.roster[0]?.name}<br/>
              <small>{t('Other semifinal: ','Другой полуфинал: ')}{regionalAccess.roster.slice(1).map(p=>p.name).join(' · ')}</small></p>
          : <p>{regionalAccess.ready?ratingJourney?'Qualified by the Open Cup title and earned rating.':t('Unlocked by an actual Open Cup championship. Three eligible veteran pairs await.','Допуск заработан реальной победой в Open Cup. Вас ждут три доступные пары ветеранов.'):accessReason(regionalAccess,t)}</p>}
        <button type="button" className="x2-btn is-quiet ranked-league-primary" data-testid="ranked-regional-start" disabled={disabled||!canStartRegional||!regionalAccess.ready} onClick={event=>onStartRegional(event.detail===0)}>{t('Enter Regional Cup','Вступить в региональный кубок')}</button>
      </div>;
  const nationalEntry = nationalAccess&&onStartNational&&<HigherCupEntry ratingJourney={ratingJourney} tier="national" access={nationalAccess} canStart={canStartNational} disabled={disabled} onStart={onStartNational} t={t}/>;
  const worldEntry = worldAccess&&onStartWorld&&<HigherCupEntry ratingJourney={ratingJourney} tier="world" access={worldAccess} canStart={canStartWorld} disabled={disabled} onStart={onStartWorld} t={t}/>;
  const entries = [
    {id:'world', node:worldEntry, available:canStartWorld&&worldAccess?.ready},
    {id:'national', node:nationalEntry, available:canStartNational&&nationalAccess?.ready},
    {id:'regional', node:regionalEntry, available:canStartRegional&&regionalAccess?.ready},
    {id:'open', node:openEntry, available:canStart&&access.ready},
  ].filter(entry=>entry.node);
  const primaryEntry = !disabled ? entries.find(entry=>entry.available) : undefined;
  const primaryAccess=primaryEntry?.id==='open'?access:primaryEntry?.id==='regional'?regionalAccess:primaryEntry?.id==='national'?nationalAccess:primaryEntry?.id==='world'?worldAccess:undefined;
  const primaryRoster=primaryAccess?.ready?primaryAccess.roster:undefined;
  return <section className="x2-card ranked-league-card ranked-cup-card" aria-label={t('World Knockout Cup TEST','Мировой кубок на выбывание TEST')} data-testid="ranked-cup-card" data-ranked-journey={visualPilot || undefined}>
    <div className="ranked-league-hero ranked-cup-hero" data-tier={activeTier} style={{backgroundImage:`linear-gradient(110deg,${heroTone}),url("${visualWorldClubStage(careerWorldPage()?CUP_HOME[activeTier??'open']:3)}")`}}>
      <div className="ranked-league-badge">{t('KNOCKOUT · TEST','НА ВЫБЫВАНИЕ · TEST')}</div>
      <h3>{active&&prestige?cupName(activeTier,t):activeTier&&activeTier!=='open'?cupName(activeTier,t):t('World Knockout Cup','Мировой кубок')}</h3>
      <p>{t('Four pairs · one semifinal · win to reach the final','Четыре пары · полуфинал · победа открывает финал')}</p>
      <span className="ranked-league-season">{t(`Cup season ${view.seasonNumber} · ${view.seasonEvents} completed`,`Сезон кубка ${view.seasonNumber} · завершено: ${view.seasonEvents}`)}</span>
    </div>
    {gateLine&&!active&&<p className="ranked-tier-stakes" data-testid="ranked-cup-rating-gate">{gateLine}</p>}
    {active?<div className="ranked-league-body">
      <div className="ranked-league-progress" data-testid="ranked-cup-round">
        <strong>{tierEvent(activeTier,active.ordinal,t)} · {activeFinal?t('Final','финал'):t('Semifinal','полуфинал')}</strong>
        <div className="ranked-league-segments" aria-hidden="true"><span data-played={activeFinal||undefined}/><span/></div>
      </div>
      {visualPilot&&activeFinal&&active.playerLegs[0]&&<div className="ranked-cup-semi-earned" data-testid="ranked-cup-semifinal-earned">
        <span>{t('Semifinal won','Полуфинал выигран')}</span>
        <strong>{active.playerLegs[0].gamesFor}–{active.playerLegs[0].gamesAgainst} · {active.roster.find(pair=>pair.id===active.playerLegs[0]?.rivalId)?.name??t('Opponent','Соперник')}</strong>
      </div>}
      {stakes&&<p className="ranked-tier-stakes" data-testid="ranked-tier-stakes">{stakes.latestChampion?t('Your title defense starts on court.','Защита титула решается на корте.'):stakes.titles?t('A chance to add another earned title.','Шанс завоевать новый титул.'):stakes.finals?t('You reached the final before. Fight for your first title.','Вы уже были в финале. Боритесь за первый титул.'):t('Your first title at this level is within reach.','Первый титул этого уровня — ваша цель.')}</p>}
      <div className="ranked-league-next">
        <RankedRivalArt name={active.next.rivalName}/>
        <div className="ranked-league-next-copy">
          <small className="x2-eyebrow">{activeFinal?t('Final opponent','Соперник в финале'):t('Semifinal opponent','Соперник в полуфинале')}</small>
          <strong>{active.next.rivalName}</strong>
          {activeProfile?<><span className="ranked-cup-profile-band" data-testid="ranked-cup-opponent-band">{opponentLevel(activeProfile,t)}</span><span>{opponentStyle(activeProfile,t)}</span></>:<span>{d23RivalProfileBrief(active.next.rivalName,t)??t('Balanced all-court play.','Сбалансированная игра по всему корту.')}</span>}
        </div>
      </div>
      {!visualPilot&&careerState&&<RelationshipFacts state={careerState} rival={active.next.rivalName} worldId={active.next.rivalId} t={t}/>}
      {!visualPilot&&partnerForm&&<VeteranPartnerReadout profile={partnerForm} t={t} frozen={resume}/>}

      <button type="button" className={`${playLabel?'x2-cta is-block':'x2-btn'} ranked-league-primary`} data-testid="ranked-cup-play" disabled={disabled}
        onClick={e=>onPlay(e.detail===0)}>{resume?t('Resume cup set','Продолжить сет кубка'):playLabel??(activeFinal?t('Prepare Live final','Подготовить финал Live'):t('Prepare Live semifinal','Подготовить полуфинал Live'))}</button>
      {visualPilot && (careerState || partnerForm) && <details className="ranked-league-history">
        <summary>{t('Pair and opponent history','История пары и соперников')}</summary>
        {careerState&&<RelationshipFacts state={careerState} rival={active.next.rivalName} worldId={active.next.rivalId} t={t}/>}
        {partnerForm&&<VeteranPartnerReadout profile={partnerForm} t={t} frozen={resume}/>}
      </details>}
      {!confirming?<button type="button" className="x2-btn is-quiet ranked-league-secondary" data-testid="ranked-cup-abandon" disabled={disabled||!canAbandon}
        onClick={()=>setConfirmOrdinal(active.ordinal)}>{t('Abandon cup…','Покинуть кубок…')}</button>:
        <div className="ranked-league-confirm" role="group" aria-label={t('Confirm abandonment','Подтверждение выхода')}>
          <p>{t('Played sets stay in your career. Leaving an incomplete cup earns no placement or title.','Сыгранные сеты останутся в карьере. Выход из незавершённого кубка не даёт места или титула.')}</p>
          <button type="button" className="x2-btn is-quiet" onClick={()=>setConfirmOrdinal(undefined)}>{t('Keep playing','Продолжить игру')}</button>
          <button type="button" className="x2-btn is-quiet" data-testid="ranked-cup-confirm-abandon" disabled={disabled||!canAbandon}
            onClick={e=>{setConfirmOrdinal(undefined);onAbandon(e.detail===0);}}>{t('Abandon cup','Покинуть кубок')}</button>
        </div>}
      {cause&&<p className="x2-small" role="status">{cause}</p>}
      {visualPilot ? <details className="ranked-league-history"><summary>{t('Current bracket','Текущая сетка')}</summary>{currentBracket}</details> : currentBracket}
    </div>:<div className="ranked-league-body">
      {lastPlacement?<div className="ranked-league-outcome" data-testid="ranked-cup-last-result">
        <div>{lastPlacement==='champion'&&<Trophy size={28} color="var(--x2-gold)" data-testid="ranked-earned-cup-recognition" aria-hidden="true"/>}<span className="x2-eyebrow">{tierEvent(last!.tier,last!.ordinal,t)} {t('complete','завершён')}</span><strong>{placementLabel(lastPlacement,t,last!.tier)}</strong></div>
        <span className="ranked-league-outcome-record">{t(`${last!.playerLegs.filter(l=>l.won).length}/${last!.playerLegs.length} Live wins`,`Побед Live: ${last!.playerLegs.filter(l=>l.won).length}/${last!.playerLegs.length}`)}</span>
      </div>:!visualPilot&&<p className="ranked-league-intro">{sharedNote?t('Earn your place through results on court.','Заработайте место результатами на корте.'):t('Earn your place through results on court. No automatic title or new prize.', 'Заработайте место результатами на корте. Без автоматического титула или нового приза.')}</p>}
      {lastPlacement&&lastPlacement!=='champion'&&last?.tier==='regional'&&veteranReturn&&<button type="button" className="x2-btn is-quiet" style={{minHeight:44}} data-testid="ranked-veteran-exhibition" disabled={disabled}
        onClick={e=>veteranReturn.prepare(e.detail===0)}>{t(`Face ${veteranReturn.rival} outside the cup`,`Сыграть с ${veteranReturn.rival} вне кубка`)}</button>}
      {!visualPilot&&prestige&&history&&regionalAccess&&nationalAccess&&worldAccess&&<TierJourney history={history} accesses={{open:access,regional:regionalAccess,national:nationalAccess,world:worldAccess}} t={t}/>}
      {!visualPilot&&qualification}
      {visualPilot ? <div className="ranked-cup-ledger">
        {primaryEntry && <div className="ranked-cup-priority" data-testid="ranked-cup-priority">
          <span className="x2-eyebrow">{t('Ready to enter','Доступно к участию')}</span>
          {primaryRoster&&<div className="ranked-cup-field" data-testid="ranked-cup-preview-field">
            <small>{t('Current eligible field','Допущенные пары сейчас')}</small>
            <ul>{primaryRoster.map((pair,index)=><li key={pair.id} data-semi-rival={index===0||undefined}><small>{index===0?t('Your semifinal','Ваш полуфинал'):t('Other semifinal','Другой полуфинал')}</small><RankedRivalArt name={pair.name}/><strong>{pair.name}</strong></li>)}</ul>
          </div>}
          {primaryRoster&&onReviewGear&&<RankedEntryActions id="ranked-cup-review" t={t} disabled={disabled} techniques={techniquesAvailable}
            onGear={keyboard=>onReviewGear(primaryEntry.id as CupTier,keyboard)} onSection={onReviewSection?(section,keyboard)=>onReviewSection(primaryEntry.id as CupTier,section,keyboard):undefined}/>}
          {primaryEntry.node}
          {primaryRoster&&(primaryEntry.id==='open'||primaryEntry.id==='regional')&&<details className="ranked-cup-roster">
            <summary>{t('Opponent styles','Стили соперников')}</summary>
            <ul>{primaryRoster.map(pair=><li key={pair.id}><strong>{pair.name}</strong><small>{pair.worldProfile?opponentLevel(pair.worldProfile,t)+' · '+opponentStyle(pair.worldProfile,t):d23RivalProfileBrief(pair.name,t)??t('Balanced all-court play.','Сбалансированная игра по всему корту.')}</small></li>)}</ul>
          </details>}
        </div>}
        {!primaryEntry && <p className="x2-small" role="status">{cause ?? t('No cup entry is available now.', 'Сейчас нет доступных кубков.')}</p>}
        <details className="ranked-league-history">
          <summary>{t('Cup options & entry requirements','Кубки и условия допуска')}</summary>
          {entries.filter(entry=>entry.id!==primaryEntry?.id).map(entry=><div key={entry.id}>{entry.node}
            {entry.available&&!disabled&&onReviewGear&&<RankedEntryActions id={`ranked-${entry.id}-review`} t={t} disabled={disabled} techniques={techniquesAvailable}
              onGear={keyboard=>onReviewGear(entry.id as CupTier,keyboard)} onSection={onReviewSection?(section,keyboard)=>onReviewSection(entry.id as CupTier,section,keyboard):undefined}/>}</div>)}
          {qualification}
        </details>
      </div> : <>{openEntry}
        {cause&&access.ready&&<p className="x2-small" role="status">{cause}</p>}
        {regionalEntry}{nationalEntry}{worldEntry}
      </>}
      {visualPilot&&primaryEntry?.id==='open'&&cause&&access.ready&&<p className="x2-small" role="status">{cause}</p>}
    </div>}
    {last&&lastPlacement&&!visualPilot&&<div className="ranked-league-body ranked-league-results">
      {pastBracket}
    </div>}
    <details className="ranked-league-history">
      <summary>{t(`Cup season & career · ${view.career.events} completed`,`Сезон и карьера кубка · завершено: ${view.career.events}`)}</summary>
      {visualPilot&&pastBracket&&<details className="ranked-league-history"><summary>{t('Latest completed bracket','Последняя завершённая сетка')}</summary>{pastBracket}</details>}
      {visualPilot&&prestige&&history&&regionalAccess&&nationalAccess&&worldAccess&&<TierJourney history={history} accesses={{open:access,regional:regionalAccess,national:nationalAccess,world:worldAccess}} t={t}/>}
      <h4>{t(`Season ${view.seasonNumber}`,`Сезон ${view.seasonNumber}`)}</h4><CupTotalsLine totals={view.season} t={t}/>
      <h4>{t('Career','Карьера')}</h4><CupTotalsLine totals={view.career} t={t}/>
      {history&&<EarnedHonors history={history} t={t}/>}
      {view.abandonedEvents>0&&<p className="x2-small">{t(`Abandoned cups: ${view.abandonedEvents}`,`Покинуто кубков: ${view.abandonedEvents}`)}</p>}
    </details>
    {!sharedNote&&<p className="ranked-league-note">{t('Separate from simulated world rankings and existing Arena Cups. No new reward or stat bonus.','Отдельно от симуляции мирового рейтинга и существующих Кубков Арены. Без новых наград и бонусов характеристик.')}</p>}
  </section>;
}
