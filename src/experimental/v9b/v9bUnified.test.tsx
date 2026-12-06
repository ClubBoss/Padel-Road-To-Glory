import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { RallyCourt } from '../../ui/components/RallyCourt';
import { DeltaLocation } from '../w19/DeltaLocation';
import { MasterclassResultScene } from '../w19/visual/MasterclassResultScene';
import { V9bVisualProvider } from './v9bVisualContext';
import { resolveLiveSemanticAppearance } from './types';

const courtProps = {
  leftName: 'Alex',
  rightName: 'Sofia',
  rivalNames: ['Dario', 'Valeria'],
  playerSide: 'left' as const,
};

describe('Masterclass V9.B unified character visual integration', () => {
  it('resolves semantic equipment appearance from live V8.D state without mutating inputs', () => {
    const starter = resolveLiveSemanticAppearance({ kitStage: 1, racketStyle: 'starter', gearLevel: 0 });
    expect(starter).toEqual({
      outfit: 'club_teal',
      racket: 'obsidian_teardrop',
      footwear: 'club_white_teal',
      wristband: true,
      headband: false,
      source: 'live_equipped',
    });

    const pro = resolveLiveSemanticAppearance({
      kitStage: 3,
      racketStyle: 'heavy_power',
      championShirt: true,
      workshopEdition: 'overhead',
      gearLevel: 20,
    });
    expect(pro).toEqual({
      outfit: 'pro_terracotta',
      racket: 'crimson_diamond',
      footwear: 'pro_obsidian_gold',
      wristband: true,
      headband: true,
      source: 'live_equipped',
    });
  });

  it('preserves exact V8.D control renderer when mode is control', () => {
    const html = renderToStaticMarkup(
      <V9bVisualProvider defaultMode="control">
        <RallyCourt {...courtProps} deltaPresentation reducedMotion />
      </V9bVisualProvider>,
    );
    expect(html.match(/data-masterclass-athlete=/g)).toHaveLength(4);
    expect(html).not.toContain('/assets/v9b/');
  });

  it.each(['unified_a', 'unified_b', 'match_lod_c'] as const)(
    'renders unified Direction B 4-player court, locations, and result scenes in mode %s',
    (mode) => {
      const courtHtml = renderToStaticMarkup(
        <V9bVisualProvider defaultMode={mode}>
          <RallyCourt {...courtProps} deltaPresentation kitStage={2} racketStyle="heavy_power" reducedMotion />
        </V9bVisualProvider>,
      );
      expect(courtHtml.match(/data-actor=/g)).toHaveLength(4);
      expect(courtHtml).toContain(`data-v9b-mode="${mode}"`);
      expect(courtHtml).toContain('/assets/v9b/');

      if (mode === 'unified_a' || mode === 'unified_b') {
        expect(courtHtml).toContain('data-v9b-rig="modular-8-layer"');
        expect(courtHtml).toContain('/assets/v9b/dir_b_sofia.png');
      } else {
        expect(courtHtml).toContain('/assets/v9b/b_match_alex.png');
      }

      const locHtml = renderToStaticMarkup(
        <V9bVisualProvider defaultMode={mode}>
          <DeltaLocation art="/assets/w13/pro-shop.png" title="Workshop" detail="Bench" kit={3} pose="study" workshopLevel={20} championShirt />
        </V9bVisualProvider>,
      );
      expect(locHtml).toContain('/assets/v9b/b_outfit_pro.png');

      const winHtml = renderToStaticMarkup(
        <V9bVisualProvider defaultMode={mode}>
          <MasterclassResultScene won kit={2} partner="Sofia" />
        </V9bVisualProvider>,
      );
      expect(winHtml).toContain('/assets/v9b/dir_b_alex_victory.png');

      const lossHtml = renderToStaticMarkup(
        <V9bVisualProvider defaultMode={mode}>
          <MasterclassResultScene won={false} kit={2} partner="Sofia" />
        </V9bVisualProvider>,
      );
      expect(lossHtml).toContain('/assets/v9b/dir_b_alex_defeat.png');
    },
  );
});
