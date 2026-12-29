import { CollectionMasteryProvider, earnedRecord } from '../collectionMastery/context';
import { freshRpg } from '../../lib/legacies/progression';
import { describeAlphaOutfitStyles } from '../bplus/alphaOutfits';
import type { MatchScoreState } from '../../core/match/contracts';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { createArchiveCareer } from '../v10g/sportFirst';
import { canPlayChampion, lockDeltaTactic, prepareDeltaMatch, settleDeltaSportingScore } from '../w19/deltaEngine';
import { careerWorldUrl } from '../../../scripts/career-world-profile.mjs';
import { localCareerUrl } from '../../../scripts/local-career-profile.mjs';
import { WaveX2Athlete } from './WaveX2Athlete';
import { athleteTabFromKey } from './athleteTabNavigation';
import { creditEffort, startCoach, startHomeProgram, toggleHomeProgram } from '../v10c/development';

describe('athlete gear copy', () => {
  it('shows the real equipped style and separate permanent Endurance without an invented total', () => {
    const noop = () => {};
    const fresh = createArchiveCareer(1000, 'sport-stable');
    const base = {...fresh.archive!, equipmentMastery:1 as const, outfitStyles:1 as const, owned: [...fresh.archive!.owned, '1:shoes:common' as const]};
    const recipe = describeAlphaOutfitStyles(base).find(s=>s.id==='movement')!;
    const archive = {...base, owned:[...new Set([...base.owned,...recipe.pieces.map(p=>p.id)])],
      equipped:Object.fromEntries(recipe.pieces.map(piece=>[piece.slot,piece.id]))};
    const state = {...fresh, archive};
    const playingRpg = {...freshRpg(), effort:{...freshRpg().effort,endurance:30}};
    const render = (owned = state, ru = false, visual = false) => renderToStaticMarkup(<CollectionMasteryProvider value={visual ? {variant:2,record:earnedRecord('fixture',undefined)} : undefined}><WaveX2Athlete
      playtest clubhouse state={owned} ru={ru} disabled={false} tab="equipment" playingRpg={playingRpg} t={(en, loc)=>ru?loc:en}
      onTab={noop} onEquip={noop} onBuyCase={noop} onTrainAxis={noop} onToggleHomeProgram={noop} onCancelHomeProgram={noop}
      onBuyHomeEquipment={noop} onStartCoach={noop} onImproveAxis={noop} onSelectSide={noop} onInviteTrial={noop}
      onSwitchPartner={noop} onChoosePerk={noop}/></CollectionMasteryProvider>);
    expect(render()).not.toContain('rx-athlete-outfit-status');
    try {
      vi.stubGlobal('window', {location:{pathname:'/playtest',hostname:'127.0.0.1',search:'?closedAlpha1=1&career8=1&world7=1'}});
      const html=render();
      expect(html).toContain('Worn gear · base item bonuses');
      expect(html).toContain('Permanent Endurance rank · 1');
      expect(html).toContain('Movement outfit');
      expect(html).toContain('eligible ordinary Live only');
      vi.stubGlobal('window', {location:{pathname:'/playtest',hostname:'127.0.0.1',search:'?closedAlpha1=1&career8=1&world7=1&visualPilot1=1'}});
      for (const locale of [false,true]) {
        const compact = render(state,locale,true);
        expect(compact).toContain('data-premium-wardrobe="true"');
        for (const slot of ['racket','shoes','jersey','shorts','overgrip','wristband']) expect(compact).toContain(`wx-slot-${slot}`);
        expect(compact).toContain('wx-buy-case');
        expect(compact).toContain(locale?'Кейсы':'Cases');
        expect(compact).not.toContain('rx-athlete-endurance-rank');
      }
      expect(render(state,true)).toContain('Комплект «Подвижность»');
      expect(render({...state,archive:{...archive,equipped:{}}})).toContain('Mixed kit · no outfit-style bonus');
    } finally { vi.unstubAllGlobals(); }
  });

  it('names unavailable Focus without implying that saving PP opens it in either locale', () => {
    const noOp = () => {};
    const state = createArchiveCareer(1000, 'sport-stable');
    const target = /<button[^>]*data-testid="wx-buy-targeted-case"[^>]*>.*?<\/button>/s;
    for (const ru of [false, true]) {
      const props = {
        playtest: true, state, ru, disabled: false, tab: 'equipment' as const,
        t: (en: string, local: string) => ru ? local : en,
        onTab: noOp, onEquip: noOp, onBuyCase: noOp, onTrainAxis: noOp, onToggleHomeProgram: noOp,
        onCancelHomeProgram: noOp, onBuyHomeEquipment: noOp, onStartCoach: noOp, onImproveAxis: noOp,
        onSelectSide: noOp, onInviteTrial: noOp, onSwitchPartner: noOp, onChoosePerk: noOp,
      };
      const honest = renderToStaticMarkup(<WaveX2Athlete {...props} truthUi />);
      const button = honest.match(target)?.[0];
      expect(button).toContain(ru ? 'Целевой кейс' : 'Focus case');
      expect(button).toContain('disabled=""');
      expect(button).not.toContain(' PP');
      expect(button).toContain('aria-describedby="wx-focus-mode-description"');
      expect(honest).toContain(ru ? 'Целевые кейсы недоступны.' : 'Focus cases are unavailable.');
      const historical = renderToStaticMarkup(<WaveX2Athlete {...props} />);
      expect(historical.match(target)?.[0]).toContain(' PP');
    }
  });
});

