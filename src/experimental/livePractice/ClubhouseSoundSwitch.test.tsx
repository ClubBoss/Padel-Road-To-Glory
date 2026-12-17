import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { ClubhouseSoundSwitch } from './ClubhouseSoundSwitch';

it('names one enabled-state preference the same in the compact rail and court settings', () => {
  for (const ru of [false, true]) {
    for (const enabled of [false, true]) {
      for (const compact of [false, true]) {
        const html = renderToStaticMarkup(<ClubhouseSoundSwitch enabled={enabled} ru={ru} compact={compact} onToggle={() => {}} />);
        expect(html).toContain('role="switch"');
        expect(html).toContain('aria-label="' + (ru ? 'Звук корта' : 'Court sound') + '"');
        expect(html).toContain('aria-checked="' + enabled + '"');
        expect(html).not.toContain('aria-pressed');
        expect(html.includes("min-width:44px;min-height:44px")).toBe(compact);
        const word = ru ? enabled ? 'Вкл' : 'Выкл' : enabled ? 'On' : 'Off';
        expect(html.includes('>' + word + '</button>')).toBe(!compact);
      }
    }
  }
});
