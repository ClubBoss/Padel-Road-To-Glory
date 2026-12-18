import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { needsSharedReceiptScroll } from './receiptAccess';

it('keeps the direct match footer on comfortable phones but never sacrifices the whole receipt', () => {
  expect(needsSharedReceiptScroll(545, 240, 490)).toBe(false);
  expect(needsSharedReceiptScroll(545, 400, 490)).toBe(true);
  expect(needsSharedReceiptScroll(690, 300, 500)).toBe(false);
  expect(needsSharedReceiptScroll(307, 351, 500)).toBe(true);
  expect(needsSharedReceiptScroll(307, 190, 115)).toBe(false);
  expect(needsSharedReceiptScroll(0, 300, 420)).toBe(false);
});

it('uses one scroller, not a second capped pane, in the ordinary layout escape', () => {
  const css = readFileSync(new URL('./livingResult.css', import.meta.url), 'utf8');
  expect(css).toMatch(/\[data-receipt-scroll="shared"\][^{}]*\{[^}]*overflow-y:\s*auto/);
  expect(css).toMatch(/\[data-receipt-scroll="shared"\]\s*>\s*\.living-result-main\s*\{[^}]*overflow:\s*visible/);
});
