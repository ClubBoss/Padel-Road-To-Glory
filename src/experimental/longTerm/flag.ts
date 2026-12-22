/** Vision Long-Term RPG TEST, separately marked save on exact Vision Control.
 * Old Claude Mastery Long-Term donor remains a research checkout, not admitted here. */
export const LONG_TERM_FLAG = 'visionLongTerm1';
export const LONG_TERM_DB_SUFFIX = '_vision_long_term_test_v1';
export const longTermRequested = (q: URLSearchParams) => ['1','2','3','4','5','6','7'].includes(q.get(LONG_TERM_FLAG)??'');
export const longTermEnabled = (q: URLSearchParams) =>
  longTermRequested(q) && q.getAll(LONG_TERM_FLAG).length === 1 &&
  q.get('premiumJourney1') === '3' && q.get('premiumVisionControl1') === '1' &&
  q.get('assistedManual1') === '1' && !q.has('longTermRpg1');

/** Explicit local successor only; the previously sealed Ranked Pro profile remains separate. */
export const premiumSport4Enabled = (q:URLSearchParams) => longTermEnabled(q) && q.get(LONG_TERM_FLAG)==='7' && q.getAll('premiumSport41').length===1 && q.get('premiumSport41')==='1';
