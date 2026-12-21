import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import type { ArchiveCase } from '../bplus/archive';
import { ReceiptDraws } from './GearDecision';

it.each([false, true])('preserves one credited duplicate cash row and no duplicate equip action, ru=%s', ru => {
  const receipt = {
    tier: 1, kind: 'sport', seq: 2, draws: [{ id: '1:jersey:rare', duplicate: true }, { id: '1:overgrip:common', duplicate: false }],
    cashCents: 125, ppHalf: 0,
  } satisfies ArchiveCase;
  const action = vi.fn<NonNullable<Parameters<typeof ReceiptDraws>[0]['action']>>(() => null);
  const html = renderToStaticMarkup(<ReceiptDraws receipt={receipt} equipped={{}} ru={ru}
    resultCash="included" t={(en, local) => ru ? local : en} action={action} />);
  expect(html).toContain('/assets/unified-career/reward-rare.webp');
  expect(html).toContain('/assets/unified-career/reward-common.webp');
  expect(html.match(/data-testid="alpha-item-identity"/g)).toHaveLength(2);
  expect(html.match(/data-testid="wx-duplicate-cash"/g)).toHaveLength(1);
  expect(action).toHaveBeenCalledOnce();
  expect(action.mock.calls[0]).toEqual([receipt.draws[1], expect.anything()]);
});
