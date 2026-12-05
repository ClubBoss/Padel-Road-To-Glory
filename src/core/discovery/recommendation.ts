/**
 * Pure contextual next-action and busy-management recommendations for Padel: Road to Glory.
 * Keeps one clear primary CTA on Home and guarantees >= 3 useful management options while busy.
 */

import { ACTIVITIES_CATALOG, EQUIPMENT_CATALOG } from '../../content/catalogs/gameCatalog';
import { canPlayLocalFixture, nextLocalFixture, needsSeasonPreparation, leagueSeason } from '../match/localLeague';
import { activityDurationSec, canStartActivity, computeExpectedWorkPayCents } from '../engine';
import { formatCashCents } from '../economy/ledger';
import { getNextImprovementPreview } from '../progression/effects';
import type { AthleteState } from '../types';
import { isFeatureUnlocked } from './discovery';
import { preparationPlan } from '../progression/preparation';
import { worldJourney, COASTAL_EXCHANGE, ARENA_EXCHANGE } from '../world/worldJourney';

export type RecommendationCommand =
  | { type: 'start_activity'; activityId: string }
  | { type: 'start_preparation'; mode: 'fresh' }
  | { type: 'open_upgrade_sheet' }
  | { type: 'open_goals_sheet' }
  | { type: 'open_actions_sheet' }
  | { type: 'open_field_notes' }
  | { type: 'navigate'; tab: 'town' | 'court' | 'athlete' };

export interface PrimaryRecommendation {
  id: string;
  eyebrow: string;
  title: string;
  detail: string;
  ctaLabel: string;
  command: RecommendationCommand;
}

export interface BusyManagementOption {
  id: string;
  label: string;
  detail: string;
  command: RecommendationCommand;
}

