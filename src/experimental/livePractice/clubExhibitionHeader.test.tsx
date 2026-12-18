import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, expect, it, vi } from 'vitest';
import { stageSetup } from './careerSetup';
import { LivePractice } from './LivePractice';

afterEach(() => vi.unstubAllGlobals());

it.each([
  ['en', 'Exhibition · No rewards'],
  ['ru', 'Показательный сет · Без наград'],
])('keeps the %s exhibition label inside the court header from loading onward', (lang, label) => {
  vi.stubGlobal('location', { pathname: '/playtest', search: '?lang=' + lang });
  const markup = renderToStaticMarkup(<LivePractice disposable={{
    kind: 'club-exhibition', loaded: stageSetup('early'), onBack: () => {}, notice: '', playtest: true,
  }} />);
  const header = markup.match(/<header class="live-practice-top"[\s\S]*?<\/header>/)?.[0];
  expect(header).toContain(label);
  expect(header).toContain('data-testid="live-club-exhibition-label"');
  expect(renderToStaticMarkup(<LivePractice disposable={{
    loaded: stageSetup('early'), onBack: () => {}, onAttempt: () => {}, notice: '', playtest: true,
  }} />)).not.toContain('live-club-exhibition-label');
});
