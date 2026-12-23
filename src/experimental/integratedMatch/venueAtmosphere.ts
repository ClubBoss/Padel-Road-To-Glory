import { COURT_WORLD } from './courtProjection';
import { serviceSideSign } from '../livePractice/serviceSideV3';
import { resolveTournamentPennant, type TournamentPennant } from './tournamentIdentity';

export type VenueArenaEvent = 'glass' | 'overhead' | 'precision';

export interface CourtVenueSpec {
  readonly frontierIndex: number;
  readonly champion?: boolean;
  readonly arenaEvent?: VenueArenaEvent;
  /** Visual-only lighting variant of the actual final-club venue. */
  readonly rankedStage?:'league'|'open'|'regional'|'national'|'world';
}

export interface VenueAtmospherePalette {
  readonly id: 'municipal' | 'regional_clay' | 'coastal' | 'champions_arena';
  readonly indoor: boolean;
  readonly backdropFill: string;
  readonly lampInner: string;
  readonly lampMid: string;
  readonly lampOuter: string;
  readonly lampPeakAlpha: number;
  readonly sheenInner: string;
  readonly sheenMid: string;
  readonly perimeterWash?: string;
  readonly vignetteEdge: string;
  readonly vignetteAlpha: number;
  readonly spotlightBeams: boolean;
  readonly netPostColor: string;
  readonly netPostAccent?: string;
  readonly glazeTop: string;
  readonly glazeBottom: string;
  readonly glazeLine: string;
  readonly eventPennant?: TournamentPennant;
}

const VENUE_PALETTES: readonly VenueAtmospherePalette[] = [
  // 0 · Municipal Club — warm indoor tungsten over classic cobalt turf & brick surround
  {
    id: 'municipal',
    indoor: true,
    backdropFill: '#12181c',
    lampInner: '255, 208, 132',
    lampMid: '255, 190, 108',
    lampOuter: '255, 190, 108',
    lampPeakAlpha: 0.095,
    sheenInner: 'rgba(130, 218, 246, 0.07)',
    sheenMid: 'rgba(72, 166, 208, 0.025)',
    vignetteEdge: '6, 12, 22',
    vignetteAlpha: 0.22,
    spotlightBeams: false,
    netPostColor: 'rgba(28, 42, 58, 0.85)',
    glazeTop: 'rgba(170, 224, 248, 0.14)',
    glazeBottom: 'rgba(120, 195, 226, 0.11)',
    glazeLine: 'rgba(210, 240, 255, 0.24)',
  },
  // 1 · Regional Clay Circuit — warm sunlit clay surround with golden daylight canopy
  {
    id: 'regional_clay',
    indoor: false,
    backdropFill: '#1c1512',
    lampInner: '255, 224, 158',
    lampMid: '238, 162, 104',
    lampOuter: '220, 124, 72',
    lampPeakAlpha: 0.145,
    sheenInner: 'rgba(244, 186, 126, 0.085)',
    sheenMid: 'rgba(186, 112, 74, 0.035)',
    perimeterWash: 'rgba(186, 92, 52, 0.13)',
    vignetteEdge: '28, 14, 10',
    vignetteAlpha: 0.24,
    spotlightBeams: false,
    netPostColor: 'rgba(54, 34, 26, 0.88)',
    netPostAccent: 'rgba(232, 154, 96, 0.82)',
    glazeTop: 'rgba(252, 220, 182, 0.15)',
    glazeBottom: 'rgba(220, 162, 116, 0.11)',
    glazeLine: 'rgba(255, 232, 198, 0.28)',
  },
  // 2 · Coastal Masters — crisp coastal daylight wash & sea-breeze aquamarine specular sheen
  {
    id: 'coastal',
    indoor: false,
    backdropFill: '#0f1b22',
    lampInner: '216, 244, 255',
    lampMid: '132, 214, 234',
    lampOuter: '88, 184, 214',
    lampPeakAlpha: 0.14,
    sheenInner: 'rgba(126, 234, 232, 0.095)',
    sheenMid: 'rgba(74, 192, 206, 0.038)',
    perimeterWash: 'rgba(52, 148, 174, 0.11)',
    vignetteEdge: '8, 22, 32',
    vignetteAlpha: 0.19,
    spotlightBeams: false,
    netPostColor: 'rgba(24, 52, 66, 0.88)',
    netPostAccent: 'rgba(136, 228, 230, 0.82)',
    glazeTop: 'rgba(188, 244, 255, 0.17)',
    glazeBottom: 'rgba(116, 218, 236, 0.12)',
    glazeLine: 'rgba(218, 250, 255, 0.30)',
  },
  // 3 · Champions Arena — night stadium dual spotlights, royal indigo depth & gold trim
  {
    id: 'champions_arena',
    indoor: true,
    backdropFill: '#0c101b',
    lampInner: '255, 232, 176',
    lampMid: '176, 196, 255',
    lampOuter: '96, 122, 214',
    lampPeakAlpha: 0.13,
    sheenInner: 'rgba(166, 204, 255, 0.08)',
    sheenMid: 'rgba(84, 126, 214, 0.035)',
    perimeterWash: 'rgba(38, 46, 112, 0.15)',
    vignetteEdge: '6, 8, 22',
    vignetteAlpha: 0.3,
    spotlightBeams: true,
    netPostColor: 'rgba(20, 28, 48, 0.92)',
    netPostAccent: 'rgba(246, 206, 118, 0.92)',
    glazeTop: 'rgba(216, 228, 255, 0.16)',
    glazeBottom: 'rgba(154, 184, 246, 0.11)',
    glazeLine: 'rgba(246, 216, 148, 0.34)',
  },
];

