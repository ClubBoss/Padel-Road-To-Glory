import { BASE_RACKET_V1, CONTROL_RACKET_V2, POWER_RACKET_V2 } from '../bplus/racketChoiceV1';
import { existsSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { MatchdayLiveKit } from './MatchdayLiveKit';
import type { ArchiveLoadout } from '../bplus/archive';
import { duetCatalogKit } from '../duetVisualExcellence/kitArt';

const t = (en: string) => en;

it('shows only the actually worn items, with approved imagery and the correct court visual limits', () => {
  const equipped: ArchiveLoadout = {
    racket: '1:racket:common', overgrip: '1:overgrip:rare', jersey: '1:jersey:common', shorts: '2:shorts:rare',
  }; // Component example, not a substitute for the genuine settled save.
  const html = renderToStaticMarkup(<MatchdayLiveKit equipped={equipped} angle={false} catalogArt ru={false} t={t} />);
  const exact = [
    '/assets/wave-x3/equipment/equip-backyard-racket.webp',
    '/assets/wave-x8/equipment/equip-coral-overgrip.webp',
    '/assets/wave-x3/equipment/equip-backyard-jersey.webp',
    duetCatalogKit('2:shorts:rare'),
  ];
  expect(html).toContain('data-testid="wx-live-worn-items"');
  for (const asset of exact) {
    expect(html).toContain(asset);
    expect(existsSync('public' + asset)).toBe(true);
  }
  expect(html).toContain('data-render-mode="authored_geometry"');
  expect(html).toContain('data-render-mode="palette_layer"');
  expect(html).toContain('data-render-mode="unsupported"');
  expect(html).toContain('Stats only on court');
  expect(html).not.toContain('data-slot="shoes"');
  expect(html).not.toContain('data-slot="wristband"');
});

it('keeps an empty kit omitted and rejects a model in the wrong equipment slot', () => {
  const markup = (equipped: ArchiveLoadout) =>
    renderToStaticMarkup(<MatchdayLiveKit equipped={equipped} angle={false} ru t={(en, ru) => ru ?? en} />);
  expect(markup({})).toBe('');
  expect(markup({racket: '2:shorts:rare'})).toBe('');
  const html = markup({racket: '4:racket:legendary'});
  expect(html).toContain('Общая модель на корте');
  expect(html).not.toContain('Форма на корте');
});

it('shows one signed trade-off next to the genuinely worn base racket, never another item',()=>{
  const render=(racket:NonNullable<ArchiveLoadout['racket']>,activeTuning:typeof POWER_RACKET_V2|typeof CONTROL_RACKET_V2)=>{
    return renderToStaticMarkup(<MatchdayLiveKit equipped={{racket}} racket={racket} activeTuning={activeTuning} angle={false} ru={false} t={t}/>);
  };
  expect(render(BASE_RACKET_V1,POWER_RACKET_V2)).toContain('Backyard Drive · +0.60 Power, −0.60 Control');
  expect(render(BASE_RACKET_V1,CONTROL_RACKET_V2)).toContain('Backyard Precision · −0.60 Power, +0.60 Control');
  expect(render(BASE_RACKET_V1,POWER_RACKET_V2).match(/wx-live-worn-racket-tuning/g)).toHaveLength(1);
  expect(render('2:racket:common',POWER_RACKET_V2)).not.toContain('wx-live-worn-racket-tuning');
});
