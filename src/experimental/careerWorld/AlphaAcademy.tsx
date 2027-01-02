/** Practice during a waiting Alpha bracket round. Only an isolated recognition note can be written. */
import { Target } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { ScenarioLearning, ScenarioLevel } from '../livePractice/practiceScenarioGate';
import type { ShotDrill } from '../livePractice/ShotDrillResult';
import { shotDrillSetup } from '../livePractice/shotDrillSetup';
import { OwnWarmupDialog } from '../waveX2/OwnWarmupDialog';
import { PracticeHub } from './PracticeHub';
import { openSheet } from './Sheet';
import { useControl } from './controlMode';
import { completedStages, nextStage, tierLimit, type LearningProgress } from './practiceLearningMap';
import { ALPHA_ACADEMY_NOTE, earnAlphaAcademyStage, readAlphaAcademyProgress } from './alphaAcademyProgress';
import { readShotStars } from './shotStars';

export type AcademySession = Readonly<{ progress: LearningProgress; storageProblem: boolean; pass(drill: ShotDrill, level: ScenarioLevel, previous: readonly ShotDrill[]): void }>;
/** Only this exact Alpha enrollment reads/writes its bounded recognition note. */
export function useAcademySession(career: number, enabled: boolean): AcademySession {
  const load = () => ({ career, enabled, progress: enabled ? readAlphaAcademyProgress(career) : {}, storageProblem: false });
  const [session, setSession] = useState(load);
  const current = session.career === career && session.enabled === enabled ? session : load();
  const currentRef = useRef(current);
  currentRef.current = current;
  useEffect(() => {
    if (!enabled) return;
    const refresh = (event: StorageEvent) => {
      if (event.key !== ALPHA_ACADEMY_NOTE && event.key !== null) return;
      setSession({ career, enabled, progress: readAlphaAcademyProgress(career), storageProblem: false });
    };
    window.addEventListener('storage', refresh);
    return () => window.removeEventListener('storage', refresh);
  }, [career, enabled]);
  return {
    progress: current.progress,
    storageProblem: current.storageProblem,
    pass: (drill, level, previous) => {
      if (!enabled) return;
      const result = earnAlphaAcademyStage(career, drill, level, previous, currentRef.current.progress);
      const next = { career, enabled, progress: result.progress, storageProblem: result.saved === undefined ? currentRef.current.storageProblem : !result.saved };
      currentRef.current = next;
      setSession(next);
    },
  };
}

export function RoundAcademy({ career, session, disabled, onLook }: { career: number; session: AcademySession; disabled: boolean; onLook(): void }) {
  const [lesson, setLesson] = useState<{drill:ShotDrill; learning:ScenarioLearning; loaded:ReturnType<typeof shotDrillSetup>}>();
  const sheet = useRef<HTMLDialogElement>(null), button = useRef<HTMLButtonElement>(null), stars = readShotStars(career), control = useControl();
  const stage = (drill:ShotDrill,level:ScenarioLevel) => { if (nextStage(drill, stars, session.progress, true) !== level && !completedStages(drill, stars, session.progress).includes(level)) return; setLesson({drill,loaded:shotDrillSetup(),learning:{mode:'manual',level,onPassed:passed=>session.pass(drill,passed,stars)}}); };
  const demo = () => setLesson({drill:'glass',loaded:shotDrillSetup(),learning:{mode:'demo',level:1}});
  return <>
    <button type="button" ref={button} className="x2-btn is-quiet cw-practice-open alpha-round-academy" data-testid="alpha-round-academy" aria-haspopup="dialog" disabled={disabled}
      onClick={()=>{onLook();openSheet(sheet.current);}}><Target size={18} aria-hidden="true"/>Practice · Academy</button>
    <PracticeHub ref={sheet} stars={stars} pairs={[]} onShot={()=>{}} learning={{control,progress:session.progress,tiered:true,storageProblem:session.storageProblem,onStage:stage,onDemo:demo}} />
    {lesson && <OwnWarmupDialog loaded={lesson.loaded} locale="en" contactDrill={lesson.drill} notice="" shotStar={stars.includes(lesson.drill)} onShotStar={()=>{}}
      scenarioLearning={{...lesson.learning,done:completedStages(lesson.drill,stars,session.progress),tierLimit:tierLimit(stars,session.progress)}} close={()=>{setLesson(undefined);requestAnimationFrame(()=>openSheet(sheet.current));}} />}
  </>;
}
