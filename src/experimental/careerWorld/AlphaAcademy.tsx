/** Practice during a waiting Alpha bracket round. No draw, reservation, reward, or save writes. */
import { Target } from 'lucide-react';
import { useRef, useState } from 'react';
import type { ScenarioLearning, ScenarioLevel } from '../livePractice/practiceScenarioGate';
import type { ShotDrill } from '../livePractice/ShotDrillResult';
import { shotDrillSetup } from '../livePractice/shotDrillSetup';
import { OwnWarmupDialog } from '../waveX2/OwnWarmupDialog';
import { PracticeHub } from './PracticeHub';
import { openSheet } from './Sheet';
import { useControl } from './controlMode';
import { completeStage, completedStages, type LearningProgress } from './practiceLearningMap';
import { readShotStars } from './shotStars';

export type AcademySession = Readonly<{ progress: LearningProgress; pass(drill: ShotDrill, level: ScenarioLevel, previous: readonly ShotDrill[]): void }>;
/** Presentational progress lasts only for the mounted career visit. A different identity cannot inherit it. */
export function useAcademySession(career: number): AcademySession {
  const [session, setSession] = useState<{career:number; progress:LearningProgress}>();
  return {
    progress: session?.career === career ? session.progress : {},
    pass: (drill, level, previous) => setSession(old => ({career, progress: completeStage(drill, level, previous, old?.career === career ? old.progress : {})})),
  };
}

export function RoundAcademy({ career, session, disabled, onLook }: { career: number; session: AcademySession; disabled: boolean; onLook(): void }) {
  const [lesson, setLesson] = useState<{drill:ShotDrill; learning:ScenarioLearning; loaded:ReturnType<typeof shotDrillSetup>}>();
  const sheet = useRef<HTMLDialogElement>(null), button = useRef<HTMLButtonElement>(null), stars = readShotStars(career), control = useControl();
  const stage = (drill:ShotDrill,level:ScenarioLevel) => setLesson({drill,loaded:shotDrillSetup(),learning:{mode:'manual',level,onPassed:passed=>session.pass(drill,passed,stars)}});
  const demo = () => setLesson({drill:'glass',loaded:shotDrillSetup(),learning:{mode:'demo',level:1}});
  return <>
    <button type="button" ref={button} className="x2-btn is-quiet cw-practice-open alpha-round-academy" data-testid="alpha-round-academy" aria-haspopup="dialog" disabled={disabled}
      onClick={()=>{onLook();openSheet(sheet.current);}}><Target size={18} aria-hidden="true"/>Practice · Academy</button>
    <PracticeHub ref={sheet} stars={stars} pairs={[]} onShot={()=>{}} learning={{control,progress:session.progress,onStage:stage,onDemo:demo}} />
    {lesson && <OwnWarmupDialog loaded={lesson.loaded} locale="en" contactDrill={lesson.drill} notice="" shotStar={stars.includes(lesson.drill)} onShotStar={()=>{}}
      scenarioLearning={{...lesson.learning,done:completedStages(lesson.drill,stars,session.progress)}} close={()=>{setLesson(undefined);requestAnimationFrame(()=>openSheet(sheet.current));}} />}
  </>;
}
