import type { Root } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import { recoverNextRouteBoot } from '../../src/experimental/routeBootRecovery';

const scope = 'finish=1&beta=1&living=1&integrity=1&legacies=1&convergence=1&closure=1&experience=1&quickwins=1&premium2=1&complete=1';
const pin = '0123456789abcdef';

it('renders recovery after an offline lazy-load failure on either pinned completion route', () => {
  const render = vi.fn();
  vi.stubGlobal('document', {documentElement: {}});
  try {
    for (const [path, route, title] of [
      ['/playtest/', 'career', 'Карьера не загрузилась'],
      ['/convergence/cup', 'cup', 'Кубок не загрузился'],
    ] as const) {
      const entry = new URL(`http://127.0.0.1:4630${path}?${scope}&localoffline=${pin}&lang=ru`);
      recoverNextRouteBoot({ render } as unknown as Root, entry, route, new Error('Unavailable chunk'));
      expect(renderToStaticMarkup(render.mock.calls.at(-1)?.[0])).toContain(title);
    }
  } finally {
    vi.unstubAllGlobals();
  }
});

it('does not change boot failure handling outside the dedicated loopback contract', () => {
  const render = vi.fn();
  const error = new Error('Unavailable chunk');
  for (const entry of [
    `https://example.test/playtest?${scope}&localoffline=${pin}`,
    `http://localhost/playtest?complete=1&localoffline=${pin}`,
    `http://localhost/playtest?${scope}&localoffline=bad`,
  ]) {
    expect(() => recoverNextRouteBoot({ render } as unknown as Root, new URL(entry), 'career', error)).toThrow(error);
  }
  expect(render).not.toHaveBeenCalled();
});
