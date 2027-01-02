/** The finished DEV Academy attempt: what happened, which stars are lit, and the one next action. It judges nothing:
 * the verdict comes from practiceScenarioTest. */
import { LevelMark, LevelName } from './AcademyArt';
import { lessonLine, retryTip } from './academyLessons';
import type { PracticePlacement } from './courtContactReadout';
import { SCENARIO_STAGE_NAME, type ScenarioLevel } from './practiceScenarioGate';
import { nextScenarioLevel, scenarioTarget, type ScenarioResult } from './practiceScenarioTest';
import { PlacementReceipt, SHOT_NAME, type ShotDrill } from './ShotDrillResult';

const STAGES = [1, 2, 3] as const;
export function AcademyResult({ drill, level, result, demo, learning, idle, done, tierLimit, placement, onAgain, onNext, onBack }: {
  drill: ShotDrill; level: ScenarioLevel; result: ScenarioResult; demo: boolean; /** Opened from the Academy path. */ learning: boolean; idle: boolean;
  done: readonly ScenarioLevel[]; /** Alpha only: a completed tier is needed before the next lesson tier. */ tierLimit?: ScenarioLevel; placement?: PracticePlacement; onAgain: () => void; onNext: () => void; onBack: () => void;
}) {
  const passed = result.status === 'pass', next = nextScenarioLevel(level);
  const title = passed ? demo ? 'Demonstration shown' : SCENARIO_STAGE_NAME[level] + ' complete' : result.status === 'unavailable' ? 'Challenge unavailable' : 'Try again';
  const mastered = !demo && passed && STAGES.every(stage => done.includes(stage));
  const showNext = !demo && (!learning || passed && level !== 3) && (tierLimit === undefined || next <= tierLimit);
  return <div className="ac ac-result" data-status={result.status} data-demo={demo || undefined} data-testid="academy-result">
    <div className="ac-result-head">
      {!demo && <LevelMark level={level} state={passed ? 'done' : 'next'} size={46} />}
      <div><strong data-testid="practice-scenario-result" data-status={result.status} aria-live="polite">{title}</strong>
        <span>{mastered ? `${SHOT_NAME[drill]} mastered. ` : ''}{result.message}</span></div>
    </div>
    {!demo && <div className="ac-result-track" role="group" aria-label={`${SHOT_NAME[drill]} stars: ${done.length} of 3`}>
      {STAGES.map(stage => <span key={stage} data-done={done.includes(stage) || undefined} data-here={stage === level || undefined}>
        <LevelMark level={stage} state={done.includes(stage) ? 'done' : stage === level ? 'next' : 'locked'} size={22} /><LevelName level={stage} /></span>)}
    </div>}
    {demo ? passed && <p className="ac-tip">Watching earns no star. Now it is your turn.</p>
      : result.status === 'retry' ? <p className="ac-tip" data-testid="academy-retry-tip"><b>Next try</b>{retryTip(drill, level, result.message, idle)}</p>
      : passed && showNext && level !== 3 ? <p className="ac-tip"><b>Next goal</b>{lessonLine(drill, next, 'goal')}</p> : passed && tierLimit !== undefined && level < 3 && !showNext ? <p className="ac-tip"><b>Next goal</b>Complete all four {SCENARIO_STAGE_NAME[level]} lessons to unlock {SCENARIO_STAGE_NAME[next]}.</p> : null}
    {level > 1 && placement && <PlacementReceipt placement={placement} challengeTarget={scenarioTarget(drill, level)} />}
    {level > 1 && <small>TEST goal · fixed practice feed.</small>}
    <div className="shot-drill-actions scenario-drill-actions" data-primary={passed ? (showNext ? 'next' : 'back') : 'again'}>
      <button type="button" data-testid="practice-scenario-repeat" onClick={onAgain}>{demo ? 'Watch again' : passed ? 'Repeat' : 'Try again'}</button>
      {showNext && <button type="button" data-testid="practice-scenario-next" aria-label={'Next: ' + SCENARIO_STAGE_NAME[next]} onClick={onNext}>{learning ? 'Next: ' : ''}{SCENARIO_STAGE_NAME[next]}</button>}
      <button type="button" data-testid="practice-scenario-back" onClick={onBack}>{demo && passed ? 'Your turn' : learning ? 'Academy' : 'Matchday'}</button>
    </div>
  </div>;
}
