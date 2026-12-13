import type { CSSProperties } from 'react';
import { resolvePairArt } from './waveX2Assets';

/** A named pair shown honestly: its own painted portrait, or a typographic crest. */
export function PairArt({
  name,
  style,
  className = '',
  testId,
}: {
  name: string;
  style?: string;
  className?: string;
  testId?: string;
}) {
  const art = resolvePairArt(name);
  return (
    <div className={`x2-pair ${className}`} data-testid={testId} data-art={art.kind} data-pair={name}>
      {art.kind === 'portrait' ? (
        <img src={art.src} alt={name} loading="lazy" decoding="async" />
      ) : (
        <div className="x2-crest" style={{ '--crest-hue': art.hue } as CSSProperties} role="img" aria-label={name}>
          <strong>{art.initials}</strong>
          {style && <span>{style.split('·').pop()?.trim()}</span>}
        </div>
      )}
    </div>
  );
}
