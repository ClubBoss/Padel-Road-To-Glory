import { arenaCopy } from '../careerWorld/alphaArenaLabels';
import { CLUBS, ELITE_CASE_CAP, usesTitleSeries } from './career';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { canPlayChampion, deltaRival, type DeltaState } from '../w19/deltaEngine';
import { worldRivalProfile } from './rivals';
import { RivalPairPortrait } from '../../ui/components/RivalPairPortrait';
import { careerRivalStyle } from '../w19/playerFeedback';
import './career.css';

type T = (en: string, ru: string) => string;
export function careerGoal(s: DeltaState, t: T): string {
  if (!s.wins) return t('Win your first club set', 'Выиграйте первый клубный сет');
  if (s.cleared === 4) return s.arenaMedals?.length === 3
    ? t('Complete an Arena tour or pursue mastery', 'Пройдите тур Арены или испытание мастерства')
    : t('Win all three Arena cups', 'Завоюйте три кубка Арены');
  const club = CLUBS[s.cleared]!;
  return s.localWins < 2 ? t('Qualify for ', 'Получите допуск: ') + t(club.event[0],club.event[1])
    : (!usesTitleSeries(s)?t('Win ', 'Выиграйте: '):s.world?.series.won===1?t('Win one more set for ', 'Выиграйте ещё один сет: '):t('Win two sets for ', 'Выиграйте два сета: ')) + t(club.event[0],club.event[1]);
}

