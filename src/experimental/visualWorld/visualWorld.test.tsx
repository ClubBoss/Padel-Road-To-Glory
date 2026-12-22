import { existsSync, readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ARCHIVE_MODELS, freshArchive, type ArchiveCase, type ArchiveProgress } from '../bplus/archive';
import { masteryChest } from '../bplus/equipmentMastery';
import { ChestRevealStage } from '../rewardExperience/ChestRevealStage';
import { createArchiveCareer } from '../v10g/sportFirst';
import { DELTA_ARENA_RIVALS } from '../w19/deltaEngine';
import { X3PairArt } from '../waveX3/X3PairArt';
import { localCareerUrl } from '../../../scripts/local-career-profile.mjs';
import { resolveX3PairArt } from '../waveX3/waveX3Assets';
import { visualWorldCourtSurroundKind } from './courtVenueSurrounds';
import { EarnedTrophyCase } from './EarnedTrophyCase';
import {
  VISUAL_WORLD_ARENA_PAIR_BUSTS,
  unifiedAlphaVisualWorldEnabled,
  visualWorldCatalogArt,
  visualWorldChestArt,
  visualWorldClubStage,
  visualWorldClubTrophy,
} from './visualWorldAssets';

afterEach(() => vi.unstubAllGlobals());

function vp8lSize(publicPath: string): [number, number] {
  const head = readFileSync('public' + publicPath).subarray(0, 30);
  expect(head.subarray(0, 4).toString()).toBe('RIFF');
  expect(head.subarray(12, 16).toString()).toBe('VP8L');
  const bits = head.readUInt32LE(21);
  return [(bits & 0x3fff) + 1, ((bits >> 14) & 0x3fff) + 1];
}