describe('athlete side modes', () => {
  it('separates Quick preference from optional Live placement in both Partner layouts and locales', () => {
    const noOp = () => {};
    const state = { ...createArchiveCareer(1000, 'sport-stable'), cleared: 1 };
    for (const ru of [false, true]) for (const premiumAthlete of [false, true]) {
      const props = {
        playtest: true, state, ru, premiumAthlete, truthUi: true, disabled: false, tab: 'partner' as const,
        t: (en: string, local: string) => ru ? local : en,
        onTab: noOp, onEquip: noOp, onBuyCase: noOp, onTrainAxis: noOp, onToggleHomeProgram: noOp,
        onCancelHomeProgram: noOp, onStartCoach: noOp, onImproveAxis: noOp, onSelectSide: noOp,
        onInviteTrial: noOp, onSwitchPartner: noOp, onChoosePerk: noOp,
      };
      const old = renderToStaticMarkup(<WaveX2Athlete {...props} />);
      expect(old).toContain(ru ? 'В живом сете стороны назначаются автоматически.' : 'Live assigns sides automatically.');
      const active = renderToStaticMarkup(<WaveX2Athlete {...props} liveReceivingSide />);
      expect(active).toContain(ru ? 'Этот выбор действует только в режиме «Быстрый результат».' : 'This preference is for Quick Result only.');
      expect(active).toContain(ru ? 'сторону приёма можно выбрать на экране «Матч»' : 'choose your receiving side on Matchday');
      expect(active).not.toContain(ru ? 'стороны назначаются автоматически' : 'assigns sides automatically');
    }
  });
});

describe('sport case reserve', () => {
  it('shows the exact trade-off only when buying now would break a funded next-tier reserve', () => {
    const noOp = () => {};
    const fresh = createArchiveCareer(1000, 'sport-stable');
    const curve = { requirement: () => 10, bonus: () => 0 };
    const render = (state: typeof fresh, ru = false, active = true, disabled = false) =>
      renderToStaticMarkup(<WaveX2Athlete playtest state={state} ru={ru} disabled={disabled}
        tab="equipment" curve={active ? curve : undefined} t={(en, local) => ru ? local : en}
        onTab={noOp} onEquip={noOp} onBuyCase={noOp} onTrainAxis={noOp} onToggleHomeProgram={noOp}
        onCancelHomeProgram={noOp} onStartCoach={noOp} onImproveAxis={noOp} onSelectSide={noOp}
        onInviteTrial={noOp} onSwitchPartner={noOp} onChoosePerk={noOp} />);
    const funded = (ppHalf: number) => ({ ...fresh, archive: { ...fresh.archive!, ppHalf } });
    expect(render(funded(48))).toContain('Buying leaves 12 PP. If you save, you already have the 24 PP needed once Tier 2 unlocks.');
    expect(render(funded(71), true)).toContain('После покупки останется 23,5 PP. Если сохранить PP, уже хватит 24 PP на кейс, когда откроется уровень 2.');
    expect(render(funded(48))).toContain('aria-describedby="inc2-case-note inc2-case-reserve"');
    const prepared = prepareDeltaMatch(funded(48), false, 'balanced');
    expect(prepared.draft).not.toBeNull();
    for (const html of [render(prepared), render(funded(47)), render(funded(72)), render(funded(48), false, false),
      render(funded(48), false, true, true), render({ ...funded(96), cleared: 3 })]) {
      expect(html).not.toContain('inc2-case-reserve');
    }
  });
});

describe('counted-set PP help', () => {
  it('counts a rematch with a game taken before title qualification, but not a scoreless rematch', () => {
    const fresh = createArchiveCareer(1000, 'sport-stable');
    const ready = (state: typeof fresh, rival?: string) =>
      lockDeltaTactic(prepareDeltaMatch(state, false, 'balanced', undefined, false, rival), 'balanced');
    const first = ready(fresh);
    const rival = first.draft!.rivalName;
    // Deterministic scoring-boundary fixture, not an earned gameplay journey.
    const finalScore = (gamesPlayer: number, gamesOpponent: number): MatchScoreState => ({
      gamesPlayer, gamesOpponent, setsWonPlayer: Number(gamesPlayer > gamesOpponent),
      setsWonOpponent: Number(gamesOpponent > gamesPlayer), pointDisplayPlayer: '0', pointDisplayOpponent: '0',
      isTieBreak: false, servingPair: 'player_pair',
    });
    const won = settleDeltaSportingScore(first, { winner: 'player_pair', finalScore: finalScore(4, 1) });
    expect(won.archive!.eligibleSets).toBe(1);
    expect(canPlayChampion(won)).toBe(false);
    const rematch = ready(won, rival);
    expect(rematch.draft?.rivalName).toBe(rival);
    const score = { winner: 'opponent_pair' as const, finalScore: finalScore(1, 4) };
    const counted = settleDeltaSportingScore(rematch, score);
    const scoreless = settleDeltaSportingScore(rematch, { ...score, finalScore: finalScore(0, 4) });
    expect(counted.archive!.eligibility).toBe('11');
    expect(scoreless.archive!.eligibility).toBe('10');
  });

  it('does not describe every rematch as ineligible when incremental career is enabled', () => {
    const noOp = () => {};
    const state = createArchiveCareer(1000, 'sport-stable');
    const curve = { requirement: () => 10, bonus: () => 0 };
    for (const ru of [false, true]) {
      const props = { playtest: true, state, ru, disabled: false, tab: 'equipment' as const,
        t: (en: string, local: string) => ru ? local : en, onTab: noOp, onEquip: noOp, onBuyCase: noOp,
        onTrainAxis: noOp, onToggleHomeProgram: noOp, onCancelHomeProgram: noOp, onStartCoach: noOp,
        onImproveAxis: noOp, onSelectSide: noOp, onInviteTrial: noOp, onSwitchPartner: noOp, onChoosePerk: noOp };
      const legacy = ru ? 'Повторы и сухие поражения дают Cash и XP, но не PP.' : 'Replays and scoreless sets still pay Cash and XP, but no PP.';
      const active = renderToStaticMarkup(<WaveX2Athlete {...props} curve={curve} />);
      expect(active).not.toContain(legacy);
      expect(active).toContain(ru ? 'могут засчитываться до допуска к титулу' : 'Rematches can count while qualifying for a title.');
      expect(active).toContain(ru ? 'Сухие поражения не засчитываются.' : 'Scoreless losses do not count.');
      expect(active).toContain(ru ? 'случайный предмет и бонус PP' : 'a random item and bonus PP');
      expect(renderToStaticMarkup(<WaveX2Athlete {...props} />)).toContain(legacy);
    }
  });
});

