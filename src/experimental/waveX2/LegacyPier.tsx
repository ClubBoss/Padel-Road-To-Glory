import { useState } from 'react';
import { effortGoal } from '../v10c/development';
import { livingStory } from '../livingStory/storyModel';
import { canPlayChampion, type DeltaState } from '../w19/deltaEngine';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import type { MatchChoice } from './waveX2Model';
import './legacyPier.css';

// A story lens on the existing four titles. Never a writer, reward or skill gate.
const stops = [
 ['Tide', 'Прилив', '#75f3dc','M2 14Q7 3 13 9T22 7M3 18Q7 12 12 16T21 15','Control','Контроль'],
 ['Slipstream','Поток','#a1d9ff','M2 12L21 3L12 13L21 10L6 21L10 13Z','Agility','Ловкость'],
 ['Kiln','Горн','#ff9b68','M4 18L8 9L11 12L15 2L20 18L12 22Z','Power','Сила'],
 ['Bedrock','Опора','#e9c683','M2 17L8 6L12 11L16 5L22 17ZM6 21H18','Endurance','Выносливость'],
] as const;
export type TideActions = { onTrain: () => void; onMatch: () => void; trainingActive: boolean; canMatch: boolean; controlBonus?: number; rival?: string;
  onSchoolTrain?: (axis: SchoolAxis) => void; onSchoolMatch?: (choice: MatchChoice) => void; canSchoolMatch?: boolean };
