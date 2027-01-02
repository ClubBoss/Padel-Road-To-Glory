import { arenaWinTourTestRoute } from './arenaWinTourTest';
import { returnStreakTest } from './returnStreak';
import { rivalIdentityTest } from './rivalIdentity';
import { ratingTest, roadTest } from './ratingTest';
import { alphaStorageSuffix, alphaTest, worldRatingProfile } from './alphaTest';
/** Two careers live side by side on one phone: the main one and the Living Home trial, each in its own database. This is only about which one opens. */
export const OPEN_CAREER_KEY = 'padel_rtg_open_career_v1';
export const TRIAL_ADDRESS = '/?career=living';
/** The release page answers the address (scripts/release-page.mjs); every other build has the mark in the address itself. */
export const onTrial = (): boolean => { try { return new URLSearchParams(location.search).get('livingHomeV1') === '1'; } catch { return false; } };
/** The home-screen icon always asks for `/`, so the choice is remembered: the career that was open last opens again. */
export function openCareer(trial: boolean): void {
  try { if (trial) localStorage.setItem(OPEN_CAREER_KEY, 'living'); else localStorage.removeItem(OPEN_CAREER_KEY); } catch { /* The address still opens the right one this time. */ }
  // Not a step in the history: a swipe back must not land in the other career.
  location.replace(trial ? TRIAL_ADDRESS : '/');
}
/** Small notes the phone keeps for one career at a time. The trial has its own, or a visit there would make the main career forget its unopened cases. */
function rarityNote(){try{const q=new URLSearchParams(location.search);if(q.get('equipmentBalanceTest')==='1'||q.get('athleteIntegrationTest')==='1')return 8;const f=q.get('rarityPoolTest');return f==='7'?7:f==='6'?6:f==='5'?5:f==='4'?4:f==='3'?3:f==='2'?2:f==='1'?1:0;}catch{return 0;}}
const skillWebNote=()=>{try{const q=new URLSearchParams(location.search);return q.get('skillWebTest')==='1'||q.get('athleteIntegrationTest')==='1';}catch{return false;}};
export const careerNoteKey = (key: string, trial = onTrial(),rarity=rarityNote(),skill=skillWebNote(),lawTest=arenaWinTourTestRoute(),rated=ratingTest(),road=roadTest(),alpha=alphaTest(),world=worldRatingProfile()): string => alpha?key+alphaStorageSuffix(world):lawTest?`${key}_arena_win_tour_test_v1`:road?`${key}_pre_crown_road_v2`:skill&&rarity===8?`${key}_athlete_integration_test_v1`:skill?`${key}_skill_web_test_v1`:rarity===8?`${key}_equipment_balance_test_v1`:rarity===7?`${key}_six_rarity_test_v7`:rarity===6?`${key}_six_rarity_test_v6`:rarity===5?`${key}_six_rarity_test_v5`:rarity===4?`${key}_six_rarity_test_v4`:rarity===3?`${key}_six_rarity_test_v3`:rarity===2?`${key}_six_rarity_test_v2`:rarity?`${key}_six_rarity_test`:trial ? `${key}_living` : returnStreakTest() ? `${key}_return_streak_test` : rivalIdentityTest() ? `${key}_rival_identity_test` : rated ? `${key}_rating_test` : key;