const VENUE_NAMES = {
  en: ['Municipal Club', 'Regional Clay Circuit', 'Coastal Masters', 'Champions Arena'],
  ru: ['Муниципальный клуб', 'Региональный грунт', 'Прибрежный Мастерс', 'Арена чемпионов'],
} as const;

const ARENA_LABELS = {
  en: { glass: 'Glass Cup', overhead: 'Overhead Cup', precision: 'Precision Cup' },
  ru: { glass: 'Кубок стекла', overhead: 'Кубок над головой', precision: 'Кубок точности' },
} as const;

export function resolveVenueAtmosphere(venue?: CourtVenueSpec): VenueAtmospherePalette {
  const index = Math.max(0, Math.min(VENUE_PALETTES.length - 1, venue?.frontierIndex ?? 0));
  const base = VENUE_PALETTES[index]!;
  if(index===3&&venue?.rankedStage==='national')return {...base,backdropFill:'#0d1b26',lampInner:'188, 242, 252',lampMid:'117, 205, 229',
    lampOuter:'67, 142, 176',perimeterWash:'rgba(31, 93, 120, 0.15)',netPostAccent:'rgba(156, 230, 237, 0.90)',glazeLine:'rgba(201, 241, 245, 0.34)',eventPennant:resolveTournamentPennant('national')};
  if(index===3&&venue?.rankedStage==='world')return {...base,backdropFill:'#141324',lampInner:'255, 238, 174',lampMid:'225, 193, 155',
    perimeterWash:'rgba(88, 62, 119, 0.17)',netPostAccent:'rgba(255, 220, 126, 0.94)',glazeLine:'rgba(255, 231, 170, 0.34)',eventPennant:resolveTournamentPennant('world')};
  // The host remains the actual club. Local event distinction is ceremonial
  // trim only, never a different sporting court or a fake arena.
  if(venue?.rankedStage==='league')return {...base,netPostAccent:'rgba(153, 193, 241, 0.9)',eventPennant:resolveTournamentPennant('league')};
  if(venue?.rankedStage==='open')return {...base,netPostAccent:'rgba(124, 226, 207, 0.9)',eventPennant:resolveTournamentPennant('open')};
  if(venue?.rankedStage==='regional')return {...base,lampInner:'255, 232, 178',netPostAccent:'rgba(246, 218, 134, 0.94)',eventPennant:resolveTournamentPennant('regional'),spotlightBeams:true};
  if (!venue?.champion && !venue?.arenaEvent) return base;
  return {
    ...base,
    spotlightBeams: true,
    netPostAccent: 'rgba(246, 208, 122, 0.94)',
    glazeLine: 'rgba(248, 222, 156, 0.34)',
  };
}

export function venueIsIndoor(venue?: CourtVenueSpec): boolean {
  return resolveVenueAtmosphere(venue).indoor;
}

export function venueCourtLabel(
  venue: CourtVenueSpec,
  locale: 'en' | 'ru',
  exhibition = false,
): string {
  const names = VENUE_NAMES[locale];
  const index = Math.max(0, Math.min(names.length - 1, venue.frontierIndex));
  const club = names[index]!;
  if (venue.arenaEvent) {
    return `${club} · ${ARENA_LABELS[locale][venue.arenaEvent]}`;
  }
  if (venue.champion) {
    return `${club} · ${locale === 'ru' ? 'Титул' : 'Title'}`;
  }
  if (exhibition) {
    return `${club} · ${locale === 'ru' ? 'Показательный' : 'Exhibition'}`;
  }
  return club;
}

export interface WorldPointXZ {
  readonly x: number;
  readonly z: number;
}

/**
 * Diagonal service box on the receiving half of the 20×10 m court.
 * Follow the exact running kernel: legacy camera-relative or V3 FIP server-relative.
 */
export function serviceBoxCorners(serve: { server: string; deuce: boolean; serverRelative?: true }): readonly [WorldPointXZ, WorldPointXZ, WorldPointXZ, WorldPointXZ] {
  const nearServes = serve.server === 'alex' || serve.server === 'mateo';
  const sign = serviceSideSign(serve.server, serve.deuce, serve.serverRelative === true);
  const targetX0 = sign > 0 ? -COURT_WORLD.HALF_W : 0;
  const targetX1 = sign > 0 ? 0 : COURT_WORLD.HALF_W;
  const zNet = nearServes ? -0.15 : 0.15;
  const zService = nearServes ? -COURT_WORLD.SERVICE_LINE_Z : COURT_WORLD.SERVICE_LINE_Z;
  return [
    { x: targetX0 + 0.12, z: zNet },
    { x: targetX1 - 0.12, z: zNet },
    { x: targetX1 - 0.12, z: zService },
    { x: targetX0 + 0.12, z: zService },
  ];
}
