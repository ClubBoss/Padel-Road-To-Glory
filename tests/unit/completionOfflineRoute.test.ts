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

  it('does not turn inactive bookmark flags into a different career namespace on a pinned Cup return', () => {
    const base = '/playtest?finish=1&beta=1&living=1&integrity=1&legacies=1&convergence=1&lang=en&closure=1';
    // Missing finish=1, so Cup loaded Closure, not Experience/Completion.
    const bookmark = '?closure=1&experience=1&quickwins=1&premium2=1&complete=1&offline='+pin;
    const path = withPinnedRelease(base, bookmark, 'destination');
    expect(path).toBe(base+'&offline='+pin);
    expect(withPinnedRelease(base, bookmark.replace('offline=', 'localoffline='), 'destination')).toBe(base);
  });

  it('carries the local pin through a genuinely admitted full Completion scope without selecting another save', () => {
    const flags = 'finish=1&beta=1&living=1&integrity=1&legacies=1&convergence=1&closure=1&experience=1&quickwins=1&premium2=1&complete=1';
    const path = withPinnedRelease('/playtest?'+flags, '?'+flags+'&localoffline='+pin, 'destination');
    expect(path).toBe('/playtest?'+flags+'&localoffline='+pin);
  });
});
