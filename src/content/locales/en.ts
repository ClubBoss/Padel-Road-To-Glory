/**
 * Centralized English localization dictionary for Padel: Road to Glory.
 */

export const EN_LOCALE: Record<string, string> = {
  'app.title': 'Padel: Road to Glory',
  'app.subtitle': 'Amateur to Champion · Cozy Pixel Career RPG',
  'app.disclaimer':
    'Fictional sports career progression. All club earnings, gear purchases, and ratings exist purely in-game.',

  'nav.home': 'Home',
  'nav.town': 'Town',
  'nav.court': 'Court',
  'nav.athlete': 'Athlete',

  'axis.power': 'Power',
  'axis.agility': 'Agility',
  'axis.control': 'Control',

  'readiness.energy': 'Energy',
  'readiness.nutrition': 'Fuel',
  'readiness.morale': 'Morale',
  'readiness.fatigue': 'Fatigue',

  'skill.court_technique': 'Court Technique',
  'skill.power_hitting': 'Power Hitting',
  'skill.footwork_speed': 'Footwork Speed',
  'skill.tactical_iq': 'Tactical IQ',
  'skill.partner_sync': 'Partner Sync',
  'skill.conditioning': 'Conditioning',

  'archetype.power_attacker': 'Power Attacker',
  'archetype.mobile_defender': 'Mobile Defender',
  'archetype.technical_controller': 'Technical Controller',

  'side.left': 'Left (Revés)',
  'side.right': 'Right (Drive)',

  'slot.racket': 'Racket',
  'slot.bed': 'Recovery Bed',
  'slot.training_gear': 'Home Gear',
  'slot.desk': 'Tactics Desk',
  'slot.decor': 'Room Space',

  'action.start': 'Start',
  'action.queue': 'Queue',
  'action.stop': 'Stop',
  'action.cancel': 'Cancel',
  'action.order': 'Order Delivery',
  'action.equip': 'Equip',
  'action.equipped': 'Equipped',

  'banner.offline_title': 'Welcome back to your apartment',
  'banner.offline_capped': 'Offline progress capped at 8 hours.',
  'banner.reserve_note': 'Your $50 living reserve stays protected.',
};

export function t(key: string): string {
  return EN_LOCALE[key] ?? key;
}
