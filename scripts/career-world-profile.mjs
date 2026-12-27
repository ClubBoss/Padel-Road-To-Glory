import { localCareerUrl } from './local-career-profile.mjs';

/** The one Career World profile, the same union that `--unified-premium-career-world-v1` starts. */
export const careerWorldUrl = ({ port = 6306, lang = 'en' } = {}) => localCareerUrl({
  port, lang, profile: 'full', careerWorld: true, unifiedCareerWorldV1: 1, club4ChangeoverV1: 1, unifiedPremiumTestV1: 1,
  careerReputation: true, worldDraw: 1, rarityOverlap: 1, authoredKitMotion: true, visualPilot: true, manualServiceCareer: 6,
  racketRoles: 1, regionalRotation: 1, collectionMastery: 2, premiumSport4: true, visionLongTerm: 7, visionControlJourney: true,
  assistedManual: true, premiumJourney: 3, unifiedA633V2: true, unifiedA633: true, clubRevisit: true, incremental3: true,
  economyPilot: true, unifiedAlpha: true, closedAlpha: true, staminaCareer: true, careerMastery: true,
});
/** The profile's address marks without a language. */
export function careerWorldMarks() {
  const marks = careerWorldUrl().searchParams;
  marks.delete('lang');
  // Presentation for this player-test archive only. No rule/save profile mark changes.
  marks.set('flightRead','comet');
  marks.set('aimRead','range');
  marks.set('guide','off'); // No predictive floor marker by default; the actual trail is not an assist.
  return marks.toString();
}
