import type { HeroKitColor } from '../integratedMatch/contract';
import type { HeroLook } from '../heroLook/heroLook';

/** Frozen presentation from the owning career, never included in sporting setup. */
export type LiveAthleteIdentity = Readonly<{ name?: string; kitColor?: HeroKitColor; look?: HeroLook }>;
