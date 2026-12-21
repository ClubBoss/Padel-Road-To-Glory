import { crownMasteryEnabled } from '../livingWorld7/crownMasteryFlag';

/** Element training challenger (Long-Term Progression 2.0, for SigmaDot/Manager review). Loopback Crown Mastery
 * career only, on its own save namespace; never the stable default career. */
export const ELEMENT_TRAINING_FLAG = 'elementTraining1';
export const ELEMENT_TRAINING_DB_SUFFIX = '_element_training_v1';
export function elementTrainingEnabled(path: string, host: string, query: URLSearchParams) {
  return crownMasteryEnabled(path, host, query) && !['a633Career1','respec1','titleCase1'].some(flag=>query.has(flag)) &&
    query.getAll(ELEMENT_TRAINING_FLAG).length === 1 && query.get(ELEMENT_TRAINING_FLAG) === '1';
}