function selectCandidateRecommendation(
  state: AthleteState,
  nowMs: number,
): PrimaryRecommendation {
  const activeDelivery = state.deliveries.find(
    (d) => d.status === 'ordered' || d.status === 'in_transit',
  );

  // 1. Strained recovery priorities first (always $0 safe)
  if (state.readiness.energy < 25) {
    return {
      id: 'recover_energy',
      eyebrow: 'Recovery First · Free',
      title: 'Rest on Bed',
      detail: 'Energy is running low — recharge for free before your next drill.',
      ctaLabel: 'Rest (' + activityDurationSec(state, ACTIVITIES_CATALOG.rest_bed_recovery!) + 's)',
      command: { type: 'start_activity', activityId: 'rest_bed_recovery' },
    };
  }

  if (state.readiness.fatigue >= 68) {
    return {
      id: 'flush_fatigue',
      eyebrow: 'Soreness High · Free',
      title: 'Mobility Stretch & Walk',
      detail: 'Flush muscular fatigue and lift morale so training stays sharp.',
      ctaLabel: 'Stretch (12s)',
      command: { type: 'start_activity', activityId: 'rest_stretch_walk' },
    };
  }

  if (state.readiness.nutrition < 26) {
    return {
      id: 'refuel_home',
      eyebrow: 'Low Fuel · Free',
      title: 'Home Pasta Bowl',
      detail: 'Refuel at home for $0 to keep energy and training gains steady.',
      ctaLabel: 'Eat Meal (10s)',
      command: { type: 'start_activity', activityId: 'eat_pantry_bowl' },
    };
  }

  // 2. Active delivery in transit: suggest a parallel action so the player never idly waits
  if (activeDelivery) {
    const item = EQUIPMENT_CATALOG[activeDelivery.itemId];
    const remSec = Math.max(1, Math.ceil((activeDelivery.arrivalAtMs - nowMs) / 1000));
    const parallelActId =
      state.story.completedTrainingSessions <= state.story.completedWorkShifts
        ? 'train_wall_drills'
        : 'work_courier_run';
    const parallelAct = ACTIVITIES_CATALOG[parallelActId]!;
    return {
      id: 'parallel_during_delivery',
      eyebrow: `Delivery on the way · ${remSec}s`,
      title: parallelAct.name,
      detail: `${item?.name ?? 'Your gear'} is en route — run a quick session while it arrives.`,
      ctaLabel: `Start ${parallelAct.shortLabel}`,
      command: { type: 'start_activity', activityId: parallelAct.id },
    };
  }

  // 3. Minute-0 / First Step (preserve id 'first_work_shift' for invariants while inviting instant padel play via alternatives)
  if (state.story.completedWorkShifts === 0 && state.story.completedTrainingSessions === 0 && state.league.totalPlayed === 0) {
    return {
      id: 'first_work_shift',
      eyebrow: 'Day One · Your Career Begins',
      title: 'Earn Racket Cash — or Hit the Court',
      detail: `Work a quick cafe shift for ${formatCashCents(computeExpectedWorkPayCents(state, 'work_cafe_shift'))}, or jump right into a free padel drill below to unlock your first match.`,
      ctaLabel: 'Cafe Shift (24s)',
      command: { type: 'start_activity', activityId: 'work_cafe_shift' },
    };
  }

  // 4. First Technical Training Drill
  if (state.story.completedTrainingSessions === 0 && state.league.totalPlayed === 0 && !isFeatureUnlocked(state, 'court_preview')) {
    return {
      id: 'first_wall_drills',
      eyebrow: 'Step Onto Court · Free',
      title: 'Solo Wall Rally Drills',
      detail: 'Warm up your racket touch and open the Doubles Court for your first match.',
      ctaLabel: 'Warm Up (16s)',
      command: { type: 'start_activity', activityId: 'train_wall_drills' },
    };
  }

  // The first competition is an opportunity, not a reward for completing a mandatory job.
  if (state.careerStarted && state.league.totalPlayed === 0 &&
      state.story.completedWorkShifts + state.story.completedTrainingSessions > 0 &&
      isFeatureUnlocked(state, 'court_preview') && !canPlayLocalFixture(state, nextLocalFixture(state).id)) {
    return { id: 'first_league_opportunity', eyebrow: 'Matchday Ready · Free Entry', title: nextLocalFixture(state).name,
      detail: 'Pick your doubles partner and play your debut set. Win or lose, your career moves forward.',
      ctaLabel: 'Head to Court', command: { type: 'navigate', tab: 'court' } };
  }

  // 5. Spend earned axis point when Athlete tab is unlocked
  if (state.unspentAxisPoints > 0 && isFeatureUnlocked(state, 'athlete_sheet') && !needsSeasonPreparation(state)) {
    return {
      id: 'spend_axis_point',
      eyebrow: 'Athlete Growth Ready',
      title: `Improve an attribute (${state.unspentAxisPoints} point${state.unspentAxisPoints > 1 ? 's' : ''})`,
      detail: 'Invest permanently into Power, Agility, or Control — permanent stats never decay.',
      ctaLabel: 'Open Athlete',
      command: { type: 'navigate', tab: 'athlete' },
    };
  }

  // 6. Visit Court Preview once unlocked
  if (state.story.courtPreviewVisits === 0 && state.league.totalPlayed === 0 && isFeatureUnlocked(state, 'court_preview')) {
    return {
      id: 'visit_court_preview',
      eyebrow: 'Doubles Chemistry',
      title: 'Inspect Doubles Court & Partners',
      detail: 'Choose your court side (Left or Right) and pair up with one of 3 local partners.',
      ctaLabel: 'Open Court',
      command: { type: 'navigate', tab: 'court' },
    };
  }

  // Competition is a genuine career objective, not a compulsory action.
  if (isFeatureUnlocked(state, 'court_preview') && state.careerStarted) {
    const fixture = nextLocalFixture(state);
    if (needsSeasonPreparation(state) && canStartActivity(state, 'train_wall_drills').allowed) {
      return { id: 'season_prep', eyebrow: 'Next season', title: 'Prepare for season ' + leagueSeason(state),
        detail: 'Complete a training session to enter the next season. Choose any drill.',
        ctaLabel: 'Train technique', command: { type: 'start_activity', activityId: 'train_wall_drills' } };
    }
    if (!canPlayLocalFixture(state, fixture.id)) {
      return { id: 'league_fixture', eyebrow: 'Matchday Ready · Free', title: fixture.name,
        detail: `Face ${fixture.rival} with your doubles partner. Every set builds experience and club buzz.`,
        ctaLabel: 'Go to Matchday', command: { type: 'navigate', tab: 'court' } };
    }
  }
  // 7. Affordable racket or home upgrade
  const nextUpgrade = getNextImprovementPreview(state);
  if (nextUpgrade && nextUpgrade.canOrderNow) {
    return {
      id: 'order_next_upgrade',
      eyebrow: 'Upgrade Affordable',
      title: nextUpgrade.item.name,
      detail: `Your balance covers ${formatCashCents(nextUpgrade.priceCents)}.`,
      ctaLabel: 'Preview Upgrade',
      command: { type: 'open_upgrade_sheet' },
    };
  }

  // 8. Balanced training / work loop
  if (state.story.completedTrainingSessions <= state.story.completedWorkShifts) {
    const drillId =
      state.axes.agility <= state.axes.power ? 'train_park_run' : 'train_strength_circuit';
    const act = ACTIVITIES_CATALOG[drillId]!;
    return {
      id: 'balanced_training',
      eyebrow: 'Build Form · Free',
      title: act.name,
      detail: act.description,
      ctaLabel: `Start ${act.shortLabel}`,
      command: { type: 'start_activity', activityId: act.id },
    };
  }

  const proShopUnlocked = state.skills.court_technique.level >= 2;
  const shiftId = proShopUnlocked ? 'work_proshop_desk' : 'work_cafe_shift';
  const shift = ACTIVITIES_CATALOG[shiftId]!;
  return {
    id: 'steady_shift',
    eyebrow: 'Fund Next Gear',
    title: shift.name,
    detail: `Earn ${formatCashCents(computeExpectedWorkPayCents(state, shift.id))} toward your next racket or home upgrade.`,
    ctaLabel: `Start ${shift.shortLabel}`,
    command: { type: 'start_activity', activityId: shift.id },
  };
}

