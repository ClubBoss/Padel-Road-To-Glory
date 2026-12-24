import type {T} from '../waveX2/waveX2Model';
import {archiveModelName} from '../bplus/archiveLabels';
import {MASTERY_ROMAN} from '../bplus/equipmentMastery';
import type {KitView} from './kitView';
import {visualWorldClubStage} from '../visualWorld/visualWorldAssets';
import {personalPlace,rankedPeople,type RankedPerson} from './personalRank';
import './rankedLeagueCard.css';

type ActualStanding=Readonly<{id:string;name:string;points:number;npcSimulated:boolean;authored?:boolean}>;
export type ActualWorldRankView=Readonly<{
  rank:number|null;points:number;bestRank:number|null;cyclesAtOne:number;cycles:number;
  ranking:readonly ActualStanding[];seasonRank:number|null;seasonStandings:readonly ActualStanding[];
  season:number;seasonCycle:number;
  last?:Readonly<{format:'mini'|'cup';ordinal:number;seq:number;placement:string;points:number;tier?:'open'|'regional'|'national'|'world'}>;
  test:true;
}>;
const PLAYER='you';
type Props=Readonly<{view?:ActualWorldRankView;you:string;t:T;kit?:KitView;sharedNote?:boolean;onGear?:(keyboard:boolean)=>void;/** Career World TEST: the list is personal and this is the current partner. */partner?:string}>;

function placementLabel(format:'mini'|'cup',placement:string,t:T,tier?:'open'|'regional'|'national'|'world'):string{
  if(format==='cup'&&tier==='world')return placement==='champion'?t('World Championship winner · TEST','Победитель мирового чемпионата · TEST'):placement==='runner-up'?t('World Championship finalist','Финалист мирового чемпионата'):t('World Championship semifinal','Полуфинал мирового чемпионата');
  if(format==='cup'&&tier==='national')return placement==='champion'?t('National Cup champion','Чемпион национального кубка'):placement==='runner-up'?t('National Cup finalist','Финалист национального кубка'):t('National Cup semifinal','Полуфинал национального кубка');
  if(format==='cup'&&tier==='regional')return placement==='champion'?t('Regional Cup champion','Чемпион регионального кубка'):placement==='runner-up'?t('Regional Cup finalist','Финалист регионального кубка'):t('Regional Cup semifinal','Полуфинал регионального кубка');
  if(format==='cup'){
    if(placement==='champion')return t('Cup champion','Чемпион кубка');
    if(placement==='runner-up')return t('Cup finalist','Финалист кубка');
    if(placement==='semifinal')return t('Cup semifinal','Полуфинал кубка');
  }
  const p=String(placement);
  const place=/^place-([1-3])(-shared)?$/.exec(p);
  if(format==='mini'&&place){const n=Number(place[1]);return t(
    `League · ${place[2]?'shared ':''}${['','1st','2nd','3rd'][n]} place`,
    `Лига · ${place[2]?'разделённое ':''}${n}-е место`);}
  if(p==='first'||p==='1')return t('League · 1st place','Лига · 1-е место');
  if(p==='second'||p==='2')return t('League · 2nd place','Лига · 2-е место');
  if(p==='third'||p==='3')return t('League · 3rd place','Лига · 3-е место');
  return format==='mini'?t('Completed league event','Завершено событие лиги'):t('Completed cup','Завершён кубок');
}