describe('Premium Visual World & Art Production asset integrity', () => {
  it('provides 56 bespoke 128×128 lossless WebP illustrations covering every non-shoe/non-short archive model', () => {
    const models = ARCHIVE_MODELS.filter(m => m.slot !== 'shoes' && m.slot !== 'shorts');
    expect(models).toHaveLength(56);
    const seen = new Set<string>();
    for (const m of models) {
      expect(visualWorldCatalogArt(m.slot, m.id, false)).toBeUndefined();
      const url = visualWorldCatalogArt(m.slot, m.id, true);
      expect(url).toBeDefined();
      expect(existsSync('public' + url!)).toBe(true);
      expect(vp8lSize(url!)).toEqual([128, 128]);
      seen.add(url!);
    }
    expect(seen.size).toBe(56);
    // Shoes & shorts stay on their existing 28 bespoke Duet/Grand renders.
    expect(visualWorldCatalogArt('shoes', '1:shoes:common', true)).toBeUndefined();
    expect(visualWorldCatalogArt('shorts', '2:shorts:rare', true)).toBeUndefined();
  });

  it('provides 8 closed/open rarity chest illustrations, 4 club trophies, 4 club stages, and 6 Arena Cup portraits', () => {
    for (const grade of ['common', 'rare', 'epic', 'legendary'] as const) {
      for (const phase of ['anticipation', 'revealed'] as const) {
        const url = visualWorldChestArt(grade, phase);
        expect(existsSync('public' + url)).toBe(true);
        expect(vp8lSize(url)).toEqual([128, 128]);
      }
    }
    for (let stage = 0; stage < 4; stage++) {
      const trophy = visualWorldClubTrophy(stage)!;
      expect(existsSync('public' + trophy)).toBe(true);
      expect(vp8lSize(trophy)).toEqual([128, 128]);

      const backdrop = visualWorldClubStage(stage);
      expect(existsSync('public' + backdrop)).toBe(true);
      expect(vp8lSize(backdrop)).toEqual([480, 240]);
    }
    expect(visualWorldClubTrophy(-1)).toBeUndefined();
    expect(visualWorldClubTrophy(4)).toBeUndefined();

    for (const ev of Object.values(DELTA_ARENA_RIVALS)) {
      expect(resolveX3PairArt(ev.name, true, true, true, false).kind).toBe('crest');
      const art = resolveX3PairArt(ev.name, true, true, true, true);
      expect(art.kind).toBe('busts');
      if (art.kind === 'busts') {
        expect(existsSync('public' + art.a)).toBe(true);
        expect(existsSync('public' + art.b)).toBe(true);
        expect(vp8lSize(art.a)).toEqual([192, 192]);
        expect(vp8lSize(art.b)).toEqual([192, 192]);
      }
    }
    expect(Object.keys(VISUAL_WORLD_ARENA_PAIR_BUSTS)).toHaveLength(3);
  });

  it('maps all 4 club stages to distinct court surrounds and renders EarnedTrophyCase strictly from earned state', () => {
    expect([0, 1, 2, 3].map(visualWorldCourtSurroundKind)).toEqual([
      'municipal', 'regional_clay', 'coastal', 'champions_arena',
    ]);

    const t = (en: string) => en;
    const fresh = createArchiveCareer(1000, 'sport-stable');
    expect(renderToStaticMarkup(<EarnedTrophyCase state={fresh} ru={false} t={t} forceEnabled />)).toBe('');

    const earned = { ...fresh, cleared: 2, arenaMedals: ['glass' as const] };
    const html = renderToStaticMarkup(<EarnedTrophyCase state={earned} ru={false} t={t} forceEnabled />);
    expect(html).toContain('data-testid="vw-earned-trophy-case"');
    expect(html).toContain('data-testid="vw-trophy-club-0"');
    expect(html).toContain('data-testid="vw-trophy-club-1"');
    expect(html).not.toContain('data-testid="vw-trophy-club-2"');
    expect(html).toContain('data-testid="vw-trophy-cup-glass"');
  });

  it('uses bespoke pixel-art chests only under both exact Unified profiles', () => {
    const receipt: ArchiveCase = {
      tier: 3, kind: 'earned', milestone: 'milestone:title:3', seq: 10,
      draws: [{ id: '3:racket:legendary', duplicate: false }],
      cashCents: 100, ppHalf: 6, masteryChest: masteryChest(3, true, 50),
    };
    const archive: ArchiveProgress = {
      ...freshArchive('sport-stable'), equipmentMastery: 1,
      cases: [receipt], owned: ['3:racket:legendary'],
    };
    const t = (en: string) => en;

    const render = (location: URL) => {
      vi.stubGlobal('window', { location, matchMedia: () => ({ matches: false }) });
      return renderToStaticMarkup(<ChestRevealStage receipt={receipt} archive={archive} title="Earned case" ru={false} t={t} />);
    };
    for (const unifiedA633 of [false,true]) {
      const location=localCareerUrl({profile:'full',unifiedAlpha:true,unifiedA633});
      const html=render(location);
      expect(unifiedAlphaVisualWorldEnabled()).toBe(true);
      expect(html).toContain('data-testid="vw-chest-art"');
      expect(html).toContain('/assets/visual-world/rewards/chest-legendary-open.webp');
      expect(visualWorldCatalogArt('racket','3:racket:legendary')).toContain('/assets/visual-world/catalog/');
      expect(renderToStaticMarkup(<X3PairArt name="Yara & Noa" />)).toContain('/assets/visual-world/portraits/');
    }
    const full=localCareerUrl({profile:'full',unifiedAlpha:true});
    const wrongPath=new URL(full);wrongPath.pathname='/practice/live';
    const wrongHost=new URL(full);wrongHost.hostname='example.com';
    const duplicate=new URL(full);duplicate.searchParams.append('unifiedAlpha1','1');
    const missing=new URL(full);missing.searchParams.delete('techniqueMastery1');
    const mixed=new URL(full);mixed.searchParams.set('a633Career1','1');
    const old=localCareerUrl({profile:'full',closedAlpha:true,staminaCareer:true,careerMastery:true});
    for(const location of [wrongPath,wrongHost,duplicate,missing,mixed,old,new URL('http:' + '//127.0.0.1/playtest?unifiedAlpha1=1')]){
      const legacyHtml=render(location);
      expect(unifiedAlphaVisualWorldEnabled()).toBe(false);
      expect(legacyHtml).not.toContain('data-testid="vw-chest-art"');
      expect(legacyHtml).toContain('rx-chest-svg');
      expect(visualWorldCatalogArt('racket','3:racket:legendary')).toBeUndefined();
      expect(renderToStaticMarkup(<X3PairArt name="Yara & Noa" />)).not.toContain('/assets/visual-world/portraits/');
    }
  });

  it('scopes stage and catalog CSS to the same validated profile marker', () => {
    const css=readFileSync('src/experimental/visualWorld/visualWorld.css','utf8');
    const relevant=css.split('\n').filter(line=>line.includes('[data-ux-direction="clubhouse"]')||line.includes('[data-club-result="true"]'));
    expect(relevant.length).toBe(10);
    expect(relevant.every(line=>line.includes('[data-alpha-art]'))).toBe(true);
  });
});
