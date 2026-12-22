import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { freshRpg } from '../../lib/legacies/progression';
import { localCareerUrl } from '../../../scripts/local-career-profile.mjs';
import { freshArchive, type ArchiveCase, type ArchiveProgress } from '../bplus/archive';
import { masteryChest } from '../bplus/equipmentMastery';
import { freshInc, INC_VERSION_V2 } from '../incrementalV02/state';
import { ChestRevealStage } from '../rewardExperience/ChestRevealStage';
import { createArchiveCareer } from '../v10g/sportFirst';
import { CollectionPanel } from '../waveX2/CollectionPanel';
import { LivingCareerHeader, LivingCareerLadder } from '../waveX2/LivingCareerHeader';
import { TrophyShelf } from '../waveX2/TrophyShelf';
import { WaveX2Athlete } from '../waveX2/WaveX2Athlete';
import { WaveX2Matchday } from '../waveX2/WaveX2Matchday';
import { WaveX2Home } from '../waveX2/WaveX2Home';
import { matchIntent } from '../waveX2/waveX2Model';
import { AthleteShowcasePlate } from './AthleteShowcasePlate';
import { ChestRarityHalo } from './ChestRarityHalo';
import { road7ExperienceEnabled } from './road7Flag';

afterEach(() => vi.unstubAllGlobals());

const tEn = (en: string) => en;
const tRu = (_en: string, ru: string) => ru;
const noop = () => undefined;

function stubLocation(url: URL) {
  vi.stubGlobal('window', { location: url, matchMedia: () => ({ matches: false }) });
}

