/** How a point ended, in words a person who has never played padel understands. English only for now; other languages keep their text. */
type T = (en: string, ru: string) => string;
const PLAIN: Readonly<Record<string, string>> = {
  'Wall or fence before bounce': 'missed the court',
  'Landed on own side': 'did not cross the net',
  'Hit own fence': 'hit their own fence',
  'Into the net': 'into the net',
  'Net contact': 'Touched the net',
  'Second bounce': 'Nobody got to it',
  'second bounce': 'nobody got to it',
};
export const pointWords = (t: T): T => (en, ru) => t(Object.hasOwn(PLAIN, en) ? PLAIN[en]! : en, ru);