describe('athlete training completion receipt', () => {
  it('reports committed effort and any actual rank change, in both locales', () => {
    const noOp = () => {};
    for (const ru of [false, true]) {
      const props = {
        playtest: true, state: createArchiveCareer(1000, 'sport-stable'), ru, disabled: false, tab: 'training' as const,
        t: (en: string, local: string) => ru ? local : en,
        onTab: noOp, onEquip: noOp, onBuyCase: noOp, onTrainAxis: noOp, onToggleHomeProgram: noOp,
        onCancelHomeProgram: noOp, onStartCoach: noOp, onImproveAxis: noOp, onSelectSide: noOp,
        onInviteTrial: noOp, onSwitchPartner: noOp, onChoosePerk: noOp,
      };
      const render = renderToStaticMarkup;
      expect(render(<WaveX2Athlete {...props} />)).not.toContain('wx-training-receipt');
      expect(render(<WaveX2Athlete {...props} drillReceipt={{ axis: 'power', effort: 13, gain: 0 }} />))
        .toContain(ru ? 'Занятие завершено · Сила: +13 усилий</p>' : 'Training complete · Power: +13 effort</p>');
      expect(render(<WaveX2Athlete {...props} drillReceipt={{ axis: 'power', effort: 13, gain: 1 }} />))
        .toContain(ru ? 'Занятие завершено · Сила: +13 усилий · ранг +1</p>' : 'Training complete · Power: +13 effort · rank +1</p>');
      expect(render(<WaveX2Athlete {...props} tab="equipment" drillReceipt={{ axis: 'power', effort: 13, gain: 1 }} />))
        .not.toContain('wx-training-receipt');
    }
  });
});

it('previews lawful Short, Focus and Coach effects and carried effort from the selected attribute curve', () => {
  const state = createArchiveCareer(1000, 'sport-stable');
  const noOp = () => {};
  const curve = { requirement: (rank: number) => rank === 4 ? 20 : rank >= 30 ? null : 40, bonus: () => 0 };
  for (const ru of [false, true]) {
    const props = {
      playtest: true, convergence: true, state, ru, disabled: false, tab: 'training' as const, curve,
      t: (en: string, local: string) => ru ? local : en,
      onTab: noOp, onEquip: noOp, onBuyCase: noOp, onTrainAxis: noOp, onToggleHomeProgram: noOp,
      onCancelHomeProgram: noOp, onStartCoach: noOp, onImproveAxis: noOp, onSelectSide: noOp,
      onInviteTrial: noOp, onSwitchPartner: noOp, onChoosePerk: noOp,
    };
    const html=renderToStaticMarkup(<WaveX2Athlete {...props} />);
    expect(html).toContain(ru ? 'Короткое занятие: осталось усилий: 8' : 'Short session: 8 effort left');
    expect(html).toContain(ru ? 'Фокус: ранг 6 · усилия к следующему рангу: 0/40' : 'Focus: rank 6 · 0/40 effort toward the next rank');
    expect(html).toContain(ru ? 'Тренер: ранг 5 · усилия к следующему рангу: 4/40' : 'Coach: rank 5 · 4/40 effort toward the next rank');
    expect(html).toContain('aria-describedby="wx-focus-impact-power"');
    expect(html).toContain('aria-describedby="wx-coach-impact-power"');
    expect(html).not.toContain('wx-training-rank-plan');
    const plan = renderToStaticMarkup(<WaveX2Athlete {...props} clubhouse />);
    expect(plan).toContain(ru ? 'Базовый ранг 5 · время занятий' : 'Next base rank 5 · training time');
    expect(plan).toContain(ru ? 'Дома: Короткая ×2 · 2 мин' : 'At Home: Short ×2 · 2 min');
    expect(plan).toContain(ru ? 'Один бесплатный визит: Тренер · 30 с' : 'Use 1 free visit: Coach · 30s');
    const mixed = renderToStaticMarkup(<WaveX2Athlete {...props} clubhouse curve={{...curve, requirement: () => 30}} />);
    expect(mixed).toContain(ru ? 'Один бесплатный визит: Тренер + Короткая ×1 · 1 мин 30 с' : 'Use 1 free visit: Coach + Short ×1 · 1 min 30s');
    const exhausted = renderToStaticMarkup(<WaveX2Athlete {...props} clubhouse state={{...state,development:{...state.development!, appointments:0}}} />);
    expect(exhausted).toContain('wx-training-rank-plan');
    expect(exhausted).not.toContain('wx-training-rank-plan-coach');
    expect(renderToStaticMarkup(<WaveX2Athlete {...props} clubhouse disabled />)).not.toContain('wx-training-rank-plan');
    expect(renderToStaticMarkup(<WaveX2Athlete {...props} clubhouse state={startHomeProgram(state, 'power')} />)).not.toContain('wx-training-rank-plan');
    const agility=renderToStaticMarkup(<WaveX2Athlete {...props} focusAxis="agility" />);
    expect(agility).toContain('data-testid="wx-focus-impact-agility"');
    expect(agility).not.toContain('data-testid="wx-focus-impact-power"');
    const request = {axis:'control',keyboard:true} as const;
    const directed = renderToStaticMarkup(<WaveX2Athlete {...props} clubhouse focusAxis="agility" trainingFocusRequest={request} />);
    expect(directed).toContain(`aria-pressed="true" data-testid="wx-axis-control"`);
    expect(directed).toContain(ru ? 'Контроль' : 'Control');
    expect(directed).toContain('data-testid="wx-train-control"');
    expect(directed).not.toContain('data-testid="wx-train-agility"');
    const activeDirected = renderToStaticMarkup(<WaveX2Athlete {...props} clubhouse state={startHomeProgram(state, 'power')} trainingFocusRequest={request} />);
    expect(activeDirected).toContain(`aria-pressed="true" data-testid="wx-axis-power"`);
    expect(activeDirected).toContain('data-testid="wx-active-home-program"');
    expect(activeDirected).not.toContain('data-testid="wx-train-control"');
    for (const inactive of [
      renderToStaticMarkup(<WaveX2Athlete {...props} disabled />),
      renderToStaticMarkup(<WaveX2Athlete {...props} state={{...state, athlete:{...state.athlete,axes:{...state.athlete.axes,power:30}}}} />),
      renderToStaticMarkup(<WaveX2Athlete {...props} state={{...state,development:{...state.development!,appointments:0}}} />),
    ]) expect(inactive).not.toContain('data-testid="wx-coach-impact-power"');
    const unavailable=renderToStaticMarkup(<WaveX2Athlete {...props} disabled />);
    expect(unavailable).not.toContain('data-testid="wx-focus-impact-power"');
    const running=startHomeProgram(state, 'power');
    expect(running.development?.home?.axis).toBe('power');
    const active=renderToStaticMarkup(<WaveX2Athlete {...props} state={running} />);
    expect(active).toContain(ru ? 'По завершении: осталось усилий: 8' : 'On completion: 8 effort left');
    expect(active).not.toContain('data-testid="wx-focus-impact-power"');
    expect(active).not.toContain('data-testid="wx-coach-impact-power"');
  }
});

