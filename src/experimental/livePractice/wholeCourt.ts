/**
 * Career World TEST, whole court 1: league, cup, national, world and club-evening sets give the hand everything an ordinary set
 * gives: the own serve, every equipped technique played by hand, the chosen side for the aim. Before, only ordinary sets had them,
 * so the matches that count most were played on an older court. A set without the mark replays as before. See docs/whole-court-1.md.
 */
export type WholeCourtMark = { readonly wholeCourtV1?: 1 };
type EventSet = WholeCourtMark & { readonly champion?: unknown; readonly manualServiceCareerV1?: unknown; readonly rankedEventV1?: unknown; readonly rankedCupEventV1?: unknown; readonly worldCourtV1?: unknown; readonly clubRevisitV1?: unknown };
export const hasWholeCourtMark = (v: unknown): boolean => Boolean(v && typeof v === 'object' && Object.hasOwn(v, 'wholeCourtV1'));
/** A set that belongs to a competition or an earlier club. */
export const isEventSet = (v: EventSet): boolean => Boolean(v.rankedEventV1 || v.rankedCupEventV1 || v.worldCourtV1 || v.clubRevisitV1);
/** The mark belongs to event sets and to title finals and cups, always together with the current hand controls. */
export const isWholeCourt = (v: EventSet): boolean => v.wholeCourtV1 === 1 && v.manualServiceCareerV1 === 6 && (v.champion === true) !== isEventSet(v);
/** An ordinary or event set, or a title final or cup on the whole court. An unmarked champion match keeps its own older court. */
export const onCurrentCourt = (v: EventSet): boolean => v.champion === false || v.champion === true && isWholeCourt(v);
