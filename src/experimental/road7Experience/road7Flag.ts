import './worldFirst.css';
import { unifiedAlphaVisualWorldEnabled } from '../visualWorld/visualWorldAssets';

/**
 * Strict validated Unified profile gate for the Road to 7.0 Premium Game Experience layer.
 * Active strictly in the two validated Unified profiles (`unifiedAlpha` and `unifiedA633`),
 * leaving all legacy profiles, PR98/99/100 routes, and default builds completely untouched.
 */
export function road7ExperienceEnabled(): boolean {
  return unifiedAlphaVisualWorldEnabled();
}
