import { afterEach, expect, test, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { calmQuery, canGrow, comfortTextMode, readComfort, viewportFor, writeComfort } from './comfort';
import { ComfortSheet } from './ComfortSheet';
import { ComfortCourt } from './ComfortCourt';

afterEach(() => vi.unstubAllGlobals());
const kept = (value: string | null) => ({ getItem: () => value });

test('the first visit has ordinary text, full motion and a felt contact; a damaged note changes nothing', () => {
  const plain = { big: false, calm: false, buzz: true };
  for (const text of [null, '{', 'null', '[]', '{"big":"yes","calm":1}']) expect(readComfort(kept(text))).toEqual(plain);
  let saved = '';
  writeComfort({ big: true, calm: true, buzz: false }, { setItem: (_k, v) => { saved = v; } });
  expect(readComfort(kept(saved))).toEqual({ big: true, calm: true, buzz: false });
  expect(() => writeComfort(plain, { setItem: () => { throw new Error('full'); } })).not.toThrow();
});
test('bigger text preserves the minimum layout on small phones, uses the existing wide-phone mode and keeps pinch zoom', () => {
  expect(viewportFor(true)).toContain('width=320');
  expect(viewportFor(false)).toContain('width=device-width');
  for (const big of [true, false]) expect(viewportFor(big)).toContain('maximum-scale=5');
  expect([canGrow(320, true), canGrow(375, true), canGrow(430, true), canGrow(1080, true), canGrow(400, false)]).toEqual([true, true, true, false, false]);
  expect([320, 343, 344, 390, 600].map(n => comfortTextMode(n, true))).toEqual(['text','text','viewport','viewport','none']);
});
test('calm motion answers like a phone that asks for reduced motion', () => {
  expect(calmQuery('(prefers-reduced-motion: reduce)')).toBe('(min-width: 0px)');
  expect(calmQuery('(prefers-reduced-motion)')).toBe('(min-width: 0px)');
  expect(calmQuery('(orientation: portrait) and (prefers-reduced-motion:no-preference)')).toBe('(orientation: portrait) and (max-width: 0px)');
  expect(calmQuery('(max-height: 700px)')).toBe('(max-height: 700px)');
});
test('the sheet names every switch and says whether it is on; what the phone cannot do is not offered', () => {
  vi.stubGlobal('localStorage', kept(null)); vi.stubGlobal('window', { localStorage: kept(null), screen: { width: 390, height: 844 } }); vi.stubGlobal('navigator', { maxTouchPoints: 5 });
  const html = renderToStaticMarkup(<ComfortSheet muted onSound={() => {}} language={<a href="/?lang=ru">RU</a>} onClose={() => {}} />);
  expect(html).toMatch(/aria-checked="false" aria-label="Sound"/);
  for (const name of ['Bigger text', 'Calm motion', 'Left-handed aim', 'Clearer ball and pairs']) expect(html).toContain(`aria-label="${name}"`);
  expect(html).toMatch(/role="radio" aria-checked="true" aria-label="Assisted\./);
  expect(html).not.toContain('Feel your shots'); // An iPhone has no vibration for web pages.
});
test('the door names the open career and never precedes its backup controls', () => {
  vi.stubGlobal('localStorage', kept(null)); vi.stubGlobal('window', { localStorage: kept(null), screen: { width: 390, height: 844 } }); vi.stubGlobal('navigator', { maxTouchPoints: 5 });
  const sheet = (trial?: boolean) => renderToStaticMarkup(<ComfortSheet muted trial={trial} onSound={() => {}} language={null} onClose={() => {}} />);
  const files = { trial: false, before: async () => undefined } as import('../liveSettlement/careerFile').CareerFiles;
  const withFiles = renderToStaticMarkup(<ComfortSheet muted files={files} trial={false} onSound={() => {}} language={null} onClose={() => {}} />);
  expect(withFiles).toMatch(/<dialog[^>]*aria-modal="true"/);
  expect(withFiles.indexOf('cw-comfort-backup')).toBeLessThan(withFiles.indexOf('cw-file-save'));
  expect(withFiles.indexOf('cw-file-save')).toBeLessThan(withFiles.indexOf('cw-career-switch'));
  expect(withFiles).toContain('Display &amp; audio');
  expect(withFiles).toContain('data-testid="cw-file-compat"');
  expect(withFiles).toContain('Choose a saved padel-career JSON file.');
  expect(withFiles).toContain('Restoring shows a preview first.');
  expect(withFiles).not.toContain('keeps an undo copy');
  expect(sheet()).not.toContain('cw-career-switch');
  expect(sheet(false)).toContain('<strong>Living home trial</strong>');
  expect(sheet(true)).toContain('<strong>Back to your main career</strong>');
  expect(sheet(true)).toContain('You are in the Living home trial');
});

test('the existing in-court comfort menu only offers the added vibration switch when the owning Alpha court supplies it', () => {
  vi.stubGlobal('window', { localStorage: kept(null), screen: { width: 390, height: 844 } });
  vi.stubGlobal('navigator', { maxTouchPoints: 5 });
  const ordinary = renderToStaticMarkup(<ComfortCourt ownSet={false} />);
  expect(ordinary).not.toContain('Vibrate on hits');
  for (const buzz of [true, false]) {
    const alpha = renderToStaticMarkup(<ComfortCourt ownSet={false} buzz={buzz} onBuzz={() => {}} />);
    expect(alpha).toContain(`aria-label="Vibrate on hits" aria-checked="${buzz}"`);
    expect(alpha).toContain('data-testid="court-comfort-calm"');
    expect(alpha).toContain('data-testid="court-comfort-big"');
  }
});