/** Never expose a primary start action that the real engine would reject. */
export function selectPrimaryRecommendation(state: AthleteState, nowMs: number): PrimaryRecommendation {
  const candidate = selectCandidateRecommendation(state, nowMs);
  if (state.activeActivity || candidate.command.type !== 'start_activity' || canStartActivity(state, candidate.command.activityId).allowed) return candidate;
  const safe = ACTIVITIES_CATALOG.rest_bed_recovery!;
  return { id: 'legal_recovery_fallback', eyebrow: 'Recovery option', title: safe.name,
    detail: canStartActivity(state, candidate.command.activityId).reason ?? safe.description,
    ctaLabel: 'Rest (' + activityDurationSec(state, safe) + 's)', command: {type:'start_activity', activityId:safe.id} };
}

/** Two optional, immediately available alternatives; never gate the player behind the recommendation. */
export function selectIdleAlternatives(state: AthleteState, primary: PrimaryRecommendation): BusyManagementOption[] {
  if (state.activeActivity) return [];
  const options: BusyManagementOption[] = [];
  const primaryActivity = primary.command.type === 'start_activity' ? primary.command.activityId : null;
  const addActivity = (id: string, label: string, detail: string) => {
    if (id === primaryActivity || !canStartActivity(state, id).allowed) return;
    options.push({ id, label, detail, command: { type: 'start_activity', activityId: id } });
  };
  // Offer the existing finite plan only when it groups multiple steps and recovery is already relevant.
  if (['recover_energy','flush_fatigue','refuel_home'].includes(primary.id)) {
    const plan=preparationPlan(state,'fresh');
    if(plan && plan.activities.length>=2) options.push({id:'fresh_preparation',label:'Prepare for match',detail:plan.activities.map(id=>ACTIVITIES_CATALOG[id]!.shortLabel).join(' + ')+' · '+plan.seconds+'s',command:{type:'start_preparation',mode:'fresh'}});
  }
  // One optional, earned invitation uses an existing alternative slot, never another panel.
  const journey=worldJourney(state);
  const invitation=journey.open&&!journey.visited?COASTAL_EXCHANGE:journey.champion&&!journey.arenaVisited?ARENA_EXCHANGE:undefined;
  if(invitation&&isFeatureUnlocked(state,'pro_shop')&&state.readiness.energy>=25&&state.readiness.nutrition>=26&&state.readiness.fatigue<68&&canStartActivity(state,invitation).allowed) {
    options.push({id:'world_invitation',label:invitation===COASTAL_EXCHANGE?'Visit academy':'Visit arena',detail:needsSeasonPreparation(state)?'Free training prepares your next season':'Free mentor session',command:{type:'navigate',tab:'town'}});
  }
  if (isFeatureUnlocked(state, 'court_preview') && !(primary.command.type === 'navigate' && primary.command.tab === 'court')) {
    const available=!canPlayLocalFixture(state,nextLocalFixture(state).id);
    options.push({ id: 'practice', label: available?'Play a set':'Explore court', detail: available?'Choose your partner and plan':'Practice or prepare your next set', command: { type: 'navigate', tab: 'court' } });
  }
  if (state.readiness.energy < 55 || state.readiness.fatigue >= 35) {
    addActivity('rest_bed_recovery', 'Recover', 'Restore energy');
    addActivity('rest_stretch_walk', 'Stretch', 'Ease fatigue');
  }
  if (state.readiness.nutrition < 45) addActivity('eat_pantry_bowl', 'Eat', 'Refuel for free');
  if (primary.id === 'first_league_opportunity' || primary.id === 'league_fixture') {
    const gear = getNextImprovementPreview(state);
    if (gear?.canOrderNow) options.push({id:'gear_choice',label:'Compare gear',detail:'See the trade-offs before buying',command:{type:'open_upgrade_sheet'}});
    addActivity('train_wall_drills', 'Technique', 'Improve shot control');
    addActivity('work_cafe_shift', 'Earn cash', 'Fund future upgrades');
  } else if (primaryActivity && ACTIVITIES_CATALOG[primaryActivity]?.category === 'work') {
    addActivity('train_wall_drills', 'Hit the Court (16s)', state.league.totalPlayed === 0 && !isFeatureUnlocked(state, 'court_preview') ? 'Free drill · unlocks first match' : 'Free drill · sharpens Control');
    addActivity('train_strength_circuit', 'Power Circuit (22s)', 'Free drill · stronger smashes');
    addActivity('train_park_run', 'Seaside Run (20s)', 'Free drill · quicker court cover');
  } else {
    addActivity('work_cafe_shift', 'Earn cash', 'Cafe shift');
    addActivity('train_wall_drills', 'Technique', 'Build control for free');
    addActivity('train_park_run', 'Footwork', 'Build defensive agility');
    addActivity('train_strength_circuit', 'Strength', 'Build overhead power');
  }
  return options.slice(0, 2);
}