export type SchoolAxis = 'agility' | 'power' | 'endurance';
export function LegacyPier({state,ru,tideActions}:{state:DeltaState;ru:boolean;tideActions?:TideActions}) {
 const [pick,setPick]=useState<number>();
 const [lob,setLob]=useState(false);
 const [flip,setFlip]=useState(false);
 const t=(en:string,r:string)=>ru?r:en;
 const index=pick??Math.min(3,state.cleared);
 const [name,rname,color,,focus,rfocus]=stops[index]!;
 const story=livingStory(state,ru);
 const earned=story.some(chapter=>chapter.id===1);
 const first=index===0;
 const control = state.athlete.axes.control;
 const effort = state.development?.effort.control ?? 0;
 const unlocked = index <= state.cleared;
 const current = index === state.cleared;
 const frontier = FRONTIERS[index]!;
 const champion = current && canPlayChampion(state);
 const rival = champion ? frontier.champion : frontier.ordinaryRivals[0]!;
 const chapter = index < state.cleared ? story.find(entry => entry.id === index+2) : undefined;
 const axis = (['agility','agility','power','endurance'] as const)[index]!;
 const mentors = [null, t('Sofia','София'), t('Lucas','Лукас'), t('Marco','Марко')];
 const exercises = [null, t('Train Agility','Тренировать ловкость'), t('Train Power','Тренировать силу'), t('Develop Endurance','Развить выносливость')];
 const previews = [null,
   t('Read the gap. Call the middle before your partner crosses.', 'Читай свободную зону. Возьми центр, пока партнёр не пересёк площадку.'),
   t('An overhead is earned by position, not by forcing every high ball.', 'Смэш начинается с позиции. Не каждый высокий мяч стоит атаковать.'),
   t('Recover your positions together after sustained pressure.', 'Восстановите позиции вдвоём после затяжного розыгрыша.')
 ];

 return <section className="pier" aria-label={t('Four Legacies','Четыре наследия')}>
   <div className="pier-scene" data-school={index}>
    <svg viewBox="0 0 320 125" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
      <defs><linearGradient id="sunrise" x2="0" y2="1"><stop stopColor="#395086"/><stop offset=".64" stopColor="#ffad79"/><stop offset="1" stopColor="#ffe2a4"/></linearGradient></defs>
      <path fill="url(#sunrise)" d="M0 0H320V125H0Z"/>
      <circle cx="238" cy="55" r="31" fill="#ffe5a6"/>
      <path fill="#6b5477" d="M0 74L130 48L155 63L172 59L210 80L259 67L287 46L320 39V93H0Z"/>
      <path fill="#297c89" d="M0 79H320V125H0Z"/>
      <path stroke="#ffc783" strokeWidth="2" d="M214 83h40m-29 5h18m-35 6h49m-36 7h19m-11 7h35"/>
      <path fill="#102d42" d="M0 76H163L189 125H0ZM285 76H320V125H276Z"/>
      <path fill="none" stroke="#163147" strokeWidth="3" d="M163 91V39L301 21V95M183 88V36M278 92V24M163 68L301 61"/>
      <path fill="#347483" stroke="#f0dbc5" d="M198 76H270L309 125H165ZM180 103H292M234 76V103"/>
      <path stroke="#183450" strokeWidth="6" d="M177 90H293"/>
      <path stroke="#fff" d="M177 87H293"/>
      <path fill="#102231" opacity=".91" d="M0 0H145L185 125H0Z"/>
    </svg>
    <div><small>{t('SCHOOL','ШКОЛА')} 0{index+1}</small><h2 style={{color}}>{ru?rname:name}</h2>
    {ru?rfocus:focus} · {index<state.cleared?'✓':index===state.cleared?t('Now','Сейчас'):t('Later','Позже')}</div>
   </div>
   <div className="pier-route">{stops.map(([en,r,c,path],i)=><button key={en} type="button" aria-pressed={i===index} onClick={()=>setPick(i)} style={{color:c}}>
    <svg width="24" height="24" aria-hidden="true" viewBox="0 0 24 24"><path d={path} stroke="currentColor" strokeWidth="2" fill="none" strokeLinejoin="round"/></svg>{ru?r:en}
   </button>)}</div>
   {!first ? !tideActions?.onSchoolMatch || !unlocked ? <p>{t('Preview', 'Эскиз')} · {previews[index]}</p> :
    <div className="pier-school-panel" data-testid="school-mentor">
      <div className="pier-school-mentor"><strong>{mentors[index]}</strong><span>{previews[index]}</span></div>
      {current && <div className="pier-actions">
        <div className="pier-progress">
          <span>{champion ? t('Title set ready', 'Сет за титул доступен') : t('Wins to title set', 'Победы до сета за титул')}</span><b>{Math.min(2,state.localWins)}/2</b>
        </div>
        {tideActions.onSchoolTrain && <button type="button" data-testid="school-train" onClick={()=>tideActions.onSchoolTrain?.(axis)}>
          {exercises[index]}
        </button>}
        <button type="button" data-testid="school-match" disabled={!tideActions.canSchoolMatch}
          onClick={()=>tideActions.onSchoolMatch?.(champion ? {kind:'title'} : {kind:'ordinary',name:rival.name})}>
          {rival.name}
        </button>
      </div>}
      {chapter && <details key={index} data-testid="school-chapter">
        <summary>{chapter.title}</summary><p>{chapter.text}</p>
      </details>}
    </div> : <>
    <div className="pier-note">
      <img src="/assets/w08/elena-portrait.png" alt={t('Elena','Елена')} width="48" height="48"/>
      <div><strong>{t('Elena','Елена')}</strong> · {state.cleared?t('Club title earned','Титул клуба взят'):earned?t('Mark earned','Знак получен'):t('Win a set for the tide mark','Выиграй сет за знак волны')}
       <div aria-live="polite">{lob?t('On the right, pull down for a lob. Give your pair time.','Справа веди вниз для свечи. Дай паре время.'):t('Aim up on the right. Ease back towards centre for a short drive.','Справа веди вверх, затем ближе к центру для короткого удара.')}</div>
      </div>
      <svg aria-hidden="true" viewBox="0 0 60 84" width="55"><rect x="3" y="2" width="54" height="80" stroke="#9bdad8" fill="#1b6476"/><path fill="none" stroke="#aae9db" d="M3 42H57M3 18H57M3 66H57M30 18V66"/>
       <path key={String(lob)} className="pier-guide" d={lob?'M14 71Q10 25 43 10':'M14 71L43 35'} fill="none" stroke="#ffcb62" strokeWidth="3"/>
       <circle cx="43" cy={lob?10:35} r="5" fill="#ffdd76"/></svg>
    </div>
    <div className="pier-move">{[false,true].map(l=><button key={String(l)} type="button" aria-pressed={lob===l} onClick={()=>setLob(l)}>{l?t('↓ Lob cue','↓ Свеча'):t('↑ Drive cue','↑ Драйв')}</button>)}</div>
    {tideActions && <div className="pier-actions" data-testid="tide-actions">
     <div className="pier-progress"><span>{t('Control', 'Контроль')} <b>{control + (tideActions.controlBonus ?? 0)}</b></span><span>{t('Effort', 'Усилие')} <b>{effort}/{effortGoal(state,'control')}</b></span></div>
     <button data-testid="tide-train" type="button" onClick={tideActions.onTrain}>{tideActions.trainingActive ? t('View training', 'К тренировке') : t('Train Control', 'Тренировать контроль')}</button>
     <button data-testid="tide-match" type="button" disabled={!tideActions.canMatch} onClick={tideActions.onMatch}>{tideActions.rival ?? t('To match', 'К матчу')}</button>
     <small>{t('Training is optional. Soft Angle is a Live volley technique you can learn in Athlete.', 'Тренировка необязательна. Мягкому углу с лёта можно научиться в разделе «Спортсмен».')}</small>
    </div>}
    {earned&&<button className="pier-clue" type="button" data-testid="tide-mark" aria-expanded={flip} onClick={()=>setFlip(!flip)}>
     {flip?t('On the back, in Dad’s handwriting: “I saw them leave together.” Why just one signature?','На обороте папиным почерком: «Я видел, как они ушли вместе». Почему подпись одна?'):t('≋  Turn over the tide mark','≋  Перевернуть знак волны')}
    </button>}
   </>}
 </section>;
}
