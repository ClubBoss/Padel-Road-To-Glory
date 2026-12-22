import { completePortraitsEnabled } from '../waveX2/completePortraits';
import type { CSSProperties } from 'react';
import { unifiedAlphaVisualWorldEnabled } from '../visualWorld/visualWorldAssets';
import { resolveX3PairArt } from './waveX3Assets';

/**
 * Wave X.3 honest pair presentation:
 * - In Matchday (`variant="faceoff"`): renders two symmetric square athlete busts side-by-side
 *   (mirrored safely to face center VS), or a clean full-width crest fallback when truthful busts are deferred.
 * - In Home ticket & Career road (`variant="chip"`): renders an overlapped two-bust duo chip
 *   using lightweight 192px thumbnails, or the neutral crest fallback.
 */
export function X3PairArt({
  name,
  style,
  variant = 'chip',
  eager = false,
  className = '',
  testId,
}: {
  name: string;
  style?: string;
  variant?: 'faceoff' | 'chip';
  eager?: boolean;
  className?: string;
  testId?: string;
}) {
  const flags = typeof window === 'undefined' ? null : new URLSearchParams(window.location.search);
  const art = resolveX3PairArt(name, completePortraitsEnabled(),
    flags?.get('grand') === '1', flags?.get('floors') === '1', unifiedAlphaVisualWorldEnabled());

  if (variant === 'faceoff') {
    if (art.kind === 'busts') {
      const flipClass = art.mirrorSafe ? 'is-mirrored' : '';
      return (
        <>
          <div
            className={`x2-pair x3-bust-tile is-rival-bust ${flipClass}`}
            data-testid={testId}
            data-art="busts"
            data-pair={name}
          >
            <img src={art.a} alt={art.nameA} decoding="async" />
          </div>
          <div
            className={`x2-pair x3-bust-tile is-rival-bust ${flipClass}`}
            data-testid={testId ? `${testId}-b` : undefined}
            data-art="busts"
            data-pair={name}
          >
            <img src={art.b} alt={art.nameB} decoding="async" />
          </div>
        </>
      );
    }

    return (
      <div
        className={`x2-pair is-wide x3-wide-crest ${className}`}
        data-testid={testId}
        data-art="crest"
        data-pair={name}
      >
        <div className="x2-crest" style={{ '--crest-hue': art.hue } as CSSProperties} role="img" aria-label={name}>
          <strong>{art.initials}</strong>
          {style && <span>{style.split('·').pop()?.trim()}</span>}
        </div>
      </div>
    );
  }

  return (
    <div
      className={`x2-pair ${art.kind === 'busts' ? 'x3-duo-chip is-rival-duo' : ''} ${className}`}
      data-testid={testId}
      data-art={art.kind}
      data-pair={name}
    >
      {art.kind === 'busts' ? (
        <div className="x3-duo-stack" role="img" aria-label={name}>
          <img className="x3-duo-back" src={art.thumbB} alt="" aria-hidden="true" loading={eager ? undefined : 'lazy'} decoding="async" />
          <img className="x3-duo-front" src={art.thumbA} alt="" aria-hidden="true" loading={eager ? undefined : 'lazy'} decoding="async" />
        </div>
      ) : (
        <div className="x2-crest" style={{ '--crest-hue': art.hue } as CSSProperties} role="img" aria-label={name}>
          <strong>{art.initials}</strong>
          {style && <span>{style.split('·').pop()?.trim()}</span>}
        </div>
      )}
    </div>
  );
}