function ClubBanner({ index }: { index: number }) {
  const club = CLUBS[index]!;
  return <svg className="career-banner" viewBox="0 0 96 56" shapeRendering="crispEdges" aria-hidden="true">
    <path fill="#24333e" d="M0 0h96v56H0z"/>
    <path fill={club.color} opacity=".5" d="M0 8h96v24H0z"/>
    <path fill="#40575d" d="M0 32h96v24H0z"/>
    {index === 0 ? <path fill="#57715a" d="M0 26h12V12h7v11h10v8H0zm69 4V12h13v10h14v9z"/>
      : index === 1 ? <path fill="#354c60" d="M4 5h4v29H4zm22 0h4v29h-4zm36 0h4v29h-4zm22 0h4v29h-4z"/>
      : index === 2 ? <path fill="#bf996e" d="M0 16h24v14H0zm72-7h24v21H72zM5 11h14v5H5zm72-7h14v5H77z"/>
      : <path fill="#7e689b" d="M0 6h96v8H0zm4 11h22v10H4zm66 0h22v10H70z"/>}
    <path fill="#254f62" stroke={club.color} strokeWidth="1.5" d="M25 21h46l16 26H9z"/>
    <path stroke="#e8e0cf" fill="none" d="M48 21v26M17 33h62M15 38h66"/>
    <path stroke="#b8c4bf" strokeWidth="2" d="M12 35h72"/>
    <path fill={club.color} d="M43 5h10v7h-3v3h-4v-3h-3zM45 16h6v2h-6z"/>
  </svg>;
}
export function CareerRoad({state, russian}: {state: DeltaState; russian: boolean}) {
  const t:T=(en,ru)=>russian?ru:en;
  const world=state.world!;
  const club=CLUBS[Math.min(state.cleared,3)]!;
  const last=world.lastSeries;
  const eliteCases = state.archive
    ? state.archive.cases.filter(c => c.kind === 'earned' && c.milestone.startsWith('milestone:elite:')).length
    : state.equipment?.cases.filter(c => c.id.startsWith('milestone:elite:')).length ?? 0;
  return <section className="career-road" data-testid="v10d-road" aria-label={t('Career Road','Путь чемпиона')}>
    <div className="career-road-head">
      <div><span className="career-eyebrow">{t('Career Road','Путь чемпиона')} · {state.cleared}/4</span><h2>{t(club.name[0],club.name[1])}</h2><p>{careerGoal(state,t)}</p></div>
      <ClubBanner index={Math.min(state.cleared,3)}/>
    </div>
    {state.cleared<4 ? <div className="career-score">
      <span>{canPlayChampion(state)?usesTitleSeries(state)?t('Title series · best of three sets','Титульная серия · до двух побед'):t('Title set ready','Матч за титул доступен'):t('Qualification · two club wins','Квалификация · две победы')}</span>
      <strong data-testid="v10d-series">{canPlayChampion(state)?usesTitleSeries(state)?world.series.won+' : '+world.series.lost:t('Play','Играть'):Math.min(2,state.localWins)+'/2'}</strong>
      {last?.seq===state.matchSeq&&last.lost===2&&<p role="status">{t('Series lost. Your invitation remains; try again freely.','Серия проиграна. Допуск сохранён; можно повторить бесплатно.')}</p>}
    </div>:<div className="career-score"><span>{t(arenaCopy('Crown champion · Arena cups'),'Чемпион Короны · Кубки Арены')}</span><strong>{state.arenaMedals?.length??0}/3</strong></div>}
    {world.integrated&&<div className="v10e-road-strip" aria-label={t('Four club milestones','Четыре клуба')}>{CLUBS.map((c,i)=><div key={c.id} data-current={state.cleared===i}><ClubBanner index={i}/><strong>{t(c.name[0],c.name[1])}</strong><span>{state.cleared>i?'✓':state.cleared===i?t('Now','Сейчас'):t('Ahead','Впереди')}</span></div>)}</div>}
    <details>
      <summary>{t('Clubs, rivals and trophies','Клубы, соперники и трофеи')}</summary>
      <ol className="career-route">
        {CLUBS.map((c,i)=>{
          const frontier=FRONTIERS[i]!;
          const done=state.cleared>i, available=state.cleared>=i;
          return <li key={c.id} className="career-stop" data-status={done?'earned':available?'current':'future'}>
            <ClubBanner index={i}/><div className="career-stop-copy">
              <span className="career-eyebrow">{t(c.division[0],c.division[1])} · {done?t('Trophy earned','Трофей получен'):available?t('Current','Текущий'):t('Future','Впереди')}</span>
              <strong>{t(c.name[0],c.name[1])}</strong><p>{t(c.event[0],c.event[1])}</p>{!world.integrated&&<p>{t(c.philosophy[0],c.philosophy[1])}</p>}
              <p>{t('Unlocks: ','Открывает: ')}{state.archive && i === 1 ? t('Academy · Lucas', 'Академия · Лукас') : t(c.unlock[0],c.unlock[1])}
                {state.archive && i < 3 && ' · ' + t('Tier '+(i+2)+' equipment shop', 'Магазин экипировки '+(i+2)+'-го уровня')}</p>
              <details><summary>{t('Rival pairs','Пары соперников')}</summary>
              {[...frontier.ordinaryRivals,frontier.champion].map((r,j)=>{
                const axes=i===0&&j<2?deltaRival({...state,cleared:0,matchSeq:j},false).axes:r.axes;
                const profile=worldRivalProfile(r.name,axes), history=world.rivals[r.name];
                return <div className="career-rival" key={r.name}>
                  <RivalPairPortrait profile={profile} size="sm"/>
                  <div><strong>{r.name}{j===2?' · '+t('Title','Титул'):''}</strong><p>{careerRivalStyle(profile,russian)} · {t('P/A/C','С/Л/К')} {axes.power}/{axes.agility}/{axes.control}</p>
                  <p>{t('Strongest axis: ','Сильнейшая ось: ')}{(['power','agility','control'] as const).filter(a=>axes[a]===Math.max(axes.power,axes.agility,axes.control)).map(a=>a==='power'?t('Power','Сила'):a==='agility'?t('Agility','Ловкость'):t('Control','Контроль')).join(' / ')}</p>
                  {history&&<p>{history.won}/{history.played} {t('sets won','побед в сетах')}</p>}</div>
                </div>;
              })}</details>
            </div>
          </li>;
        })}
      </ol>
      {world.importedSets>0&&<p className="career-note">{t('Earlier trophies and pair history are preserved; rival records begin with this career edition.','Прежние трофеи и история пар сохранены; история соперников ведётся с этой версии.')}</p>}
      <p className="career-note">{t('Elena: “The next club is not a new home. It is a new court.”','Елена: «Следующий клуб — не новый дом, а новый корт».')}</p>
    </details>
    {state.cleared===4&&<p className="career-note" data-testid="v10d-elite-rewards">{world.integrated?t('Earn a case for a full three-cup Elite tour (pilot).','Кейс за полный элитный тур из трёх кубков (пилот).'):t('Experimental earned cases: finish a full Elite tour of three distinct cups.','Экспериментальные кейсы: завершите элитный тур из трёх разных кубков.')} {eliteCases}/{ELITE_CASE_CAP}. {eliteCases===ELITE_CASE_CAP?t('Pilot reward limit reached. Tours remain playable.','Лимит пилота достигнут. Туры доступны.'):t('No calendar or replay rewards.','Без календаря и наград за повтор.')}</p>}
  </section>;
}
