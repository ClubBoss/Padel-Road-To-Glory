import type { HorizonGoal } from './careerHorizonPlan';

/** A due Crown call ahead of the Arena tour is one encounter, not a cumulative milestone. */
export const hasGoalProgress = (goal: HorizonGoal) => goal.id !== 'crown-before-tour';