describe('Clubhouse athlete structure', () => {
  it('keeps a distinct drill title and full-size action groups without removing free, focus or coach', () => {
    const noOp = () => {};
    const state = createArchiveCareer(1000, 'sport-stable');
    for (const ru of [false, true]) {
      const html = renderToStaticMarkup(<WaveX2Athlete playtest premiumAthlete convergence state={state}
        ru={ru} disabled={false} tab="training" t={(en, local) => ru ? local : en}
        onTab={noOp} onEquip={noOp} onBuyCase={noOp} onTrainAxis={noOp} onToggleHomeProgram={noOp}
        onCancelHomeProgram={noOp} onStartCoach={noOp} onImproveAxis={noOp} onSelectSide={noOp}
        onInviteTrial={noOp} onSwitchPartner={noOp} onChoosePerk={noOp} />);
      expect(html).toContain('data-athlete-tab="training"');
      expect(html).toContain('class="club-drill-ranks"');
      expect(html).toMatch(/<button[^>]*class="[^"]*\bclub-drill-primary\b[^"]*"[^>]*data-testid="wx-train-power"/);
      expect(html).toContain(ru ? 'aria-label="Другие варианты тренировки"' : 'aria-label="Other training options"');
      expect(html).toContain('data-testid="wx-train-ext-power"');
      expect(html).toContain('data-testid="wx-coach-power"');
    }
  });
});

it('keeps the worn kit stat summary distinct from real alternative items', () => {
  const noOp = () => {};
  const base = createArchiveCareer(1000, 'sport-stable');
  const state = { ...base, archive: { ...base.archive!, owned: [], equipped: {} } };
  const html = renderToStaticMarkup(<WaveX2Athlete playtest premiumAthlete experience convergence state={state}
    ru={false} disabled={false} tab="equipment" t={en => en}
    onTab={noOp} onEquip={noOp} onBuyCase={noOp} onTrainAxis={noOp} onToggleHomeProgram={noOp}
    onCancelHomeProgram={noOp} onStartCoach={noOp} onImproveAxis={noOp} onSelectSide={noOp}
    onInviteTrial={noOp} onSwitchPartner={noOp} onChoosePerk={noOp} />);
  expect(html).toMatch(/class="[^"]*club-worn-item[^"]*"[^>]*>[\s\S]*?Starter kit/);
  expect(html).not.toContain('club-worn-bonuses');
  expect(html).toContain('No other items yet.');
});

it('puts the Clubhouse drill and any active session before the same earned-attributes disclosure', () => {
  const noOp = () => {};
  const fresh = createArchiveCareer(1000, 'sport-stable');
  const render = (state: typeof fresh, clubhouse?: boolean) => renderToStaticMarkup(
    <WaveX2Athlete state={state} clubhouse={clubhouse} premiumAthlete convergence playtest tab="training"
      progressionPanel={<details open><summary data-testid="wx-athlete-progression">Характеристики</summary></details>}
      ru disabled={false} t={(_,local) => local}
      onTab={noOp} onEquip={noOp} onBuyCase={noOp} onTrainAxis={noOp} onToggleHomeProgram={noOp}
      onCancelHomeProgram={noOp} onStartCoach={noOp} onImproveAxis={noOp} onSelectSide={noOp}
      onInviteTrial={noOp} onSwitchPartner={noOp} onChoosePerk={noOp} />);
  const clubhouse = render(fresh, true);
  expect(clubhouse).toMatch(/data-testid="wx-train-power"[\s\S]*<details open=""><summary data-testid="wx-athlete-progression"/);
  expect(clubhouse.match(/wx-athlete-progression/g)).toHaveLength(1);
  const ongoing = render(startHomeProgram(fresh, 'agility'), true);
  expect(ongoing).toMatch(/data-testid="wx-active-home-program"[\s\S]*data-testid="wx-home-toggle"[\s\S]*data-testid="wx-home-cancel"[\s\S]*data-testid="wx-athlete-progression"/);
  expect(render(fresh)).toMatch(/data-testid="wx-athlete-progression"[\s\S]*data-testid="wx-train-power"/);
});