/**
 * Guarantees >= 3 distinct, genuinely useful management actions while the athlete is busy.
 */
export function selectBusyManagementRecommendations(
  state: AthleteState,
): BusyManagementOption[] {
  const options: BusyManagementOption[] = [];

  // 1. Plan Up Next queue
  options.push({
    id: 'plan_queue',
    label: state.activityQueue.length > 0 ? `Queue (${state.activityQueue.length}/2)` : 'Plan Next',
    detail: 'Pick next drill or shift',
    command: { type: 'open_actions_sheet' },
  });

  // 2. Preview / Order Racket or Home Upgrade (always available while busy!)
  const upgrade = getNextImprovementPreview(state);
  options.push({
    id: 'preview_upgrade',
    label: upgrade?.canOrderNow ? 'Order Gear' : 'Gear Preview',
    detail: upgrade
      ? `Next kit · ${formatCashCents(upgrade.priceCents)}`
      : 'Swap rackets & gear',
    command: { type: 'open_upgrade_sheet' },
  });

  // 3. Goals & Milestones
  options.push({
    id: 'goals_check',
    label: 'Goals',
    detail: 'Career and growth goals',
    command: { type: 'open_goals_sheet' },
  });

  // 4. Contextual 4th shortcut (Court Partner Prep / Athlete Axes / Field Notes)
  if (state.unspentAxisPoints > 0 && isFeatureUnlocked(state, 'athlete_sheet')) {
    options.push({
      id: 'athlete_axes',
      label: `+${state.unspentAxisPoints} Axis Pt`,
      detail: 'Boost Power/Agility/Ctrl',
      command: { type: 'navigate', tab: 'athlete' },
    });
  } else if (isFeatureUnlocked(state, 'court_preview')) {
    options.push({
      id: 'court_prep',
      label: 'Court & Pair',
      detail: 'Pick partner & side',
      command: { type: 'navigate', tab: 'court' },
    });
  } else {
    options.push({
      id: 'field_notes',
      label: 'Padel Guide',
      detail: 'Rackets & 2x2 basics',
      command: { type: 'open_field_notes' },
    });
  }

  return options;
}
