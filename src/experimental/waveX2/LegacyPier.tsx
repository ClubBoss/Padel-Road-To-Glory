import { careerWorldPage } from '../careerWorld/flag';
import { faceArt } from '../careerWorld/careerArt';
import { elenaPortrait } from './completePortraits';
import { partnerPortrait } from './PlaytestKit';
import { useState } from 'react';
import { angleAccess, availableSp, level, permanentRank, thresholds, type RpgState } from '../../lib/legacies/progression';
import { effortProgress, type EffortCurve } from '../v10c/development';
import { livingStory } from '../livingStory/storyModel';
import { canPlayChampion, type DeltaState } from '../w19/deltaEngine';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { matchIntent, titleProgress, venueName, type MatchChoice, type NextMatch } from './waveX2Model';
import './legacyPier.css';

// A story lens on the existing four titles. Never a writer, reward or skill gate.
const stops = [
 ['Tide', 'Прилив', '#75f3dc','M2 14Q7 3 13 9T22 7M3 18Q7 12 12 16T21 15','Control','Контроль'],
 ['Slipstream','Поток','#a1d9ff','M2 12L21 3L12 13L21 10L6 21L10 13Z','Agility','Ловкость'],
 ['Kiln','Горн','#ff9b68','M4 18L8 9L11 12L15 2L20 18L12 22Z','Power','Сила'],
 ['Bedrock','Опора','#e9c683','M2 17L8 6L12 11L16 5L22 17ZM6 21H18','Endurance','Выносливость'],
] as const;
export type TideActions = { onTrain: (keyboard?: boolean) => void; onMatch: () => void; trainingActive: boolean; trainingBlocked?: boolean; canMatch: boolean; controlBonus?: number; rival?: string; truthfulDraft?: boolean; enduranceTrainingAvailable?: boolean;
  softAngle?: TideSoftAngleDecision & { open: (keyboard: boolean) => void };
  onOpenMatchday?: () => void; onOpenChapter?: (id: number, opener: HTMLButtonElement) => void; onSchoolTrain?: (axis: SchoolAxis, keyboard: boolean) => void; onSchoolMatch?: (choice: MatchChoice) => void; canSchoolMatch?: (choice: MatchChoice) => boolean };