it('labels an eligible queued partner handoff as Quick in both locales without changing the Live shortcut', () => {
  const noOp = () => {};
  const career = createArchiveCareer(1000, 'sport-stable');
  const state = { ...career, cleared: 4, trialPartner: 'partner_lucas' };
  const shortcut = /<button[^>]*data-testid="wx-open-trial-match"[^>]*>.*?<\/button>/s;
  for (const ru of [false, true]) {
    const props = { state, ru, t: (en: string, local: string) => ru ? local : en,
      tab: 'partner' as const, playtest: true, disabled: false, onOpenTrial: noOp,
      onTab: noOp, onEquip: noOp, onBuyCase: noOp, onTrainAxis: noOp, onToggleHomeProgram: noOp,
      onCancelHomeProgram: noOp, onStartCoach: noOp, onImproveAxis: noOp, onSelectSide: noOp,
      onInviteTrial: noOp, onSwitchPartner: noOp, onChoosePerk: noOp };
    const render = (overrides: Partial<React.ComponentProps<typeof WaveX2Athlete>> = {}) =>
      renderToStaticMarkup(<WaveX2Athlete {...props} {...overrides} />);
    expect(shortcut.exec(render({ trialMatchMode: 'quick' }))?.[0]).toContain(ru ? 'К быстрому сету' : 'Open Quick set');
    expect(shortcut.exec(render())?.[0]).toContain(ru ? 'К обычному сету' : 'Open regular set');
    const featured = render({clubhouse:true, trialMatchMode:'quick'});
    expect(featured).toContain('class="club-trial-lineup" aria-hidden="true"');
    expect(featured).toMatch(/data-testid="wx-partner-partner_lucas" data-featured-trial="true"[\s\S]*?&amp; Lucas/);
    expect(featured.match(/data-testid="wx-open-trial-match"/g)).toHaveLength(1);
    expect(featured.indexOf('data-testid="wx-partner-' + state.athlete.selectedPartnerId)).toBeLessThan(featured.indexOf('data-featured-trial'));
    for (const unavailable of [
      render({clubhouse:false}), render({clubhouse:true, disabled:true}),
      render({clubhouse:true, onOpenTrial:undefined}), render({clubhouse:true, state:{...state, cleared:0}}),
    ]) expect(unavailable).not.toContain('data-featured-trial');
    expect(render({ disabled: true })).not.toMatch(shortcut);
    expect(render({ onOpenTrial: undefined })).not.toMatch(shortcut);
    expect(render({ state: { ...state, trialPartner: undefined } })).not.toMatch(shortcut);
    expect(render({ state: { ...state, cleared: 0 } })).not.toMatch(shortcut);
  }
});

it('names the current comparison, distinguishes a switch from a trial, and withholds frozen comparisons', () => {
  const noOp = () => {};
  const career = createArchiveCareer(1000, 'sport-stable');
  const state = {...career, cleared: 4, athlete: {...career.athlete,
    partnerChemistry: {...career.athlete.partnerChemistry, partner_sofia: 56},
    story: {...career.athlete.story, pairHistory: {partner_sofia:{played:2,wins:1,sessions:2}}},
  }};
  for (const ru of [false, true]) {
    const props = {state, ru, playtest:true, clubhouse:true, truthUi:true, disabled:false, tab:'partner' as const,
      t:(en:string, local:string)=>ru?local:en, curve:{requirement:()=>10,bonus:()=>0},
      onTab:noOp,onEquip:noOp,onBuyCase:noOp,onTrainAxis:noOp,onToggleHomeProgram:noOp,onCancelHomeProgram:noOp,
      onStartCoach:noOp,onImproveAxis:noOp,onSelectSide:noOp,onInviteTrial:noOp,onSwitchPartner:noOp,onChoosePerk:noOp};
    const render = (overrides: Partial<React.ComponentProps<typeof WaveX2Athlete>> = {}) =>
      renderToStaticMarkup(<WaveX2Athlete {...props} {...overrides}/>);
    const html = render();
    const compare = (id: string) => new RegExp('data-testid="inc2-compare-partner_' + id + '"[^>]*>([^<]*)').exec(html)?.[1];
    expect(compare('sofia')).toContain(ru ? 'Замена вместо Mateo Vega' : 'Switch vs Mateo Vega');
    expect(compare('sofia')).toContain('-4');
    expect(compare('sofia')).toContain('+4');
    expect(compare('sofia')).toContain(ru ? 'Сыгранность +14' : 'Chemistry +14');
    expect(compare('lucas')).toContain(ru ? 'Проба вместо Mateo Vega' : 'Trial vs Mateo Vega');
    expect(html).toContain(ru ? 'Уровень пары 0/4' : 'Duo rank 0/4');
    expect(html).toContain(ru ? 'Сыгранность: 42/55' : 'Chemistry: 42/55');
    expect(html).toContain(ru ? 'Сеты вместе: 0/2' : 'Sets together: 0/2');
    expect(html.match(/data-testid="wx-current-partner-growth"/g)).toHaveLength(1);
    expect(render({clubhouse:false})).not.toContain('wx-current-partner-growth');
    const withSofia = render({state:{...state,athlete:{...state.athlete,selectedPartnerId:'partner_sofia'}}});
    expect(withSofia).toContain(ru ? 'Уровень пары 1/4' : 'Duo rank 1/4');
    expect(withSofia).toContain(ru ? 'Победы вместе: 1/2' : 'Wins together: 1/2');
    expect(withSofia).toContain('8 + 1 = 9');
    const max = {...state,athlete:{...state.athlete,selectedPartnerId:'partner_sofia',
      partnerChemistry:{...state.athlete.partnerChemistry,partner_sofia:94},
      story:{...state.athlete.story,pairHistory:{partner_sofia:{played:15,wins:9,sessions:0}}},
    }};
    expect(render({state:max})).toContain(ru ? 'Достигнут высший уровень пары' : 'Highest duo rank reached');


    expect(render({disabled:true})).not.toContain('inc2-compare-partner_');
    expect(render({state:{...state,draft:{rivalName:'Mia & Leo'}} as typeof state})).not.toContain('inc2-compare-partner_');
  }
});

it('opens the active coach ahead of a suspended home drill, with remaining time and no second session', () => {
  const noOp = () => {};
  const initial = createArchiveCareer(1000,'sport-stable');
  const home = startHomeProgram(initial,'agility');
  const both = startCoach(home,'control');
  expect(both.development?.coach?.axis).toBe('control');
  const render = (state: typeof both, ru = false) => renderToStaticMarkup(<WaveX2Athlete state={state}
    clubhouse playtest convergence integrity disabled={false} ru={ru} tab="training" t={(en,local)=>ru?local:en}
    onTab={noOp} onEquip={noOp} onBuyCase={noOp} onTrainAxis={noOp} onToggleHomeProgram={noOp}
    onCancelHomeProgram={noOp} onStartCoach={noOp} onImproveAxis={noOp} onSelectSide={noOp}
    onInviteTrial={noOp} onSwitchPartner={noOp} onChoosePerk={noOp}/>);
  expect(render(both)).toContain('aria-pressed="true" data-testid="wx-axis-control"');
  expect(render(both)).toContain('Paused for coach · 60s left');
  expect(render(both)).toContain('View saved home drill');
  expect(render(both)).toMatch(/data-testid="wx-home-toggle"[^>]* disabled=""/);
  expect(render(both)).toMatch(/data-testid="wx-train-control"[^>]* disabled=""/);
  expect(render(toggleHomeProgram(home),true)).toContain('Пауза · осталось 60 с');
  expect(render({...home,draft:{rivalName:'Mia & Leo'}} as typeof home)).toContain('Paused for match · 60s left');
  expect(render(initial)).not.toContain('wx-view-home-drill');
  expect(render(both)).not.toContain('wx-training-receipt');
});

