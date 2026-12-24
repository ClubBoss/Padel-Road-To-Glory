import {personalPlace} from './personalRank';
import {Trophy,ChevronRight} from 'lucide-react';
import type {T} from '../waveX2/waveX2Model';
import type {ActualWorldRankView} from './ActualWorldRankCard';
import './rankedLeagueCard.css';
import type {RankedEntryTier} from './rankedEntryPreparation';

type Tier=RankedEntryTier;
type Entry=Readonly<{tier:Tier;available:boolean;start: (keyboard:boolean)=>void}>;
const labels:Record<Tier,readonly [string,string]>={league:['World League','Мировая лига'],open:['Open Cup','Открытый кубок'],regional:['Regional Cup','Региональный кубок'],national:['National Cup','Национальный кубок'],world:['World Championship','Мировой чемпионат']};
/** Existing admission callbacks only. Home stays a development hub, with the
 * highest currently playable event directly accessible and full standings on Career. */
export function RankedHomeEntry({view,entries,disabled,onBrowse,onReviewGear,t,personal=false}:{/** Career World TEST: partners share one personal place. */personal?:boolean;view?:ActualWorldRankView;entries:readonly Entry[];disabled:boolean;onBrowse:(keyboard:boolean)=>void;onReviewGear?:(tier:Tier,keyboard:boolean)=>void;t:T}){
 const entry=[...entries].reverse().find(x=>x.available);
 const ranked=view&&view.cycles>0&&view.rank!==null;
 return <section className="x2-card ranked-home-entry" data-testid="ranked-home-entry" aria-label={t('Ranked competitions','Рейтинговые соревнования')}>
   <div className="ranked-home-heading"><Trophy size={18} aria-hidden="true"/><div><strong>{t('Ranked competitions','Рейтинговые соревнования')}</strong><small>{ranked?t(`World #${personal?personalPlace(view.rank!):view.rank} · ${view.cycles} completed`,`Мир №${personal?personalPlace(view.rank!):view.rank} · завершено: ${view.cycles}`):t('Not ranked yet','Пока без рейтинга')}</small></div>
    <button type="button" className="x2-btn is-quiet" data-testid="ranked-home-browse" onClick={e=>onBrowse(e.detail===0)}>{t('All events','Все события')}<ChevronRight size={15} aria-hidden="true"/></button></div>
   {entry&&<button type="button" className="x2-btn ranked-home-primary" data-testid={entry.tier==='league'?'ranked-league-start':entry.tier==='open'?'ranked-cup-start':`ranked-${entry.tier}-start`} disabled={disabled} onClick={e=>entry.start(e.detail===0)}>{t('Enter','Вступить:')} {t(...labels[entry.tier])}</button>}
   {entry&&onReviewGear&&<button type="button" className="x2-btn is-quiet ranked-home-primary" data-testid="ranked-home-review-gear" disabled={disabled}
     onClick={e=>onReviewGear(entry.tier,e.detail===0)}>{t('Review kit before entry','Проверить комплект до вступления')}</button>}
 </section>;
}
