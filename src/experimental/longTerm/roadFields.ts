/**
 * How strong the pairs of each club are on the road to the Crown, Unified Alpha TEST only (docs/unified-alpha-challenge.md).
 *
 * The cards stay as they are. A field says what the club's pairs have gained since their card was written: the same new gear
 * and skills that the athlete can have now. It is fixed by the club and by who the pair is, and never by the athlete, the
 * number of sets or earlier results, so training, gear and skills keep their full worth.
 *
 * `rise` is in court units of depthLaw.ts (one unit is about 58 rating points between two pairs). `points` is the same gain in
 * the points of a card, whole numbers, for the rating and for the games between other pairs. The first club never changes.
 */
export const ROAD_ROLES = ['pair', 'champion', 'final'] as const;
/** `pair`: regulars and visitors. `champion`: the club champion in an Open. `final`: the same pair in the Championship final. */
export type RoadRole = typeof ROAD_ROLES[number];
type PerClub = readonly [number, number, number, number];
export const ROAD_FIELDS = {
  /** The cards alone: what PR 374 played. The control. */
  card: { pair: [0, 0, 0, 0], champion: [0, 0, 0, 0], final: [0, 0, 0, 0] },
  /** Every pair of clubs 2-4 gains the same. */
  even: { pair: [0, 4, 4, 4], champion: [0, 4, 4, 4], final: [0, 4, 4, 3] },
  /** The gain grows from club to club and the champions stand out. */
  ladder: { pair: [0, 2.5, 5, 4.5], champion: [0, 3.5, 6, 5.5], final: [0, 4.5, 6.5, 3.5] },
  /** Almost only the champions. */
  champions: { pair: [0, 0, 1, 1], champion: [0, 5, 6, 5.5], final: [0, 6, 7, 4] },
} as const satisfies Record<string, Record<RoadRole, PerClub>>;
export type RoadFieldId = keyof typeof ROAD_FIELDS;
/** What the Unified Alpha TEST plays: the owner's choice of 1 January 2027, for this TEST only. */
export const ALPHA_ROAD_FIELD: RoadFieldId = 'ladder';
export const isRoadField = (id: unknown): id is RoadFieldId => typeof id === 'string' && Object.hasOwn(ROAD_FIELDS, id);

/** Card points that one court unit is worth at the level of each club's cards. */
const POINTS: PerClub = [3, 3.5, 4.5, 5.5];
export const roadRise = (field: RoadFieldId | undefined, chapter: number, role: RoadRole): number => field ? ROAD_FIELDS[field][role][chapter] ?? 0 : 0;
export const roadPoints = (field: RoadFieldId | undefined, chapter: number, role: RoadRole): number => Math.round(roadRise(field, chapter, role) * (POINTS[chapter] ?? 0));