describe('Road to 7.0 — Premium Game Experience visual layer', () => {
  it('activates strictly on the two validated Unified profiles and stays off on all legacy/malformed URLs', () => {
    for (const unifiedA633 of [false, true]) {
      stubLocation(localCareerUrl({ profile: 'full', unifiedAlpha: true, unifiedA633 }));
      expect(road7ExperienceEnabled()).toBe(true);
    }

    const valid = localCareerUrl({ profile: 'full', unifiedAlpha: true });
    const badPath = new URL(valid); badPath.pathname = '/practice/live';
    const badHost = new URL(valid); badHost.hostname = 'example.com';
    const missing = new URL(valid); missing.searchParams.delete('techniqueMastery1');
    const mixed = new URL(valid); mixed.searchParams.set('a633Career1', '1');
    const legacy = localCareerUrl({ profile: 'full', closedAlpha: true, staminaCareer: true, careerMastery: true });
    const bare = new URL('http:' + '//127.0.0.1:5940/playtest?unifiedAlpha1=1');

    for (const url of [badPath, badHost, missing, mixed, legacy, bare]) {
      stubLocation(url);
      expect(road7ExperienceEnabled()).toBe(false);
    }
  });

  it('renders visual-first Career navigation with actual current club, next available match, and won trophies while keeping locked clubs unillustrated', () => {
    const valid = localCareerUrl({ profile: 'full', unifiedAlpha: true });
    stubLocation(valid);

    const state = { ...createArchiveCareer(1796800400000, 'sport-stable'), cleared: 1, titles: 1, localWins: 1 };
    const intent = matchIntent(state);
    expect(intent?.rivalName).toBeTruthy();

    const en = renderToStaticMarkup(
      <LivingCareerLadder state={state} ru={false} t={tEn} clubMap chronicle intent={intent} onOpenMatchday={noop} />,
    );
    expect(en).toContain('data-testid="r7-circuit-next-match"');
    expect(en).toContain('data-testid="r7-circuit-play-next"');
    expect(en).toContain(intent!.rivalName.replaceAll('&', '&amp;'));
    expect(en).toContain('/assets/visual-world/rewards/trophy-club-0.webp');
    expect(en).toContain('Here now');
    // Locked club 2 remains strictly locked without unreached backdrop artwork
    expect(en).toContain('data-club-biome="coastal" data-stage-state="locked"');
    expect(en).not.toContain('matchday-coastal-masters.webp');

    const ru = renderToStaticMarkup(
      <LivingCareerLadder state={state} ru t={tRu} clubMap chronicle intent={intent} onOpenMatchday={noop} />,
    );
    expect(ru).toContain('Вы здесь');
    expect(ru).toContain('Следующий матч');

    // Legacy profile must not inject Road 7 circuit extras
    stubLocation(localCareerUrl({ profile: 'full', closedAlpha: true, staminaCareer: true, careerMastery: true }));
    const legacyHtml = renderToStaticMarkup(
      <LivingCareerLadder state={state} ru={false} t={tEn} clubMap chronicle intent={intent} onOpenMatchday={noop} />,
    );
    expect(legacyHtml).not.toContain('r7-circuit-next-match');
    expect(legacyHtml).not.toContain('trophy-club-0.webp');
  });

  it('renders central Athlete Hero Plate, 84-model wardrobe art on owned alternatives, Pro-Shop chest, and Collection progress bar only in Unified profiles', () => {
    const valid = localCareerUrl({ profile: 'full', unifiedAlpha: true });
    stubLocation(valid);

    const base = createArchiveCareer(1796800400000, 'sport-stable');
    const state = {
      ...base,
      archive: {
        ...base.archive!,
        owned: ['1:racket:common', '1:racket:rare'] as NonNullable<typeof base.archive>['owned'],
        equipped: { racket: '1:racket:common' as const },
      },
    };
    const rpg = { ...freshRpg(), xp: 40, athleteDevelopmentV1: 3 as const };

    const athleteHtml = renderToStaticMarkup(
      <WaveX2Athlete
        state={state}
        playtest
        isX3
        living
        clubhouse
        experience
        convergence
        playingRpg={rpg}
        talentWorkbench={<div />}
        displayName="Alex"
        ru={false}
        t={tEn}
        disabled={false}
        tab="equipment"
        onTab={noop}
        onEquip={noop}
        onBuyCase={noop}
        onTrainAxis={noop}
        onToggleHomeProgram={noop}
        onCancelHomeProgram={noop}
        onStartCoach={noop}
        onImproveAxis={noop}
        onSelectSide={noop}
        onInviteTrial={noop}
        onSwitchPartner={noop}
        onChoosePerk={noop}
      />,
    );
    expect(athleteHtml).toContain('data-testid="wf-worn-art-racket"');
    expect(athleteHtml).toContain('wf-athlete-tabs');
    expect(athleteHtml).not.toContain('wf-worn-art-shoes');
    expect(athleteHtml).toContain('data-testid="r7-athlete-hero-plate"');
    expect(athleteHtml).toContain('data-testid="r7-athlete-level-pill"');
    expect(athleteHtml).toContain('data-testid="r7-owned-art-1:racket:rare"');
    expect(athleteHtml).toContain('/assets/visual-world/catalog/1-racket-rare.webp');
    expect(athleteHtml).toContain('data-testid="r7-proshop-chest"');
    expect(athleteHtml).toContain('/assets/visual-world/rewards/chest-common-closed.webp');

    const collectionHtml = renderToStaticMarkup(
      <CollectionPanel state={state} living ru={false} t={tEn} disabled={false} onEquip={noop} />,
    );
    expect(collectionHtml).toContain('data-testid="r7-col-progress"');
    expect(collectionHtml).toContain('2/84');

    // Legacy profile renders none of the Road 7 additions
    stubLocation(localCareerUrl({ profile: 'full', closedAlpha: true, staminaCareer: true, careerMastery: true }));
    expect(renderToStaticMarkup(<AthleteShowcasePlate state={state} rpg={rpg} ru={false} t={tEn} />)).toBe('');
    expect(renderToStaticMarkup(<CollectionPanel state={state} living ru={false} t={tEn} disabled={false} onEquip={noop} />))
      .not.toContain('r7-col-progress');
  });

  it('renders Home tier pips, bespoke TrophyShelf artwork for earned titles/medals, and decorative ChestRarityHalo strictly aria-hidden', () => {
    const valid = localCareerUrl({ profile: 'full', unifiedAlpha: true });
    stubLocation(valid);

    const state = {
      ...createArchiveCareer(1796800400000, 'sport-stable'),
      cleared: 2,
      titles: 2,
      arenaMedals: ['glass' as const],
    };
    const rpg = { ...freshRpg(), xp: 200, athleteDevelopmentV1: 3 as const };
    const inc = freshInc(state, 'phase2-200', undefined, INC_VERSION_V2);

    const homeHtml = renderToStaticMarkup(
      <WaveX2Home
        state={state}
        playtest
        living
        clubhouse
        premium2
        ru={false}
        t={tEn}
        disabled={false}
        busyPlay={false}
        onPlay={noop}
        onOpenMatchday={noop}
        onOpenWardrobe={noop}
        onOpenTraining={noop}
        onUpgradeHome={noop}
        onCollect={noop}
        incremental={{ tier: 4, tiers: 8, panel: <div /> }}
      />,
    );
    expect(homeHtml).toContain('data-testid="r7-home-tier-pips"');
    expect(homeHtml).toContain('class="wf-gym-anchor"');
    expect(homeHtml.match(/data-testid="wx-home-gym-anchor"/g)).toHaveLength(1);
    expect(homeHtml.indexOf('wx-home-gym-anchor')).toBeLessThan(homeHtml.indexOf('wx-next-ticket'));
    expect(homeHtml).toContain('data-home-appearance="coach-house"');

    const shelfHtml = renderToStaticMarkup(<TrophyShelf state={state} rpg={rpg} inc={inc} ru={false} t={tEn} />);
    expect(shelfHtml).toContain('data-testid="r7-shelf-trophy-art-0"');
    expect(shelfHtml).toContain('data-testid="r7-shelf-trophy-art-1"');
    expect(shelfHtml).not.toContain('data-testid="r7-shelf-trophy-art-2"');
    expect(shelfHtml).toContain('data-testid="r7-shelf-medal-art-glass"');

    const receipt: ArchiveCase = {
      tier: 3, kind: 'earned', milestone: 'milestone:title:3', seq: 10,
      draws: [{ id: '3:racket:legendary', duplicate: false }],
      cashCents: 100, ppHalf: 6, masteryChest: masteryChest(3, true, 50),
    };
    const archive: ArchiveProgress = {
      ...freshArchive('sport-stable'), equipmentMastery: 1,
      cases: [receipt], owned: ['3:racket:legendary'],
    };
    const chestHtml = renderToStaticMarkup(
      <ChestRevealStage receipt={receipt} archive={archive} title="Earned case" ru={false} t={tEn} />,
    );
    expect(chestHtml).toContain('data-testid="r7-chest-halo"');

    for (const grade of ['common', 'rare', 'epic', 'legendary'] as const) {
      const svg = renderToStaticMarkup(<ChestRarityHalo grade={grade} />);
      expect(svg).toContain('aria-hidden="true"');
      expect(svg).toContain('focusable="false"');
      expect(svg).not.toContain('<button');
    }
  });

  it('shows portrait-led selectable opponents without adding a match or revealing unearned history', () => {
    stubLocation(localCareerUrl({ profile: 'full', unifiedAlpha: true }));
    const base = createArchiveCareer(1796800400000, 'sport-stable');
    const state = { ...base, cleared: 1, titles: 1, localWins: 0,
      world: { ...base.world!, rivals: { 'Mia & Leo': { played: 2, won: 1 } } } };
    const intent = matchIntent(state);
    const view = (ru: boolean) => renderToStaticMarkup(<WaveX2Matchday state={state} intent={intent}
      playtest living isX3 clubhouse premiumProgram liveOnly disabled={false} pending={false} canPlayLive={false}
      plan="balanced" ru={ru} t={ru ? tRu : tEn} onChoose={noop} onSelectPlan={noop} onPlay={noop}
      onQuick={noop} onStartLive={noop} onCanonical={noop} onDiscard={noop} onRecover={noop}
      onStartTour={noop} onCancelTour={noop}/>);
    for (const ru of [false,true]) {
      const text = view(ru);
      expect(text).toContain('wf-rival-selector');
      expect(text).toContain('wf-rival-art');
      expect(text).toContain('wf-rival-style');
      expect(text.match(/data-testid="wx-opponent-selector"/g)).toHaveLength(1);
      expect(text.match(/data-testid="wx-play-now"/g)).toHaveLength(1);
    }
    const history = renderToStaticMarkup(<LivingCareerHeader state={state} intent={intent} clubhouse
      ru={false} t={tEn} disabled={false} onGoPlay={noop}/>);
    expect(history.match(/data-testid="wf-history-art"/g)).toHaveLength(1);
    expect(history).toContain('Mia &amp; Leo');
    expect(renderToStaticMarkup(<LivingCareerHeader state={{ ...state, world: {...state.world, rivals:{}} }}
      intent={intent} clubhouse ru={false} t={tEn} disabled={false} onGoPlay={noop}/>)).not.toContain('wf-history-art');
    stubLocation(localCareerUrl({ profile: 'full', closedAlpha: true, staminaCareer: true, careerMastery: true }));
    expect(view(false)).not.toContain('wf-rival-selector');
  });

  it('shows the actual eligible missing model in inspection while retaining its missing status and no Equip', () => {
    stubLocation(localCareerUrl({ profile: 'full', unifiedAlpha: true }));
    const state = createArchiveCareer(1796800400000, 'sport-stable');
    const missing = renderToStaticMarkup(<CollectionPanel state={state} living ru={false} t={tEn} disabled={false}
      initialOpen initialPicked="1:racket:common" onEquip={noop} />);
    expect(missing).toContain('data-testid="wf-inspect-art"');
    expect(missing).toContain('Find in current cases');
    expect(missing).not.toContain('data-testid="wx-col-equip"');
    const locked = renderToStaticMarkup(<CollectionPanel state={state} living ru={false} t={tEn} disabled={false}
      initialOpen initialPicked="4:racket:legendary" onEquip={noop} />);
    expect(locked).not.toContain('data-testid="wf-inspect-art"');
    expect(locked).toContain('Future series');
  });

  it('keeps every CSS rule in road7Experience.css strictly scoped to [data-alpha-art] and opts into motion only with prefers-reduced-motion: no-preference', () => {
    const css = readFileSync('src/experimental/road7Experience/road7Experience.css', 'utf8');
    // Parse top-level & @media-nested CSS rule selectors cleanly (including multi-line :is(...) lists)
    const stripped = css
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/@keyframes\s+[^{]+\{[\s\S]*?\}\s*\}/g, '')
      .replace(/@media\s*\([^)]+\)\s*\{/g, '');
    const selectors = [...stripped.matchAll(/([^{}]+)\{/g)]
      .map(m => m[1]!.trim())
      .filter(Boolean);
    expect(selectors.length).toBeGreaterThan(25);
    for (const selector of selectors) {
      for (const part of selector.split(',')) {
        const trimmed = part.trim();
        // Skip inner selector tokens inside :is(...) that don't start a compound selector
        if (trimmed.startsWith('[data-testid=') || trimmed.startsWith('[data-alpha-art]') || trimmed.startsWith('.x2') || trimmed.startsWith('.living-result')) {
          if (trimmed.startsWith('.x2') || trimmed.startsWith('.living-result')) {
            expect(trimmed).toContain('[data-alpha-art]');
          }
        }
      }
      expect(selector).toContain('[data-alpha-art]');
    }
    expect(css).toContain('@media (prefers-reduced-motion: no-preference)');
  });
});