type TideSoftAngleDecision = {
  kind: 'needs-set-and-control' | 'needs-set' | 'needs-control' | 'learn' | 'learned' | 'equipped';
  point: boolean;
  exhausted: boolean;
};
/** A read-only next-set explanation, never a school prerequisite or a new talent action. */
export function tideSoftAngleDecision(state: DeltaState, rpg: RpgState, intent: NextMatch | null): TideSoftAngleDecision | undefined {
  if (state.cleared !== 0 || state.draft || state.tour?.active || !state.development ||
      state.archive?.mode !== 'sport-stable' || state.athlete.economy.ledgerVersion !== 2 ||
      !intent?.live || intent.arenaEvent) return;
  const actual = matchIntent(state, intent.champion ? { kind: 'title' }
    : intent.ordinaryName ? { kind: 'ordinary', name: intent.ordinaryName } : undefined);
  if (!actual?.live || actual.rivalName !== intent.rivalName || actual.champion !== intent.champion) return;
  const eligible = angleAccess(rpg);
  if (rpg.activeAngle && (!rpg.learnedAngle || !eligible)) return;
  const point = availableSp(rpg) > 0;
  return {
    kind: rpg.activeAngle ? 'equipped' : !eligible ? (rpg.sets === 0
      ? permanentRank(rpg, 'control') > 0 ? 'needs-set' : 'needs-set-and-control' : 'needs-control')
      : rpg.learnedAngle ? 'learned' : 'learn',
    point,
    exhausted: !point && level(rpg) >= thresholds.length,
  };
}
export type SchoolAxis = 'agility' | 'power' | 'endurance';
export function earnedSchoolChapter(state: DeltaState, index: number, ru: boolean, restoredCanon: boolean) {
 return index < state.cleared ? livingStory(state, ru, restoredCanon).find(entry => entry.id === index + 2) : undefined;
}
export function LegacyPier({state,ru,tideActions,premiumStory=false,restoredCanon=false,curve,careerNotes=typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('careerNotes4') === '1'}:{state:DeltaState;ru:boolean;tideActions?:TideActions;premiumStory?:boolean;restoredCanon?:boolean;curve?:EffortCurve;careerNotes?:boolean}) {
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
 const { effort, goal: effortGoalControl } = effortProgress(state, 'control', curve);
 const unlocked = index <= state.cleared;
 const current = index === state.cleared;
 const frontier = FRONTIERS[index]!;
 const champion = current && canPlayChampion(state);
 const progression = titleProgress(state);
 const prerequisite = index > 0 ? venueName(FRONTIERS[index-1]!.name, ru) : undefined;
 const cluePayoff = story.find(entry => entry.id === 2);
 const rival = champion ? frontier.champion : frontier.ordinaryRivals[0]!;
 const schoolChoice: MatchChoice = champion ? { kind: 'title' } : { kind: 'ordinary', name: rival.name };
 const chapter = earnedSchoolChapter(state, index, ru, restoredCanon);
 const bench = index === 2 ? 'kiln' : index === 3 ? 'bedrock' : undefined;
 const benchChapter = careerNotes && restoredCanon && bench && unlocked && !state.draft && tideActions?.onOpenChapter
   ? livingStory(state, ru, true).find(entry => entry.id === index + 1) : undefined;
 const canPrepare = Boolean(benchChapter && current && tideActions?.onSchoolMatch && tideActions.canSchoolMatch?.(schoolChoice));
 const retainedDraft = Boolean(tideActions?.truthfulDraft && state.draft);
 const blockedMessage = retainedDraft
  ? t('Finish or cancel this set before training.', 'Заверши или отмени сет, чтобы тренироваться.')
  : state.draft
  ? t('A set is already in progress.', 'Сет уже начат.')
  : t('This set isn’t available now.', 'Сет сейчас недоступен.');
 const blockedSchool = (canMatch: boolean) => !canMatch && <div className="pier-match-recovery">
  <small data-testid={retainedDraft ? 'school-retained-set' : undefined}>{blockedMessage}</small>
  {tideActions?.onOpenMatchday
   ? <button type="button" data-testid="school-open-matchday" onClick={tideActions.onOpenMatchday}>{t('Open Match', 'Открыть «Матч»')}</button>
   : <small>{t('Check Match.', 'Проверь вкладку «Матч».')}</small>}
 </div>;
 const axis = (['agility','agility','power','endurance'] as const)[index]!;
 const unavailableEndurance = axis === 'endurance' && tideActions?.enduranceTrainingAvailable === false && !tideActions.trainingActive;
 const mentors = [null, t('Sofia','София'), t('Lucas','Лукас'), t('Marco','Марко')];
 const floorsMentorPortraits = typeof window !== 'undefined' &&
   new URLSearchParams(window.location.search).get('floors') === '1';
 const mentorPortraits = [null, partnerPortrait('partner_sofia', true), partnerPortrait('partner_lucas', true), faceArt('Marco', '/assets/grand-art/marco.webp')];
 const exercises = [null, t('Train Agility','Тренировать ловкость'), t('Train Power','Тренировать силу'), t('Develop Endurance','Развить выносливость')];
 const previews = [null,
   t('Read the gap. Call the middle before your partner crosses.', 'Читай свободную зону. Возьми центр, пока партнёр не пересёк площадку.'),
   t('An overhead is earned by position, not by forcing every high ball.', 'Смэш начинается с позиции. Не каждый высокий мяч стоит атаковать.'),
   t('Recover your positions together after sustained pressure.', 'Восстановите позиции вдвоём после затяжного розыгрыша.')
 ];

 const softAngle = current && !state.draft ? tideActions?.softAngle : undefined;
 const equipmentChoice = softAngle?.exhausted
   ? t('All attribute points are already invested.', 'Все очки уже вложены в характеристики.')
   : softAngle?.point
     ? t('Equip for 1 point; unequip to get it back.', 'Оснащение занимает 1 очко. Снимите приём, чтобы вернуть его.')
     : t('No free point to equip it.', 'Нет свободного очка для оснащения.');
 const controlGate = softAngle?.point
   ? t('Invest 1 point in Control to learn for free.', 'Вложите 1 очко атлета в Контроль, чтобы изучить приём бесплатно.')
   : t('A free point in Control is still needed to unlock learning.', 'Для изучения нужно вложить свободное очко в Контроль.');
 const noControlAtCap = softAngle?.exhausted && (softAngle.kind === 'needs-control' || softAngle.kind === 'needs-set-and-control');
 const softAngleProgress = noControlAtCap
   ? t('Soft Angle is unavailable for this build: Control still needs a point and all points are already invested.',
     '«Мягкий угол» недоступен в этой сборке: для Контроля нужно очко, но все очки уже вложены.')
   : softAngle?.kind === 'equipped'
     ? t('Equipped for eligible Live sets. Unequip to get 1 point back.', 'Оснащён для доступных сетов Live. Снимите приём, чтобы вернуть 1 очко.')
     : softAngle?.kind === 'needs-set-and-control'
       ? t('Complete one eligible career set. Learning also needs an invested point in Control.',
         'Завершите подходящий сет карьеры. Для изучения также нужно вложить очко в Контроль.')
       : softAngle?.kind === 'needs-set'
         ? t('Complete one eligible career set to learn for free.', 'Завершите подходящий сет карьеры, чтобы изучить приём бесплатно.')
         : softAngle?.kind === 'needs-control'
           ? controlGate + t(' Drills improve Control but don’t unlock this technique.',
             ' Тренировки развивают Контроль, но этот приём не открывают.')
           : softAngle?.kind === 'learn'
             ? t('Learn for free. ', 'Изучить можно бесплатно. ') + equipmentChoice
             : t('Learned. ', 'Приём изучен. ') + equipmentChoice;
 const softAngleLesson = softAngle ? <>
   <small>{t('When equipped, Soft Angle can shorten a prepared short diagonal volley near the net in Live.',
     careerWorldPage() ? 'Приём «Мягкий угол» может укоротить подготовленный диагональный удар с лёта у сетки.' : 'В Live оснащённый «Мягкий угол» может укоротить подготовленный диагональный удар с лёта у сетки.')}</small>
   <small data-testid="tide-soft-angle-state">{softAngleProgress}</small>
   <button type="button" className="x2-btn is-small is-quiet" data-testid="tide-soft-angle-review"
     onClick={e => softAngle.open(e.detail === 0)}>{t('Review Soft Angle', 'Открыть «Мягкий угол»')}</button>
 </> : <small>{t('In live sets, equipped Soft Angle can shorten some diagonal volleys. Athlete → Training.',
   'В живом сете активный «Мягкий угол» может укоротить некоторые удары с лёта по диагонали. Атлет → Тренировки.')}</small>;
 const cue = <>
    <div className="pier-note">
      <img src={elenaPortrait()} alt={t('Elena','Елена')} width="48" height="48"/>
      <div><strong>{t('Elena','Елена')}</strong> · {state.cleared?t('Club title earned','Титул клуба взят'):earned?t('Mark earned','Знак получен'):t('Win a set for the tide mark','Выиграй сет за знак волны')}
       <div aria-live="polite">{lob?t('On the right, pull down for a lob. Give your pair time.','Справа веди вниз для свечи. Дай паре время.'):t('Aim up on the right. Ease back towards centre for a short drive.','Справа веди вверх, затем ближе к центру для короткого удара.')}</div>
      </div>
      <svg aria-hidden="true" viewBox="0 0 60 84" width="55"><rect x="3" y="2" width="54" height="80" stroke="#9bdad8" fill="#1b6476"/><path fill="none" stroke="#aae9db" d="M3 42H57M3 18H57M3 66H57M30 18V66"/>
       <path key={String(lob)} className="pier-guide" d={lob?'M14 71Q10 25 43 10':'M14 71L43 35'} fill="none" stroke="#ffcb62" strokeWidth="3"/>
       <circle cx="43" cy={lob?10:35} r="5" fill="#ffdd76"/></svg>
    </div>
    <div className="pier-move">{[false,true].map(l=><button key={String(l)} type="button" aria-pressed={lob===l} onClick={()=>setLob(l)}>{l?t('↓ Lob cue','↓ Свеча'):t('↑ Drive cue','↑ Драйв')}</button>)}</div>
 </>;
 const viewTraining = t('View training', 'К тренировке');
 return <section className={premiumStory ? "pier pier-premium" : "pier"} aria-label={t('Four Legacies','Четыре наследия')}>
   <div className="pier-scene" data-school={index}>
    <svg viewBox="0 0 320 125" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
      <defs><linearGradient id="sunrise" x2="0" y2="1"><stop stopColor="#395086"/><stop offset=".64" stopColor="#ffad79"/><stop offset="1" stopColor="#ffe2a4"/></linearGradient></defs>
      <g className="pier-tide-art"><path fill="url(#sunrise)" d="M0 0H320V125H0Z"/>
      <circle cx="238" cy="55" r="31" fill="#ffe5a6"/>
      <path fill="#6b5477" d="M0 74L130 48L155 63L172 59L210 80L259 67L287 46L320 39V93H0Z"/>
      <path fill="#297c89" d="M0 79H320V125H0Z"/>
      <path stroke="#ffc783" strokeWidth="2" d="M214 83h40m-29 5h18m-35 6h49m-36 7h19m-11 7h35"/>
      <path fill="#102d42" d="M0 76H163L189 125H0ZM285 76H320V125H276Z"/>
      </g>
      {index === 1 && <g><path fill="#738dad" d="M0 0H320V125H0Z"/><path fill="#afc4d8" d="M0 74L92 40L166 67L230 24L320 61V125H0Z"/><path fill="#3d647a" d="M0 85H320V125H0Z"/><path stroke="#e1f4f8" fill="none" strokeWidth="2" d="M172 27h36m35 27h59m-135 8h71"/><path fill="#daf0ee" d="M267 27l43 6-43 6z"/></g>}
      {index === 2 && <g><path fill="#c79972" d="M0 0H320V125H0Z"/><circle cx="223" cy="42" r="28" fill="#ffc475"/><path fill="#a25345" d="M140 87V56Q160 35 177 56V83H189V44Q210 14 228 44V82H239V35Q259 6 278 35V80H292V47Q305 30 320 44V125H140Z"/><path stroke="#e99568" fill="none" d="M145 65h34m12 2h36m18-7h34m-40-12h44"/></g>}
      {index === 3 && <g><path fill="#af9167" d="M0 0H320V125H0Z"/><path fill="#5e5554" d="M0 95L129 65L181 38L203 56L253 17L277 33L320 22V125H0Z"/><path fill="none" stroke="#dfb978" strokeWidth="2" d="M163 64l34-5 30-22 14-2m12 33l21-19 23 4 23-14"/></g>}
      <path fill="none" stroke="#163147" strokeWidth="3" d="M163 91V39L301 21V95M183 88V36M278 92V24M163 68L301 61"/>
      <path fill="#347483" stroke="#f0dbc5" d="M198 76H270L309 125H165ZM180 103H292M234 76V103"/>
      <path stroke="#183450" strokeWidth="6" d="M177 90H293"/>
      <path stroke="#fff" d="M177 87H293"/>
      <path fill="#102231" opacity=".91" d="M0 0H145L185 125H0Z"/>
    </svg>
    <div><small>{t('SCHOOL','ШКОЛА')} 0{index+1}</small><h2 style={{color}}>{ru?rname:name}</h2>
    {ru?rfocus:focus} · {index<state.cleared?'✓':index===state.cleared?t('Now','Сейчас'):t('Later','Позже')}</div>
   </div>
   <div className="pier-route">{stops.map(([en,r,c,path],i)=><button key={en} type="button" aria-pressed={i===index} aria-label={(ru?r:en)+(i>state.cleared?t(', preview',', эскиз'):i<state.cleared?t(', completed',', пройдена'):t(', current',', текущая'))} onClick={()=>setPick(i)} style={{color:c}}>
    <svg width="24" height="24" aria-hidden="true" viewBox="0 0 24 24"><path d={path} stroke="currentColor" strokeWidth="2" fill="none" strokeLinejoin="round"/></svg>{ru?r:en}
   </button>)}</div>
   {!first ? !tideActions?.onSchoolMatch || !unlocked ? <div className="pier-school-panel">
    {!unlocked && <strong data-testid="school-prerequisite">{t(`Win the ${prerequisite} title`, `Нужен титул: ${prerequisite}`)}</strong>}
    <p>{t('Preview', 'Эскиз')} · {previews[index]}</p>
   </div> :
    <div className="pier-school-panel" data-testid="school-mentor">
      <div className={floorsMentorPortraits ? 'pier-school-mentor floors-mentor-portrait' : 'pier-school-mentor'}>
        {floorsMentorPortraits && <img src={mentorPortraits[index] ?? undefined} width="46" height="46" alt="" decoding="async" data-testid="floors-school-mentor-art" />}
        <strong>{mentors[index]}</strong><span>{previews[index]}</span>
      </div>
      {current && <div className="pier-actions">
        <div className="pier-progress">
          <span>{champion ? t('Title set ready', 'Сет за титул доступен') : t('Wins to title set', 'Победы до сета за титул')}</span><b>{progression.wins}/{progression.needed}</b>
        </div>
        {retainedDraft ? blockedSchool(false) : <>
        {unavailableEndurance && <small>{t('Endurance training is unavailable.', 'Тренировка выносливости недоступна.')}</small>}
        {!unavailableEndurance && tideActions.onSchoolTrain && <button type="button" data-testid="school-train" disabled={tideActions.trainingBlocked} onClick={event => tideActions.onSchoolTrain?.(axis, event.detail === 0)}>
          {tideActions.trainingActive ? viewTraining : exercises[index]}
        </button>}
        <button type="button" className="pier-primary" data-testid="school-match" disabled={!tideActions.canSchoolMatch?.(schoolChoice)}
          onClick={()=>tideActions.onSchoolMatch?.(schoolChoice)}>
          {rival.name}
        </button>
        {blockedSchool(tideActions.canSchoolMatch?.(schoolChoice) === true)}
        </>}
      </div>}
      {bench && benchChapter && <details key={bench} data-testid={bench + '-bench-note'}>
        <summary>{bench === 'kiln' ? t('At the bench with Lucas','У скамейки с Лукасом') : t('At the bench with Marco','У скамейки с Марко')}</summary>
        <div className="pier-note">
          <img src={mentorPortraits[index] ?? undefined} alt="" width="48" height="48" loading="lazy"/>
          <div><strong>{mentors[index]}</strong>
            <p>{bench === 'kiln' ? t(
              '“The Regional title got us through the door,” Lucas says, setting his bag under the bench. “It won’t take the next point for us. On the first return, watch your partner before you chase the ball.”',
              '«Региональный титул открыл нам эту дверь», — говорит Лукас, ставя сумку под скамейку. «Но следующее очко за нас не выиграет. На первом приёме посмотри, куда движется партнёр, прежде чем бросаться за мячом».',
            ) : t(
              'Marco shifts his bag to make room for two. “Lucas always says to watch your partner. That matters most when a point goes against you. At the changeover, agree what to do next. Don’t make each other guess.”',
              'Марко отодвигает сумку, освобождая место для двоих. «Лукас всегда говорит: смотри на партнёра. Особенно когда проигрываешь очко. На смене сторон договоритесь, что делать дальше. Не заставляйте друг друга гадать».',
            )}</p>
            <div className="x2-row">
              <button className="x2-btn is-small is-quiet" type="button" data-testid={bench + '-notes-journal'}
                onClick={event => tideActions.onOpenChapter?.(benchChapter.id, event.currentTarget)}>{bench === 'kiln'
                  ? t('Open the match notes','Открыть записи о матче')
                  : t('Read Marco’s letter','Прочитать письмо Марко')}</button>
              {canPrepare && <button className="x2-btn is-small is-quiet" type="button" data-testid={bench + '-notes-prep'}
                onClick={() => tideActions.onSchoolMatch?.(schoolChoice)}>{t(`Prepare: ${rival.name}`, `Подготовка: ${rival.name}`)}</button>}
            </div>
          </div>
        </div>
      </details>}
      {chapter && <details key={index} data-testid="school-chapter">
        <summary>{chapter.title}</summary><p>{chapter.text}</p>
      </details>}
    </div> : <>
    {premiumStory ? <div className="pier-note">
      <img src={elenaPortrait()} alt="" width="48" height="48"/>
      <div><strong>{t('Elena','Елена')}</strong><br />{state.cleared?t('Club title earned','Титул клуба взят'):earned?t('Mark earned','Знак получен'):t('Win a set for the tide mark','Выиграй сет за знак волны')}</div>
    </div> : cue}
    {tideActions && current && <div className="pier-actions" data-testid="tide-actions">
     {!premiumStory && <div className="pier-progress"><span>{t('Control', 'Контроль')} <b>{control + (tideActions.controlBonus ?? 0)}</b></span><span>{t('Effort', 'Усилие')} <b>{effort}/{effortGoalControl}</b></span></div>}
     {retainedDraft ? blockedSchool(false) : <>
     <button data-testid="tide-train" type="button" disabled={tideActions.trainingBlocked} onClick={event => tideActions.onTrain(event.detail === 0)}>{tideActions.trainingActive ? viewTraining : t('Train Control', 'Тренировать контроль')}</button>
     {!premiumStory && <button className="pier-primary" data-testid="tide-match" type="button" disabled={!tideActions.canMatch} onClick={tideActions.onMatch}>{tideActions.rival ?? t('To match', 'К матчу')}</button>}
     {!premiumStory && blockedSchool(tideActions.canMatch)}
     {!premiumStory && softAngleLesson}
     </>}
    </div>}
    {premiumStory && <details className="pier-technique" data-testid="tide-technique">
      <summary>{t('Elena’s court tips','Советы Елены')}</summary>
      {cue}
      <div className="pier-actions">
        <div className="pier-progress"><span>{t('Control','Контроль')} {control + (tideActions?.controlBonus ?? 0)}</span><span>{t('Effort','Усилие')} {effort}/{effortGoalControl}</span></div>
        {tideActions && current && !retainedDraft && softAngleLesson}
        {tideActions && current && !retainedDraft && <button data-testid="tide-match" type="button" disabled={!tideActions.canMatch} onClick={tideActions.onMatch}>{tideActions.rival ?? t('To match','К матчу')}</button>}
        {tideActions && current && !retainedDraft && blockedSchool(tideActions.canMatch)}
      </div>
    </details>}
    {earned&&<button className="pier-clue" type="button" data-testid="tide-mark" aria-expanded={flip} onClick={()=>setFlip(!flip)}>
     <svg className="pier-keepsake" aria-hidden="true" viewBox="0 0 52 40" width="52" height="40">
       <path fill="#dfb888" d="M4 2h43l3 34-44 2z"/>
       <path fill={flip?'#fff0c8':'#257981'} d="M8 6h35l3 26-35 2z"/>
       {flip?<path d="m16 15 21-1m-21 6 17-1m-14 6 13-1" stroke="#70534b" fill="none"/>:<path d="M13 26q6-9 12-3t12-5M13 19q6-9 12-3t12-5" stroke="#a5f1e4" strokeWidth="2" fill="none"/>}
     </svg>
     <span>{flip?t('On the back, in Dad’s handwriting: “I saw them leave together.” Why just one signature?','На обороте папиным почерком: «Я видел, как они ушли вместе». Почему подпись одна?'):t('Turn over the tide mark','Перевернуть знак волны')}</span>
    </button>}
    {flip && cluePayoff && tideActions?.onOpenChapter && <button type="button" className="x2-btn is-small is-quiet" data-testid="tide-journal-payoff"
      onClick={event => tideActions.onOpenChapter?.(cluePayoff.id, event.currentTarget)}>{t('Journal', 'Дневник')} · {cluePayoff.title}</button>}
   </>}
 </section>;
}