it('keeps the credited drill’s next-rank gap inspectable even when there is no legal Matchday handoff', () => {
  const noOp = () => {};
  const curve = {requirement:()=>20,bonus:()=>0};
  const state = creditEffort(createArchiveCareer(1000,'sport-stable'), 'control', 12, curve);
  const render = (s = state, ru = false, target = false, disabled = false) => renderToStaticMarkup(<WaveX2Athlete
    state={s} clubhouse playtest convergence tab="training" ru={ru} disabled={disabled} t={(en,local)=>ru?local:en}
    drillReceipt={{axis:'control',effort:12,gain:0}} curve={curve}
    trainingMatch={target?{rival:'Marcos & Elena',mode:'live',open:noOp}:undefined}
    onTab={noOp} onEquip={noOp} onBuyCase={noOp} onTrainAxis={noOp} onToggleHomeProgram={noOp}
    onCancelHomeProgram={noOp} onStartCoach={noOp} onImproveAxis={noOp} onSelectSide={noOp}
    onInviteTrial={noOp} onSwitchPartner={noOp} onChoosePerk={noOp}/>);
  expect(render()).toContain('8 effort to next base rank');
  expect(render()).toContain('Review Control drills');
  expect(render()).not.toContain('training-match-setup');
  expect(render(state,true,true)).toContain('К тренировкам: Контроль');
  expect(render(state,false,true)).toContain('training-match-setup');
  expect(render(startHomeProgram(state,'agility'))).not.toContain('training-review-axis');
  expect(render(state,false,false,true)).not.toContain('training-review-axis');
  expect(render({...state,athlete:{...state.athlete,axes:{...state.athlete.axes,control:30}}})).not.toContain('training-review-axis');
});

describe('Athlete tab keyboard contract', () => {
  const noOp = () => {};
  const state = createArchiveCareer(1000, 'sport-stable');
  const render = (ru: boolean, tab: 'talents' | 'training', talent = true) =>
    renderToStaticMarkup(<WaveX2Athlete playtest state={state} ru={ru} disabled={false} tab={tab}
      talentWorkbench={talent ? <h2>Technique panel fixture</h2> : undefined}
      t={(en, local) => ru ? local : en}
      onTab={noOp} onEquip={noOp} onBuyCase={noOp} onTrainAxis={noOp} onToggleHomeProgram={noOp}
      onCancelHomeProgram={noOp} onBuyHomeEquipment={noOp} onStartCoach={noOp} onImproveAxis={noOp}
      onSelectSide={noOp} onInviteTrial={noOp} onSwitchPartner={noOp} onChoosePerk={noOp} />);
  function expectTabs(html: string, selected: string, count: number) {
    const buttons = html.match(/<button[^>]*role="tab"[^>]*>/g) ?? [];
    expect(buttons).toHaveLength(count);
    const active = buttons.filter(button => button.includes('tabindex="0"'));
    expect(active).toHaveLength(1);
    expect(active[0]).toContain(`wx-subtab-${selected}`);
    expect(active[0]).toContain('aria-selected="true"');
    expect(buttons.filter(button => button.includes('tabindex="-1"'))).toHaveLength(count - 1);
    const panel = html.match(/<div[^>]*role="tabpanel"[^>]*>/)?.[0];
    expect(panel).toBeDefined();
    expect(panel).toContain(`aria-labelledby="${active[0]?.match(/ id="([^"]+)/)?.[1]}"`);
    for (const button of buttons)
      expect(button).toContain(`aria-controls="${panel?.match(/ id="([^"]+)/)?.[1]}"`);
  }
  it('owns one active labelled panel and tab stop in both locales', () => {
    for (const ru of [false, true]) {
      expectTabs(render(ru, 'training'), 'training', 4);
      const talent = render(ru, 'talents');
      expectTabs(talent, 'talents', 4);
      expect(talent).toContain(ru ? 'Таланты' : 'Talents');
    }
  });
  it('uses Gear as the visible fallback when optional Talents is unavailable', () => {
    for (const ru of [false, true]) {
      const html = render(ru, 'talents', false);
      expectTabs(html, 'equipment', 3);
      expect(html).not.toContain('wx-subtab-talents');
      expect(html).toContain('data-athlete-tab="equipment"');
    }
  });
});

it('moves in the visible order, wraps, and leaves Tab/activation keys native', () => {
  const full = ['equipment', 'training', 'talents', 'partner'] as const;
  const withoutTalents = ['equipment', 'training', 'partner'] as const;
  expect(athleteTabFromKey(full, 'equipment', 'ArrowLeft')).toBe('partner');
  expect(athleteTabFromKey(full, 'partner', 'ArrowRight')).toBe('equipment');
  expect(athleteTabFromKey(full, 'training', 'ArrowRight')).toBe('talents');
  expect(athleteTabFromKey(withoutTalents, 'training', 'ArrowRight')).toBe('partner');
  expect(athleteTabFromKey(withoutTalents, 'partner', 'Home')).toBe('equipment');
  expect(athleteTabFromKey(full, 'equipment', 'End')).toBe('partner');
  for (const key of ['Tab', 'Enter', ' ', 'Escape', 'ArrowDown'])
    expect(athleteTabFromKey(full, 'equipment', key)).toBeUndefined();
});