/** Both partners on one shared place, then the next pair after two people. */
function PersonRows({rows,you,partner,t}:{rows:readonly ActualStanding[];you:string;partner:string;t:T}){
  const all=rankedPeople(rows,{id:PLAYER,name:you,partner}),top=all.slice(0,8),own=all.filter(p=>p.you||p.partner);
  const row=(p:RankedPerson)=><tr key={p.key} data-you={p.you}><td>{p.place}</td><th scope="row">{p.name}</th><td>{p.points.toLocaleString('en-US')}</td></tr>;
  return <table className="actual-rank-table">
    <thead><tr><th scope="col">#</th><th scope="col">{t('Player','Игрок')}</th><th scope="col">{t('Points','Очки')}</th></tr></thead>
    <tbody>{top.map(row)}{own.length>0&&!top.some(p=>p.you)&&<><tr aria-hidden="true"><td colSpan={3}>…</td></tr>{own.map(row)}</>}</tbody>
  </table>;
}
function RankRows({rows,rank,you,t,partner}:{rows:readonly ActualStanding[];rank:number|null;you:string;t:T;partner?:string}){
  if(partner!==undefined)return <PersonRows rows={rows} you={you} partner={partner} t={t}/>;
  const top=rows.slice(0,8),own=rows.find(p=>p.id===PLAYER),shown=top.some(p=>p.id===PLAYER);
  const row=(p:ActualStanding,index:number)=><tr key={p.id} data-you={p.id===PLAYER||undefined}>
    <td>{p.id===PLAYER&&rank!==null?rank:index+1}</td>
    <th scope="row">{p.id===PLAYER?you:p.name}{p.id!==PLAYER&&p.npcSimulated&&<small className="actual-rank-npc"> {t('NPC','NPC')}</small>}</th>
    <td>{p.points.toLocaleString('en-US')}</td>
  </tr>;
  return <table className="actual-rank-table">
    <thead><tr><th scope="col">#</th><th scope="col">{t('Pair','Пара')}</th><th scope="col">{t('Points','Очки')}</th></tr></thead>
    <tbody>{top.map((p,i)=>row(p,i))}
      {own&&!shown&&<><tr aria-hidden="true"><td colSpan={3}>…</td></tr>{row(own,rows.indexOf(own))}</>}
    </tbody>
  </table>;
}

/** Actual competition points are supplied by the verified domain. This card never
 * advances a cycle, calculates a result, predicts title/eligibility or grants a reward. */
