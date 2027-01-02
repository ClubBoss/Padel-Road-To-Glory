import { alphaTest } from './alphaTest';

/** The historical club-four Crown identifier and all sporting rules remain unchanged.
 * Only its English presentation in the admitted Unified Alpha TEST uses Arena title.
 * The World Cup is the sole Crown; call this only for OLD club-four terminology. */
export function arenaCopy(text: string, enabled = alphaTest()): string {
  if (!enabled) return text;
  // Genuine final recognition is emitted by verified cup receipts, never re-label it as Arena.
  if (text.includes('World Cup · Crown') || text==='Crown Champion' || text==='Real final won · Crown Champion') return text;
  return text
    .replace(/Road to the Crown/g, 'Club Championships')
    .replace(/The Crown: all four club titles/g, 'Arena Champion: all four club titles')
    .replace(/The Crown: win all four club titles/g, 'Arena Championship: win all four club titles')
    .replace(/Crown won: all/g, 'Arena Champion: all')
    .replace(/Crown champions/g, 'Arena champions')
    .replace(/Crown champion/gi, 'Arena Champion')
    .replace(/After the Crown/g, 'After the Arena Championship')
    .replace(/after (?:the )?Crown/g, 'after the Arena Championship')
    .replace(/Post-Crown/g, 'Post-Arena')
    .replace(/post-Crown/g, 'post-Arena')
    .replace(/Crown Mastery/g, 'Arena Mastery')
    .replace(/Crown Club Series/g, 'Arena Club Series')
    .replace(/Titles and the Crown/g, 'Club Championships')
    .replace(/Crown challenger/g, 'Arena challenger')
    .replace(/Crown pairs/g, 'Arena challenger pairs')
    .replace(/Crown in/g, 'Arena challenge in')
    .replace(/Next stage: the Crown/g, 'Next stage: Arena Champion')
    .replace(/Crown complete/g, 'Club Championships complete')
    .replace(/\bCrown\b/g, 'Arena title');
}
export const arenaPair = (pair: readonly [string,string]): readonly [string,string] => [arenaCopy(pair[0]), pair[1]];
