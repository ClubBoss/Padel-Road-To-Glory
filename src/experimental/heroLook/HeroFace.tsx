import { useCallback, useEffect, useLayoutEffect, useState, useSyncExternalStore, type ComponentProps } from 'react';
import { ALEX_X3_BUST, ALEX_X3_BUST_THUMB } from '../waveX3/waveX3Assets';
import { hasLookMask, paintedPicture } from './heroArt';
import { isPainted, lookId, PAINTED, readHeroLook, writeHeroLook, type HeroLook } from './heroLook';

/** The look of the career on screen. One career is open at a time, and its court and result are shown after its own screen has gone. */
let shown: HeroLook = PAINTED;
const listeners = new Set<() => void>();
const show = (look: HeroLook) => { if (lookId(look) === lookId(shown)) return; shown = look; listeners.forEach(l => l()); };
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export const useHeroLook = (): HeroLook => useSyncExternalStore(subscribe, () => shown, () => PAINTED);

/** The open career's own choice. `chosen` stays undefined until the player has picked once; without a key everyone sees the painted hero. */
export function useHeroLookChoice(key: string | undefined) {
  const [chosen, setChosen] = useState(() => readHeroLook(key)), [from, setFrom] = useState(key);
  if (from !== key) { setFrom(key); setChosen(readHeroLook(key)); }
  useLayoutEffect(() => { show(chosen ?? PAINTED); }, [chosen]);
  const choose = useCallback((look: HeroLook) => { if (!key) return false; const kept = writeHeroLook(key, look); setChosen(look); return kept; }, [key]);
  return { chosen, choose };
}

const drawn = new Map<string, string>();
const BLANK = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
/** Address of the hero's portrait in the player's colours. It is empty for the moment of the first drawing, never somebody else's face. */
export function useHeroFace(src: string = ALEX_X3_BUST_THUMB, given?: HeroLook): string {
  const own = useHeroLook(), look = given ?? own, key = `${src}|${lookId(look)}`, [, redraw] = useState(''), plain = isPainted(look) || !hasLookMask(src);
  useEffect(() => {
    if (plain || drawn.has(key)) return;
    let live = true;
    paintedPicture(src, look)!.then(canvas => canvas.toDataURL(), () => src).then(url => { drawn.set(key, url); if (live) redraw(key); });
    return () => { live = false; };
  }, [key, plain]);
  return plain ? src : drawn.get(key) ?? BLANK;
}

export function HeroFace({ full = false, look, alt = '', ...img }: Omit<ComponentProps<'img'>, 'src'> & { full?: boolean; look?: HeroLook }) {
  return <img src={useHeroFace(full ? ALEX_X3_BUST : ALEX_X3_BUST_THUMB, look)} alt={alt} {...img} />;
}