export function ActualWorldRankCard({view,you,t,kit,onGear,sharedNote=false,partner}:Props){
  const place=(n:number)=>partner===undefined?n:personalPlace(n);
  const ranked=Boolean(view&&view.cycles>0&&view.rank!==null);
  const seasonPoints=view?.seasonStandings.find(p=>p.id===PLAYER)?.points;
  return <section className="x2-card ranked-league-card actual-rank-card" aria-label={t('World standings TEST','Мировая таблица TEST')} data-testid="actual-world-rank">
    <header className="ranked-league-hero actual-rank-hero" style={{backgroundImage:`linear-gradient(115deg,rgba(8,19,35,.97),rgba(8,19,35,.58)),url("${visualWorldClubStage(3)}")`}}>
      <div className="ranked-league-badge">{t('WORLD STANDINGS · TEST','МИРОВАЯ ТАБЛИЦА · TEST')}</div>
      {ranked&&view?<div className="actual-rank-head">
        <div><span>{t('World place','Место в мире')}</span><h3 data-testid="actual-world-placement">#{place(view.rank!)}</h3></div>
        <div className="actual-rank-points"><strong>{view.points.toLocaleString('en-US')}</strong><span>{t('competition points','очков соревнований')}</span></div>
      </div>:<h3 data-testid="actual-world-unranked">{t('Unranked','Без рейтинга')}</h3>}
      {!sharedNote&&<p>{t('Your competition results are played. Other pairs are simulated.','Ваши результаты сыграны. Другие пары моделируются.')}</p>}
      {ranked&&view?.bestRank!==null&&view?.bestRank!==undefined&&<span className="ranked-league-season">{t(`Best place #${place(view.bestRank)}`,`Лучшее место #${place(view.bestRank)}`)}
      {view.cyclesAtOne>0&&t(` · ${view.cyclesAtOne} cycles at #1`,` · циклов на #1: ${view.cyclesAtOne}`)}</span>}
    </header>
    {ranked&&view?<div className="ranked-league-body actual-rank-body">
      <div className="actual-rank-summary">
        <div><small>{t(`Season ${view.season}`,`Сезон ${view.season}`)}</small><strong>{view.seasonRank!==null?`#${place(view.seasonRank)}`:t('Unranked','Без рейтинга')}</strong>{seasonPoints!==undefined&&view.seasonRank!==null&&<small>{seasonPoints} {t('pts','очк.')}</small>}</div>
        <div><small>{t('Completed events','Завершено событий')}</small><strong>{view.cycles}</strong><small>{t(`This season: ${view.seasonCycle}`,`В сезоне: ${view.seasonCycle}`)}</small></div>
      </div>
      {view.last&&<div className="actual-rank-last" data-testid="actual-world-rank-last">
        <span>{t('Last completed competition','Последнее завершённое соревнование')}</span>
        <strong>{placementLabel(view.last.format,view.last.placement,t,view.last.tier)}</strong>
        <span>{t(`+${view.last.points} competition points`,`+${view.last.points} очков соревнований`)}</span>
      </div>}
      <p className="actual-rank-next">{sharedNote?t('Next: complete another World League event or eligible Knockout Cup.','Дальше: завершите новое событие Мировой лиги или доступный кубок.'):t('Next: complete another World League event or eligible Knockout Cup. Rank gives no extra reward or automatic entry.','Дальше: завершите новое событие Мировой лиги или доступный кубок. Рейтинг не даёт наград или автоматического допуска.')}</p>
      {kit&&(kit.next||kit.bench.length>0)&&<div className="actual-rank-last" data-testid="ranked-kit-next">
        {kit.next&&<><span>{t('Next equipped upgrade','Следующее усиление экипировки')}</span><strong>{archiveModelName(t,kit.next.id,true)} · {MASTERY_ROMAN[kit.next.level-1]} → {MASTERY_ROMAN[kit.next.level]}</strong><span>{t(kit.next.toNext===1?'1 matching duplicate':`${kit.next.toNext} matching duplicates`,`Одинаковых дубликатов ещё: ${kit.next.toNext}`)} · {t('Chest drops are random','Содержимое сундуков случайно')}</span></>}
        {kit.bench.length>0&&<span>{t('Upgraded stored gear','Улучшенная экипировка в запасе')}: {archiveModelName(t,kit.bench[0]!.id,true)} · {MASTERY_ROMAN[kit.bench[0]!.level-1]}</span>}
        {onGear&&<button type="button" className="x2-btn is-quiet" data-testid="ranked-kit-review" onClick={e=>onGear(e.detail===0)}>{t('Review gear','Сравнить экипировку')}</button>}
      </div>}

    </div>:<div className="ranked-league-body">
      <p className="ranked-league-intro">{t('Complete a playable World League event to enter the standings. Only completed competitions earn points.','Завершите игровое событие Мировой лиги, чтобы попасть в таблицу. Очки начисляются только за завершённые соревнования.')}</p>
      <p className="actual-rank-next">{t('Win at least one real Live set in a completed league event to qualify for the Knockout Cup.','Выиграйте хотя бы один реальный сет Live в завершённом событии лиги для допуска в кубок.')}</p>
    </div>}
    {ranked&&view&&<details className="ranked-league-history" data-testid="actual-world-rank-details">
      <summary>{t('Rolling world & season standings','Мировая таблица и таблица сезона')}</summary>
      <h4>{t('World standings','Мировая таблица')}</h4>
      <RankRows rows={view.ranking} rank={view.rank} you={you} t={t} partner={partner}/>
      <h4>{t(`Season ${view.season}`,`Сезон ${view.season}`)}</h4>
      {view.seasonRank!==null?<RankRows rows={view.seasonStandings} rank={view.seasonRank} you={you} t={t} partner={partner}/>:<p className="x2-small">{t('No completed event this season yet.','В этом сезоне пока нет завершённых событий.')}</p>}
    </details>}
    {!sharedNote&&<p className="ranked-league-note">{t('Local TEST standings. Not a real-world ranking. No simulated player matches, new rewards or sporting bonuses.','Локальная таблица TEST. Не реальный мировой рейтинг. Без симуляции ваших матчей, новых наград или спортивных бонусов.')}</p>}
  </section>;
}
