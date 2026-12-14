import { describe, expect, it } from 'vitest';
import { withPinnedRelease } from '../../src/experimental/offlineRoute';

describe('isolated completion offline links', () => {
  const pin = 'a0123456789abcde';
  it('keeps the explicit completion pin when opening Cup or returning', () => {
    const path = withPinnedRelease('/convergence/cup?lang=ru', '?complete=1&premium2=1&quickwins=1&localoffline='+pin);
    const url = new URL(path, 'http://localhost');
    expect(url.pathname).toBe('/convergence/cup');
    expect(url.searchParams.get('localoffline')).toBe(pin);
    expect(url.searchParams.get('complete')).toBe('1');
    expect(url.searchParams.get('lang')).toBe('ru');
  });
  it('does not activate a completion pin on an older scope or an unrelated route', () => {
    expect(withPinnedRelease('/playtest', '?localoffline='+pin)).toBe('/playtest');
    expect(withPinnedRelease('/playtest', '?complete=1&localoffline=invalid')).toBe('/playtest');
    expect(withPinnedRelease('/other', '?complete=1&localoffline='+pin)).toBe('/other');
  });
  it('keeps historical pinned offline links independently usable', () => {
    expect(withPinnedRelease('/playtest?lang=en', '?experience=1&offline='+pin)).toBe('/playtest?lang=en&offline='+pin+'&experience=1');
  });
});
