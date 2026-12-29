import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

it('uses purpose-built decorative sporting dock art only in the English Court Noir dock', () => {
  const src = readFileSync(new URL('./WaveX2CareerView.tsx', import.meta.url), 'utf8');
  const dock = src.slice(src.lastIndexOf('<nav inert={modal || undefined}'));
  expect(dock).toContain('courtNoir && !ru ? <DockArtwork kind={id} /> : <Icon size={20} aria-hidden="true" />');
  expect(dock).toContain('goFromControl(id, event.detail === 0)');
  expect(dock).toContain('returnVeteranPreparation(event.detail===0)');
  expect(dock).toContain("aria-current={tab === id ? 'page' : undefined}");
  expect(dock).toContain('wx-dock-points');
  expect(dock).toContain('x2-dock-badge');
});

import { renderToStaticMarkup } from 'react-dom/server';
import { DockArtwork } from './DockArtwork';

it('renders four distinct noninteractive icons with no additional accessible names', () => {
  const shapes = (['home', 'athlete', 'matchday', 'career'] as const).map(kind => {
    const html = renderToStaticMarkup(<DockArtwork kind={kind} />);
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain('focusable="false"');
    expect(html).toContain('width="26" height="24"');
    expect(html).not.toMatch(/<button|tabindex|aria-label=/i);
    return html.replace(/data-dock-art="[^"]+"/, '');
  });
  expect(new Set(shapes).size).toBe(4);
});
