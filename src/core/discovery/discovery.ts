/**
 * Monotonic progressive feature discovery for Padel: Road to Glory.
 * Keeps Minute-0 calm and focused on Home, then unlocks Town (Pro Shop & Partners),
 * Court (Doubles Preview), and Athlete (Axes, Skills & Perks) naturally.
 */

import { EQUIPMENT_CATALOG } from '../../content/catalogs/gameCatalog';
import type { AthleteState, DiscoveryState, FeatureId } from '../types';

export const ALL_FEATURE_IDS: FeatureId[] = [
  'room_home',
  'work_and_needs',
  'training_drills',
  'pro_shop',
  'court_preview',
  'athlete_sheet',
  'partner_roster',
  'perks_loadout',
];

export type NavTabId = 'home' | 'town' | 'court' | 'athlete';

export function createInitialDiscoveryState(): DiscoveryState {
  return {
    unlockedIds: ['room_home', 'work_and_needs', 'training_drills'],
    seenIds: ['room_home', 'work_and_needs', 'training_drills'],
    guidanceSkipped: false,
  };
}

export function computeUnlockedFeatures(state: AthleteState): FeatureId[] {
  if (state.discovery.guidanceSkipped) {
    return [...ALL_FEATURE_IDS];
  }

  const unlocked = new Set<FeatureId>(state.discovery.unlockedIds);
  unlocked.add('room_home');
  unlocked.add('work_and_needs');
  unlocked.add('training_drills');

  const hasUpgradedGear = state.ownedItemIds.some((id) => (EQUIPMENT_CATALOG[id]?.tier ?? 1) >= 2);
  const hasDelivery = state.deliveries.length > 0;

  // Unlock Town / Pro Shop + Partners after first work shift, first delivery, or career level 2
  if (
    state.story.completedWorkShifts >= 1 ||
    state.story.completedTrainingSessions >= 1 ||
    hasDelivery ||
    hasUpgradedGear ||
    state.careerLevel >= 2
  ) {
    unlocked.add('pro_shop');
    unlocked.add('partner_roster');
  }

  // Unlock Court Preview & Athlete Sheet after first training session OR 2 total activities
  if (
    state.story.completedTrainingSessions >= 1 ||
    state.story.completedWorkShifts + state.story.completedTrainingSessions >= 2 ||
    state.story.courtPreviewVisits >= 1 ||
    state.careerLevel >= 2
  ) {
    unlocked.add('court_preview');
    unlocked.add('athlete_sheet');
  }

  // Unlock Perks Loadout after 2 training sessions, Career Lv 2, or visiting Court
  if (
    state.story.completedTrainingSessions >= 2 ||
    state.story.courtPreviewVisits >= 1 ||
    state.careerLevel >= 2 ||
    hasUpgradedGear
  ) {
    unlocked.add('perks_loadout');
  }

  return ALL_FEATURE_IDS.filter((id) => unlocked.has(id));
}

export function syncDiscoveryState(state: AthleteState): DiscoveryState {
  const nextUnlocked = computeUnlockedFeatures(state);
  return {
    ...state.discovery,
    unlockedIds: nextUnlocked,
  };
}

export function isFeatureUnlocked(state: AthleteState, feature: FeatureId): boolean {
  return state.discovery.guidanceSkipped || state.discovery.unlockedIds.includes(feature);
}

export function markFeatureSeen(state: AthleteState, feature: FeatureId): AthleteState {
  if (state.discovery.seenIds.includes(feature)) return state;
  return {
    ...state,
    discovery: {
      ...state.discovery,
      seenIds: [...state.discovery.seenIds, feature],
    },
  };
}

export function setGuidanceSkipped(state: AthleteState, skipped: boolean): AthleteState {
  const nextDiscovery: DiscoveryState = {
    ...state.discovery,
    guidanceSkipped: skipped,
    unlockedIds: skipped ? [...ALL_FEATURE_IDS] : state.discovery.unlockedIds,
    seenIds: skipped ? [...ALL_FEATURE_IDS] : state.discovery.seenIds,
  };
  return {
    ...state,
    discovery: nextDiscovery,
  };
}

/**
 * Stable, zero-shift bottom navigation order: Home | Town | Court | Athlete.
 * Hidden at Minute-0 until the player completes their first shift or training (or skips guidance).
 */
export function getUnlockedNavTabs(state: AthleteState): NavTabId[] {
  if (state.discovery.guidanceSkipped) {
    return ['home', 'town', 'court', 'athlete'];
  }
  const tabs: NavTabId[] = ['home'];
  if (isFeatureUnlocked(state, 'pro_shop')) tabs.push('town');
  if (isFeatureUnlocked(state, 'court_preview')) tabs.push('court');
  if (isFeatureUnlocked(state, 'athlete_sheet')) tabs.push('athlete');
  return tabs.length > 1 ? tabs : [];
}
