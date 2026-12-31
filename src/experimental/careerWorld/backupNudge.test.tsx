import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { BackupNudge, backupMoment } from './BackupNudge';

it('asks for a copy only at the first title, the Crown and every 30 sets', () => {
  const at = (cleared: number, matchSeq: number) => backupMoment({ cleared, matchSeq });
  expect([at(0, 0), at(0, 29)]).toEqual([0, 0]);
  expect(at(1, 5)).toBe(1);
  expect([at(1, 29), at(3, 29)]).toEqual([1, 1]);
  expect(at(1, 30)).toBe(2);
  expect(at(4, 30)).toBe(3);
  expect(at(4, 59)).toBe(3);
  expect(at(4, 60)).toBe(4);
});

it('is one dismissible line, not a main action', () => {
  const html = renderToStaticMarkup(<BackupNudge onSave={() => {}} onClose={() => {}} />);
  expect(html).toContain('Keep your career safe.');
  expect(html.match(/<button/g)).toHaveLength(2);
  expect(html).toContain('aria-label="Dismiss copy reminder"');
  expect(html).not.toMatch(/x2-cta|sunny-primary|role="dialog"/);
});
