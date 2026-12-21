import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { OrdinaryLiveAnnouncement } from './OrdinaryLiveAnnouncement';

it('mounts a silent, atomic text status before the first result', () => {
  const html = renderToStaticMarkup(<OrdinaryLiveAnnouncement score="Games 0–0" />);
  expect(html).toContain('role="status" aria-atomic="true"');
  expect(html).not.toContain('Games');
});
it('announces the existing outcome and current score as real text, including an unscored fault', () => {
  const html = renderToStaticMarkup(<OrdinaryLiveAnnouncement outcome="First fault · Second serve" score="Games 0–0, Points 15–30" />);
  expect(html).toContain('First fault · Second serve. Games 0–0, Points 15–30');
});
it('mounts separately from the transient result and keeps a single outcome live region in ordinary Live', () => {
  const source = readFileSync(new URL('./LivePractice.tsx', import.meta.url), 'utf8');
  expect(source).toContain('{announceOrdinaryScore && <OrdinaryLiveAnnouncement');
  expect(source).toContain("role={announceOrdinaryScore ? 'group' : 'status'}");
  expect(source).toContain("role={announceOrdinaryScore ? undefined : 'status'}");
});