it('shows truthful Clubhouse subtab readiness cues for unspent SP and affordable Sport case without advertising a live unlock in Talents', async () => {
  const { freshRpg } = await import('../../lib/legacies/progression');
  const noOp = () => {};
  const fresh = createArchiveCareer(1000, 'sport-stable');
  const funded = { ...fresh, archive: { ...fresh.archive!, ppHalf: 24 } };
  const rpg = { ...freshRpg(), xp: 30, sets: 1, ranks: { power: 0, agility: 0, control: 1, endurance: 0 } };
  const baseProps = {
    playtest: true, state: funded, ru: false, disabled: false, tab: 'equipment' as const,
    t: (en: string) => en, playingRpg: rpg, talentWorkbench: <div />,
    onTab: noOp, onEquip: noOp, onBuyCase: noOp, onTrainAxis: noOp, onToggleHomeProgram: noOp,
    onCancelHomeProgram: noOp, onBuyHomeEquipment: noOp, onStartCoach: noOp, onImproveAxis: noOp,
    onSelectSide: noOp, onInviteTrial: noOp, onSwitchPartner: noOp, onChoosePerk: noOp,
  };
  const clubhouseHtml = renderToStaticMarkup(<WaveX2Athlete {...baseProps} clubhouse />);
  expect(clubhouseHtml).toContain('data-testid="wx-subtab-cue-training">+1');
  expect(clubhouseHtml).not.toContain('wx-subtab-cue-talents');
  expect(clubhouseHtml).toContain('data-testid="wx-subtab-cue-equipment">Case');
  // Flag-off and active-draft preserve clean baseline tabs
  expect(renderToStaticMarkup(<WaveX2Athlete {...baseProps} clubhouse={false} />)).not.toContain('wx-subtab-cue-');
  expect(renderToStaticMarkup(<WaveX2Athlete {...baseProps} clubhouse state={prepareDeltaMatch(funded, false, 'balanced')} />)).not.toContain('wx-subtab-cue-');
});

it('marks the existing Gear tab only for visible owned items that can fill an empty ordinary slot', () => {
  const noOp=()=>{};
  const base=createArchiveCareer(1000,'sport-stable');
  const archive:NonNullable<typeof base.archive>={...base.archive!,equipmentMastery:1 as const,owned:['1:shoes:common','1:shoes:rare','1:jersey:common'] as NonNullable<typeof base.archive>['owned'],equipped:{jersey:'1:jersey:common' as const},ppHalf:0};
  const state={...base,archive};
  const render=(s=state,disabled=false,ru=false)=>renderToStaticMarkup(<CollectionMasteryProvider value={{variant:2,record:earnedRecord('fit-ready',undefined)}}><WaveX2Athlete
    state={s} clubhouse playtest living gearTiles ru={ru} disabled={disabled} tab="training" t={(en,loc)=>ru?loc:en}
    onTab={noOp} onEquip={noOp} onBuyCase={noOp} onTrainAxis={noOp} onToggleHomeProgram={noOp} onCancelHomeProgram={noOp}
    onBuyHomeEquipment={noOp} onStartCoach={noOp} onImproveAxis={noOp} onSelectSide={noOp} onInviteTrial={noOp} onSwitchPartner={noOp} onChoosePerk={noOp}/></CollectionMasteryProvider>);
  vi.stubGlobal('window',{location:careerWorldUrl(),matchMedia:()=>({matches:false})});
  try {
    const before=JSON.stringify(state);
    const html=render();
    expect(html).toMatch(/data-testid="wx-subtab-cue-equipment"[^>]*aria-label="1 owned gear slot ready to fit"[^>]*style="left:auto;right:2px;padding-inline:4px"[^>]*>Fit/);
    expect(render({...state,archive:{...archive,owned:['1:jersey:common']}})).not.toContain('ready to fit');
    expect(render({...state,archive:{...archive,equipped:{...archive.equipped,shoes:'1:shoes:common'}}})).not.toContain('ready to fit');
    expect(render({...state,draft:prepareDeltaMatch(state,false,'balanced').draft})).not.toContain('ready to fit');
    expect(render(state,true)).not.toContain('ready to fit');
    expect(render(state,false,true)).not.toContain('ready to fit');
    expect(render({...state,archive:{...archive,ppHalf:24}})).toContain('data-testid="wx-subtab-cue-equipment">Case');
    expect(render({...state,trialPartner:'partner_sofia'})).not.toContain('ready to fit');
    expect(JSON.stringify(state)).toBe(before);
  } finally{vi.unstubAllGlobals();}
});

it('flags a real owned Clubhouse upgrade on the existing slot, never during a saved set', () => {
  const noOp = () => {};
  const base = createArchiveCareer(1000, 'sport-stable');
  const state = {...base, archive: {...base.archive!,owned:['1:racket:common','1:racket:rare'] as const as NonNullable<typeof base.archive>['owned'],
    equipped:{racket:'1:racket:common' as const}}};
  const render = (clubhouse:boolean, current=state) => renderToStaticMarkup(<WaveX2Athlete playtest living clubhouse={clubhouse} state={current}
    ru={false} disabled={false} tab="equipment" t={en=>en} onTab={noOp} onEquip={noOp} onBuyCase={noOp} onTrainAxis={noOp}
    onToggleHomeProgram={noOp} onCancelHomeProgram={noOp} onBuyHomeEquipment={noOp} onStartCoach={noOp} onImproveAxis={noOp}
    onSelectSide={noOp} onInviteTrial={noOp} onSwitchPartner={noOp} onChoosePerk={noOp} />);
  expect(render(true)).toMatch(/data-testid="wx-slot-racket"[^>]*data-owned-upgrade="true"[^>]*Owned upgrade available/);
  expect(render(false)).not.toContain('data-owned-upgrade');
  expect(render(true,{...state,draft:prepareDeltaMatch(state,false,'balanced').draft})).not.toContain('data-owned-upgrade');
});

