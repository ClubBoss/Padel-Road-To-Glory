import { ACTIVITIES_CATALOG } from '../../content/catalogs/gameCatalog';
import { partnerActivityBlocker,PARTNER_DRILLS,SOCIAL_RECOVERY } from './pairHistory';
import { isFeatureUnlocked } from '../discovery/discovery';
import type { AthleteState } from '../types';

export const TOWN_PLACES = [
  { id: 'home', name: 'Home', subtitle: 'Rest and refuel', activities: ['rest_bed_recovery', 'eat_pantry_bowl', 'train_strength_circuit', 'train_home_ball_control'], feature: 'room_home' },
  { id: 'cafe', name: 'Cafe', subtitle: 'Earn and eat', activities: ['work_cafe_shift', 'eat_recovery_meal'], feature: 'work_and_needs' },
  { id: 'gym', name: 'Gym', subtitle: 'Build power', activities: ['train_explosive_gym'], feature: 'training_drills' },
  { id: 'park', name: 'Park', subtitle: 'Footwork and mobility', activities: ['train_park_run', 'rest_stretch_walk', 'train_agility_ladder'], feature: 'training_drills' },
  { id: 'club', name: 'Padel club', subtitle: 'Train and compete', activities: ['work_club_clinic', 'train_wall_drills', 'train_bandeja_clinic', 'train_net_patterns', 'train_glass_transition', 'train_return_patterns', 'train_partner_session',...Object.values(PARTNER_DRILLS),SOCIAL_RECOVERY], feature: 'court_preview' },
  { id: 'shop', name: 'Pro shop', subtitle: 'Equipment and upgrades', activities: ['work_proshop_desk'], feature: 'pro_shop' },
] as const;
export type TownPlaceId = typeof TOWN_PLACES[number]['id'];
export function townPlaces(state: AthleteState) {
  return TOWN_PLACES.map(place => ({ ...place, unlocked: isFeatureUnlocked(state, place.feature),
    activities: place.activities.map(id => ACTIVITIES_CATALOG[id]!).filter(a=>Boolean(a)&&!partnerActivityBlocker(state,a.id)) }));
}
