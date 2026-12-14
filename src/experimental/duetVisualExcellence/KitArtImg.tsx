import { useState, type ImgHTMLAttributes, type ReactNode } from 'react';

/** Starter-kit art that steps aside for the existing slot outline if its file cannot load. */
export function KitArtImg({ fallback, src, alt = '', ...img }: Omit<ImgHTMLAttributes<HTMLImageElement>, 'onError' | 'src'> & { src: string; fallback: ReactNode }) {
  const [failed, setFailed] = useState<string>();
  if (failed === src) return <>{fallback}</>;
  return <img {...img} src={src} alt={alt} onError={() => setFailed(src)} />;
}
