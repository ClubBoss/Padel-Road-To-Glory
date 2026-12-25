import { resolveX3PairArt } from '../waveX3/waveX3Assets';

/** The portrait of one player of a pair, when that pair has portraits. */
export const pairFace = (pair: string, second: boolean): string | undefined => {
  const art = resolveX3PairArt(pair, true, true, true);
  return art.kind === 'busts' ? second ? art.thumbB : art.thumbA : undefined;
};