it('does not mark a base-rarity upgrade that would break a fitted ordinary Live outfit', () => {
  const noOp = () => {};
  const base = createArchiveCareer(1000, 'sport-stable');
  const initial = {...base.archive!, equipmentMastery:1 as const, outfitStyles:1 as const,
    owned:['4:shoes:common' as const]};
  const precision=describeAlphaOutfitStyles(initial).find(s=>s.id==='precision'&&s.tier===4)!;
  const current={...base, cleared:4, archive:{...initial,
    owned:[...precision.pieces.map(p=>p.id),'4:jersey:epic' as const,'4:racket:common' as const,'4:racket:rare' as const],
    equipped:{...Object.fromEntries(precision.pieces.map(p=>[p.slot,p.id])),racket:'4:racket:common' as const}}};
  const render = (state=current, disabled=false,ru=false) => renderToStaticMarkup(<WaveX2Athlete playtest living clubhouse state={state}
    ru={ru} disabled={disabled} tab="equipment" t={(en,local)=>ru?local:en} onTab={noOp} onEquip={noOp} onBuyCase={noOp} onTrainAxis={noOp}
    onToggleHomeProgram={noOp} onCancelHomeProgram={noOp} onBuyHomeEquipment={noOp} onStartCoach={noOp} onImproveAxis={noOp}
    onSelectSide={noOp} onInviteTrial={noOp} onSwitchPartner={noOp} onChoosePerk={noOp} />);
  const snapshot=JSON.stringify(current);
  const html=render();
  expect(html).not.toMatch(/data-testid="wx-slot-jersey"[^>]*data-owned-upgrade="true"/);
  expect(html).toMatch(/data-testid="wx-slot-racket"[^>]*data-owned-upgrade="true"[^>]*ordinary Live upgrade available/i);
  expect(render(current,false,true)).toMatch(/data-testid="wx-slot-racket"[^>]*data-owned-upgrade="true"[^>]*обычного Live/i);
  expect(render(current,true)).not.toContain('data-owned-upgrade');
  expect(JSON.stringify(current)).toBe(snapshot);
});

it('makes the optional coach discoverable without starting another Home drill while Focus is paused', () => {
  const noOp = () => {};
  const state = toggleHomeProgram(startHomeProgram(createArchiveCareer(1000, 'sport-stable'), 'power', true));
  const render = (s = state, open = true) =>
    renderToStaticMarkup(<WaveX2Athlete state={s} clubhouse playtest convergence integrity tab="training"
      disabled={false} ru={false} t={en => en} onCoachPausedHome={open ? noOp : undefined}
      onTab={noOp} onEquip={noOp} onBuyCase={noOp} onTrainAxis={noOp} onToggleHomeProgram={noOp}
      onCancelHomeProgram={noOp} onStartCoach={noOp} onImproveAxis={noOp} onSelectSide={noOp}
      onInviteTrial={noOp} onSwitchPartner={noOp} onChoosePerk={noOp}/>);
  const html = render();
  expect(html).toContain('wx-parked-focus-coach');
  expect(html).toMatch(/data-testid="wx-coach-power"[^>]* disabled=""/);
  expect(html).toMatch(/data-testid="wx-train-power"[^>]* disabled=""/);
  expect(render(state, false)).not.toContain('wx-parked-focus-coach');
  expect(render(toggleHomeProgram(state))).not.toContain('wx-parked-focus-coach');
  expect(render(startCoach(state,'control'))).not.toContain('wx-parked-focus-coach');
});


it('admits stage art markers only on exact standard and A633 Unified Clubhouse profiles', () => {
  const noOp=()=>{};
  const state={...createArchiveCareer(1000,'sport-stable'),cleared:2};
  const render=()=>renderToStaticMarkup(<WaveX2Athlete state={state} clubhouse playtest premiumAthlete ru={false}
    disabled={false} tab="equipment" t={en=>en} onTab={noOp} onEquip={noOp} onBuyCase={noOp}
    onTrainAxis={noOp} onToggleHomeProgram={noOp} onCancelHomeProgram={noOp} onBuyHomeEquipment={noOp}
    onStartCoach={noOp} onImproveAxis={noOp} onSelectSide={noOp} onInviteTrial={noOp} onSwitchPartner={noOp} onChoosePerk={noOp}/>);
  try {
    for(const unifiedA633 of [false,true]){
      vi.stubGlobal('window',{location:localCareerUrl({profile:'full',unifiedAlpha:true,unifiedA633})});
      expect(render()).toContain('data-testid="wx-paperdoll" data-club-stage="2"');
    }
    for(const location of [localCareerUrl({profile:'full',closedAlpha:true,staminaCareer:true,careerMastery:true}),
      new URL('http:' + '//127.0.0.1/playtest?unifiedAlpha1=1')]){
      vi.stubGlobal('window',{location});
      expect(render()).not.toContain('data-club-stage=');
    }
  } finally {vi.unstubAllGlobals();}
});

it('keeps existing purchase controls separate from the explicit prepared-match return after a case review',()=>{
  const state=createArchiveCareer(1000,'sport-stable');
  const noOp=()=>{},open=vi.fn(),buy=vi.fn();
  const props={playtest:true,clubhouse:true,state,ru:false,disabled:false,tab:'equipment' as const,t:(en:string)=>en,
    onTab:noOp,onEquip:noOp,onBuyCase:buy,onTrainAxis:noOp,onToggleHomeProgram:noOp,onCancelHomeProgram:noOp,
    onBuyHomeEquipment:noOp,onStartCoach:noOp,onImproveAxis:noOp,onSelectSide:noOp,onInviteTrial:noOp,onSwitchPartner:noOp,onChoosePerk:noOp};
  const html=renderToStaticMarkup(<WaveX2Athlete {...props} caseReturn={{rival:'Mia & Leo',open}}/>);
  expect(html).toContain('data-testid="wx-buy-case"');
  expect(html).toContain('data-testid="wx-case-return-matchday"');
  expect(html).toContain('Return to Mia &amp; Leo setup');
  expect(renderToStaticMarkup(<WaveX2Athlete {...props}/>)).not.toContain('wx-case-return-matchday');
  const disabled=renderToStaticMarkup(<WaveX2Athlete {...props} disabled caseReturn={{rival:'Mia & Leo',open}}/>);
  expect(disabled.match(/<button[^>]*data-testid="wx-case-return-matchday"[^>]*>/)?.[0]).toContain('disabled');
  expect(open).not.toHaveBeenCalled();expect(buy).not.toHaveBeenCalled();
});
