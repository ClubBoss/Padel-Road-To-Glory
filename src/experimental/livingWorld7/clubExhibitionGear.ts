import type { ArchiveLoadout } from '../bplus/archive';
import type { DeltaState } from '../w19/deltaEngine';

const COMMON = {
  racket: '1:racket:common', shoes: '3:shoes:common',
  overgrip: '2:overgrip:rare', wristband: '4:wristband:common',
} as const;
const KITS = {
  reach: { ...COMMON, jersey: '1:jersey:common', shorts: '4:shorts:common' },
  placement: { ...COMMON, jersey: '3:jersey:common', shorts: '2:shorts:common' },
} satisfies Record<string, ArchiveLoadout>;

export type ClubExhibitionGear = keyof typeof KITS;

export function clubExhibitionGearOptions(state: DeltaState, search: string, hostname: string): readonly ClubExhibitionGear[] {
  if (hostname !== 'localhost' && hostname !== '127.0.0.1' && hostname !== '[::1]') return [];
  const flags = new URLSearchParams(search);
  if (flags.getAll('clubExhibition1').join() !== '1' || flags.getAll('clubGearTrial1').join() !== '1' ||
      flags.has('offline') || flags.has('localoffline') || state.archive?.mode !== 'sport-stable') return [];
  const owned = state.archive.owned;
  return Object.values(KITS).every(kit => Object.values(kit).every(id => owned.includes(id))) ? ['reach', 'placement'] : [];
}

export function clubExhibitionGearLoadout(state: DeltaState, search: string, hostname: string, choice: ClubExhibitionGear): ArchiveLoadout | undefined {
  return clubExhibitionGearOptions(state, search, hostname).includes(choice) ? { ...KITS[choice] } : undefined;
}
