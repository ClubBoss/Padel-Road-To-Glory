import type { ScenarioLevel } from './practiceScenarioGate';
import type { ShotDrill } from './ShotDrillResult';

/** Words and the shown thumb direction for the DEV Academy. Presentation only: what passes a stage stays in
 * practiceScenarioTest. academyJourney.test plays every shown direction on the real feed, so the advice stays true. */
type ThreeTexts = readonly [tutorial: string, challenge: string, master: string];
export type Lesson = Readonly<{
  /** What the fixed feed does, in one line. */
  situation: string;
  goal: ThreeTexts;
  /** The goal again, short enough for the court header. */
  court: ThreeTexts;
  /** The stick is pushed up (true) or down from its start. */
  up: boolean;
  /** Degrees from straight up or straight down, negative to the left. */
  aim: readonly [number, number, number];
  how: ThreeTexts;
  /** After a contact that was another shot. */
  wrongShot: string;
}>;

export const LESSONS: Readonly<Record<ShotDrill, Lesson>> = {
  glass: {
    situation: 'A deep ball flies past you and comes back off the rear glass.',
    goal: ['Let it come off the glass, then return it.', 'Return it so a rival has to take it in the back half.', 'Return it so a rival has to take it in the back-left zone.'],
    court: ['Return it off the glass', 'Rival takes it deep', 'Rival takes it back-left'],
    up: false, aim: [0, 0, -20],
    how: ['Drag down and hold until you hit.', 'Drag all the way down and hold.', 'Drag all the way down, a little left, and hold.'],
    wrongShot: 'Wait for the ball to come back off the glass.',
  },
  volley: {
    situation: 'You are up at the net and a fast ball comes straight at you.',
    goal: ['Hit it before it bounces.', 'Make your volley bounce first in the back half.', 'Make your volley bounce first in the back-left corner.'],
    court: ['Hit before the bounce', 'Bounce it deep', 'Bounce it back-left'],
    up: true, aim: [0, 0, -80],
    how: ['Drag up early and hold.', 'Drag all the way straight up and hold.', 'Drag all the way left, just a bit up, and hold.'],
    wrongShot: 'Aim early, so you meet the ball before it bounces.',
  },
  lob: {
    situation: 'A low ball bounces in front of you.',
    goal: ['Let it bounce, then lift a lob.', 'Lob so a rival has to take it in the back half.', 'Lob so a rival has to take it in the back-left zone.'],
    court: ['Let it bounce, then lob', 'Lob them deep', 'Lob them back-left'],
    up: false, aim: [0, 0, -30],
    how: ['Drag down and hold until you hit.', 'Drag all the way down and hold.', 'Drag all the way down, a little left, and hold.'],
    wrongShot: 'Let the ball bounce first, then drag down.',
  },
  smash: {
    situation: 'A high ball floats over you, close to the net.',
    goal: ['Smash it while it is high.', 'Make your smash bounce first in the deep third.', 'Make your smash bounce first in the deep left corner.'],
    court: ['Smash the high ball', 'Smash it deep', 'Smash it deep left'],
    up: true, aim: [0, 0, -35],
    how: ['Drag up and hold until you hit.', 'Drag all the way up and hold.', 'Drag all the way up and left, and hold.'],
    wrongShot: 'Drag up while the ball is still high.',
  },
};

export const lessonLine = (drill: ShotDrill, level: ScenarioLevel, key: 'goal' | 'court' | 'how'): string => LESSONS[drill][key][level - 1]!;

/** One next thing to do after a missed attempt, from the attempt's own verdict. `idle`: no aim reached the first hit. */
export function retryTip(drill: ShotDrill, level: ScenarioLevel, message: string, idle: boolean): string {
  if (idle) return 'No aim on your first hit, so Auto played it. Auto earns no star.';
  if (message.startsWith('No contact')) return 'Start aiming earlier and keep holding.';
  if (message.startsWith('Aim not applied')) return 'Keep holding until your racket meets the ball.';
  if (message.includes('Different shot')) return LESSONS[drill].wrongShot;
  return lessonLine(drill, level, 'how');
}
