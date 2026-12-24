/**
 * FIP 2026 Rule 6: right/ad service alternates from the server's orientation.
 * Court is viewed from the near side; +x is screen-right, so the far player
 * faces the opposite direction. Only the separately versioned V3 rule TEST
 * uses this geometry. Earlier replay and protected profiles stay immutable.
 */
export function isMirroredServiceRules(version: unknown): boolean {
  return version === 'racket-d23-rpg-stamina-a633-techniques-service-rules-3' ||
    version === 'racket-manual-service-rules-lab-v3' ||
    version === 'racket-d23-rpg-stamina-a633-techniques-manual-glass-1' || version === 'racket-d23-rpg-stamina-a633-techniques-manual-catalogue-1' ||
    version === 'racket-d23-rpg-stamina-a633-techniques-sporting-choice-1';
}

export function serviceSideSign(server: string, deuce: boolean, serverRelative = false): 1 | -1 {
  const far = server === 'mia' || server === 'leo';
  return (deuce !== (serverRelative && far)) ? 1 : -1;
}

/** Near-side athlete who occupies the diagonal for a far opening serve. */
export function receivesOpeningServe(side: 'left' | 'right', serverRelative = false): boolean {
  return side === (serverRelative ? 'right' : 'left');
}
