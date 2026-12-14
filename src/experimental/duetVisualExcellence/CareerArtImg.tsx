import { useState, type ImgHTMLAttributes, type ReactNode } from 'react';

/** Duet career art that steps aside for the existing icon if its file cannot load (offline gap, missing asset). */
export function CareerArtImg({ fallback, src, alt = '', ...img }: Omit<ImgHTMLAttributes<HTMLImageElement>, 'onError' | 'src'> & { src: string; fallback: ReactNode }) {
  const [failed, setFailed] = useState<string>();
  if (failed === src) return <>{fallback}</>;
  return <img {...img} src={src} alt={alt} onError={() => setFailed(src)} />;
}
