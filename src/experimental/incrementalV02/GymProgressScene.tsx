import { Footprints, Monitor, Mountain, Target, Zap, ArrowRight, CheckCircle2, Home } from 'lucide-react';
import { type MouseEvent } from 'react';
import { clipFans, configOf, trackLevel, trackYield, uniqueMilestones, type IncState } from './state';
import { TRACKS, tierCap, yieldAt, trainingBonus, type Track } from './economy';
import { homeEffort, DEVELOPMENT_CAP } from '../v10c/development';
import { EARTH_EFFORT } from '../liveSettlement/candidateCareer';
import type { DeltaState } from '../w19/deltaEngine';

type T = (en:string,ru:string)=>string;
export const ICONS = {power:Zap,agility:Footprints,control:Target,endurance:Mountain,computer:Monitor};
const AXIS = {
  power:['Power','Сила'], agility:['Agility','Ловкость'], control:['Control','Контроль'],
  endurance:['Endurance','Выносливость'], computer:['Computer','Компьютер'],
} as const;

function reviewStation(event:MouseEvent<HTMLButtonElement>,track:Track) {
  const target=event.currentTarget.closest('.inc2')?.querySelector<HTMLElement>(`[data-testid="inc2-track-${track}"]`);
  if(!target) return;
  const details=target.closest('details');
  if(details) details.open=true;
  target.scrollIntoView({block:'nearest',behavior:'instant'});
  if(event.detail===0) target.focus({preventScroll:true});
}

/** The current property's five actual stations. Inspecting never buys anything. */
export function GymProgressScene({inc,t}:{inc:IncState;t:T}) {
  const cap=tierCap(configOf(inc),inc.tier);
  return <div className="inc2-gym-scene" role="group" aria-label={t('Your gym stations','Зоны вашего зала')} data-testid="inc2-gym-scene">
    <p>{t('Inspect a station','Выберите зону')}</p>
    <div className="inc2-gym-stations">
      {TRACKS.map(track=>{
        const level=trackLevel(inc,track), full=inc.local[track]>=cap;
        const art = track === 'computer'
          ? '/assets/career-art/icons/home-camera.webp'
          : `/assets/career-art/gym/${track}-${level >= 100 ? 3 : level >= 50 ? 2 : level >= 10 ? 1 : 0}.webp`;
        return <button key={track} type="button" onClick={e=>reviewStation(e,track)}
          data-testid={`inc2-gym-station-${track}`} data-full={full} data-level={level}
          aria-label={t(`Inspect ${AXIS[track][0]}, level ${level}`,`Открыть: ${AXIS[track][1]}, уровень ${level}`)}>
          <img src={art} alt="" width={28} height={28} loading="lazy" decoding="async" style={{ width: 28, height: 28, objectFit: 'contain' }} /><small>{t(AXIS[track][0],AXIS[track][1])}</small>
          <strong>{t('Lv','Ур.')} {level}</strong>
          <span className="inc2-gym-station-meter" aria-hidden="true"><i style={{width:`${Math.min(100,100*inc.local[track]/cap)}%`}}/></span>
        </button>;
      })}
    </div>
  </div>;
}

/** Acknowledges only the latest persisted gym action. On a purchase the baseline
 * and current output are recomputed from the same current conditions. It is a
 * preview, never a claim of a new rank or a second completed drill. */
export function GymActivityReceipt({inc,state,t,summary,homeName,earthCapped}:{inc:IncState;state:DeltaState;t:T;summary:string;homeName:string;earthCapped?:boolean}) {
  const event=inc.last;
  if(event?.kind==='move' && event.tier===inc.tier && inc.tier>0) {
    return <section className="inc2-gym-receipt" data-testid="inc2-gain" data-gym-activity="move" role="status">
      <Home size={25} aria-hidden="true"/><div><small>{t('Last gym activity','Последнее действие в зале')}</small>
      <strong>{homeName}</strong><span>{summary}</span></div>
    </section>;
  }
  if(event?.kind==='drill') {
    const Icon=ICONS[event.track];
    return <section className="inc2-gym-receipt" data-testid="inc2-gain" data-gym-activity="drill" role="status">
      <Icon size={25} aria-hidden="true"/><div><small>{t('Last completed gym activity','Последнее завершённое занятие')}</small>
      <strong>{t(AXIS[event.track][0],AXIS[event.track][1])}</strong><span>{summary}</span></div>
      <b className="inc2-gym-payoff">+{event.base+event.bonus} {t("effort","усил.") }</b>
    </section>;
  }
  if(event?.kind==='buy' && event.level===trackLevel(inc,event.track) && event.count>0 && event.level>event.count) {
    const track=event.track, Icon=ICONS[track], c=configOf(inc);
    const after=trackYield(inc,track), before=yieldAt(c,event.level-event.count-1)+after-yieldAt(c,event.level-1);
    const capped=track==='endurance'?earthCapped:track!=='computer'&&state.athlete.axes[track]>=DEVELOPMENT_CAP;
    const benefit=(rate:number)=>{
      if(track==='computer') return clipFans(inc,rate,uniqueMilestones(state));
      const base=track==='endurance'?EARTH_EFFORT:homeEffort(state,track);
      return base+trainingBonus(base,rate);
    };
    return <section className="inc2-gym-receipt" data-testid="inc2-gain" data-gym-activity="buy" role="status">
      <Icon size={25} aria-hidden="true"/><div><small>{t('Last trainer upgrade','Последнее улучшение')}</small>
      <strong>{t(AXIS[track][0],AXIS[track][1])} · {t('Lv','Ур.')} {event.level-event.count} → {event.level}</strong><span>{summary}</span></div>
      {!capped && <div className="inc2-gym-benefit" data-testid="inc2-gym-purchase-benefit">
        <span>{track==='computer'?t('Next clip preview · same audience','Следующий ролик · та же аудитория'):t('Next standard drill preview','Следующее обычное занятие')}</span>
        <b>{benefit(before)} <ArrowRight size={12} aria-hidden="true"/> {benefit(after)} {track==='computer'?t('fans','фанатов'):t('effort','усилий')}</b>
      </div>}
      <button type="button" data-testid="inc2-gym-receipt-review" className="x2-btn is-quiet" onClick={e=>reviewStation(e,track)}>
        {t('Inspect upgraded station','Посмотреть улучшение')} <CheckCircle2 size={14} aria-hidden="true"/>
      </button>
    </section>;
  }
  return <p className="inc2-gain" data-testid="inc2-gain" role="status">{summary}</p>;
}
