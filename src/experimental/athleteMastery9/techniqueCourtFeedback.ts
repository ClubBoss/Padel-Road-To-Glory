import type { TechniqueIdV1 } from './techniqueRegistryV1';
import { isTechniqueCareer, RACKET_SPORTING_CHOICE_CAREER_V1, RACKET_MANUAL_CATALOGUE_CAREER_V1, RACKET_MANUAL_GLASS_CAREER_V1 } from '../livePractice/simulation';
import { validTechniqueCareerSetup, type ScaleId, type SportingSetup } from '../livePractice/sportingSetup';
import { ordinaryAppliedTechnique } from '../talentV03/ordinaryTechniqueContact';

export type EvidencedTechniqueId =
  | 'soft_angle'
  | 'net_rush'
  | 'flat_drive'
  | 'overhead_finish'
  | 'glass_counter'
  | 'reset_lob'
  | 'patient_bandeja';

export interface TechniqueCourtCueMeta {
  readonly id: EvidencedTechniqueId;
  readonly element: 'water' | 'air' | 'fire' | 'fire_air' | 'air_earth' | 'earth' | 'water_earth';
  readonly glyph: string;
  readonly accent: string;
  readonly enHint: string;
  readonly ruHint: string;
}

const TECHNIQUE_CUE_META: Readonly<Record<EvidencedTechniqueId, TechniqueCourtCueMeta>> = {
  soft_angle: {
    id: 'soft_angle',
    element: 'water',
    glyph: '💧',
    accent: '#67e8f9',
    enHint: 'Short diagonal',
    ruHint: 'Короткая диагональ',
  },
  net_rush: {
    id: 'net_rush',
    element: 'air',
    glyph: '💨',
    accent: '#86efac',
    enHint: 'Front-corner volley',
    ruHint: 'Угол у сетки',
  },
  flat_drive: {
    id: 'flat_drive',
    element: 'fire',
    glyph: '🔥',
    accent: '#fb923c',
    enHint: 'Flat pace drive',
    ruHint: 'Плоский драйв',
  },
  overhead_finish: {
    id: 'overhead_finish',
    element: 'fire_air',
    glyph: '⚡',
    accent: '#fde047',
    enHint: 'Overhead smash',
    ruHint: 'Добивание сверху',
  },
  glass_counter: {
    id: 'glass_counter',
    element: 'air_earth',
    glyph: '🛡️',
    accent: '#5eead4',
    enHint: 'Deep glass counter',
    ruHint: 'Контратака от стекла',
  },
  reset_lob: {
    id: 'reset_lob',
    element: 'earth',
    glyph: '⛰️',
    accent: '#d6b27c',
    enHint: 'Lob to recover',
    ruHint: 'Свеча: время вернуться',
  },
  patient_bandeja: {
    id: 'patient_bandeja',
    element: 'water_earth',
    glyph: '🌊',
    accent: '#93c5fd',
    enHint: 'Safe deep bandeja',
    ruHint: 'Бандеха в глубину',
  },
};

export function isEvidencedTechniqueId(id: TechniqueIdV1 | undefined): id is EvidencedTechniqueId {
  return id !== undefined && Object.hasOwn(TECHNIQUE_CUE_META, id);
}

export function techniqueCourtCueMeta(id: TechniqueIdV1 | undefined): TechniqueCourtCueMeta | undefined {
  return isEvidencedTechniqueId(id) ? TECHNIQUE_CUE_META[id] : undefined;
}

/**
 * Strictly authoritative on-court technique cue resolver.
 * Returns court cue metadata ONLY when the authoritative simulation event
 * actually applied an admitted technique from the frozen ordinary Live loadout.
 * Manual Glass Counter requires its separately versioned witnessed contact.
 * Other Manual shots, ordinary contacts and opponent/partner hits have no technique cue.
 */
export function techniqueCourtFeedbackForEvent(
  event: { kind: string; actor?: unknown; technique?: unknown; incoming?: unknown; requested?: unknown },
  context: { ordinary: boolean; execution: unknown; setup?: SportingSetup; scale: ScaleId },
): TechniqueCourtCueMeta | undefined {
  const { ordinary, execution, setup, scale } = context;
  if (!ordinary || !isTechniqueCareer(execution) ||
      !setup || !validTechniqueCareerSetup(setup, scale) ||
      typeof event.incoming !== 'number' || !Number.isFinite(event.incoming) || event.incoming <= 0) return;
  if (event.requested !== undefined && execution !== RACKET_SPORTING_CHOICE_CAREER_V1 && execution !== RACKET_MANUAL_GLASS_CAREER_V1 && execution !== RACKET_MANUAL_CATALOGUE_CAREER_V1) return;
  if ((execution===RACKET_SPORTING_CHOICE_CAREER_V1)!==(setup.manualServiceCareerV1===6)) return;
  const applied = ordinaryAppliedTechnique(event, setup);
  return techniqueCourtCueMeta(applied);
}
