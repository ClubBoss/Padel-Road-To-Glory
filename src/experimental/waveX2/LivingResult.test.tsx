import { CollectionMasteryProvider, earnedRecord } from '../collectionMastery/context';
import { localCareerUrl } from '../../../scripts/local-career-profile.mjs';
import { readFileSync } from 'node:fs';
import { creditSet, freshRpg } from '../../lib/legacies/progression';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { stageSetup } from '../livePractice/careerSetup';
import { CONVERGENCE_SCALE, PHYSICAL_POWER_V1_SCALE } from '../livePractice/sportingSetup';
import { playLiveSet } from '../liveSettlement/driver';
import { verifyLiveRecord, type LiveMatchRecord } from '../liveSettlement/record';
import { createArchiveCareer } from '../v10g/sportFirst';
import type { ArchiveCase } from '../bplus/archive';
import type { WaveXRewardInfo } from '../waveX/WaveXCareerView';
import { hasResultOverflowBelow, LivingResult } from './LivingResult';
import { settleArchiveMatch } from '../bplus/archive';
import { lockDeltaTactic, prepareDeltaMatch, settleDeltaMatch } from '../w19/deltaEngine';
import { initializeIntegratedWorld, recordCareerWorld } from '../v10d/career';
import { firstDefeatNote } from './livingResultNote';
import { matchIntent } from './waveX2Model';
import { freshInc } from '../incrementalV02/state';
import { freshWorldBlock } from '../careerWorld/model';


const t = (en: string, _ru: string) => en;
const loss: WaveXRewardInfo = { source: 'live', scoreLabel: '1–4', rival: 'Nora & Sam', won: false, cashCents: 600, xp: 12 };
const noOp = () => {};
const actions = { t, ru: false, busy: false, equipFailed: false, nextLive: true, onEquip: noOp,
  onViewGear: noOp, onRematch: noOp, onTrain: noOp, onNext: noOp, onHome: noOp };

describe('living result receipt', () => {
  it('offers exact veteran rematch preparation as the primary loss action when the signed route is supplied', () => {
    // Presentation-only callback projection; no simulated or fabricated signed veteran loss.
    const state=createArchiveCareer(1000,'sport-stable');
    const html=renderToStaticMarkup(<LivingResult {...actions} clubhouse state={state} reward={loss}
      onReturnClubRevisit={noOp} onVeteranRematch={noOp}/>);
    expect(html).toContain('Review veteran rematch setup');
    expect(html).toContain('road8-revisit-return-arena');
    expect(html).not.toContain('road8-revisit-rematch');
    const control=renderToStaticMarkup(<LivingResult {...actions} clubhouse state={state} reward={loss}/>);
    expect(control).not.toContain('Review veteran rematch setup');
  });

  it('shows the current visual identity separately from the score and rival record', () => {
    const state=createArchiveCareer(1000,'sport-stable');
    const view=(athleteDisplayName?:string)=>renderToStaticMarkup(<LivingResult {...actions} clubhouse state={state} reward={loss}
      athleteDisplayName={athleteDisplayName} athleteKitColor={athleteDisplayName ? 'tide' : undefined} />);
    expect(view()).not.toContain('wx-result-athlete-profile');
    const personalized=view('<Elmar>');
    expect(personalized).toContain('wx-result-athlete-name">&lt;Elmar&gt;');
    expect(personalized).toContain('data-athlete-kit-color="tide"');
    expect(personalized).toMatch(/data-testid="wx-result-score" aria-label="[^"]+ 1, [^"]+ 4"/);
    expect(personalized).toContain('Nora &amp; Sam');
    expect(state.athlete.athleteName).toBe('Alex');
  });

  it('separates current Arena tour points from the exact set result without inferring a final', () => {
    const fresh = createArchiveCareer(1000, 'sport-stable');
    const sample = settleDeltaMatch(lockDeltaTactic(prepareDeltaMatch(fresh, false, 'balanced'), 'balanced'), 'balanced');
    const matchSeq = 23;
    const last = { ...sample.last!, champion: true, arenaEvent: 'glass' as const,
      match: { ...sample.last!.match, winner: 'player_pair' as const,
        seed: fresh.athlete.createdAtMs + ':delta:' + matchSeq,
        finalScore: { ...sample.last!.match.finalScore, gamesPlayer: 4, gamesOpponent: 2 } } };
    const reward = { ...loss, source: 'canonical' as const, won: true, arenaEvent: 'glass' as const,
      cashCents: last.cashCents, rival: last.match.opponentName, scoreLabel: '4–2' };
    const active = { format: 'styles' as const, rounds: [{ seq: matchSeq, event: 'glass' as const, tactic: 'balanced' as const }] };
    const state = { ...fresh, last, matchSeq, cleared: 4, tour: { completed: { styles: 3, mastery: 0 }, active } };
    const render = (change = {}, ru = false) => renderToStaticMarkup(
      <LivingResult {...actions} clubhouse explainRewardSource t={(en, local) => ru ? local : en} ru={ru}
        state={{...state, ...change}} reward={reward} />);
    expect(render()).toContain('Styles tour · Round counted');
    expect(render()).toContain('Cups still to score');
    expect(render()).toContain('1/3');
    expect(render({}, true)).toContain('Раунд засчитан');
    for (const change of [{matchSeq: 24}, {tour: {completed: state.tour.completed}},
      {tour: {...state.tour, active: {...active, rounds: []}}},
      {tour: {...state.tour, active: {...active, rounds: [{...active.rounds[0]!, seq: 22}]}}},
      {tour: {...state.tour, active: {...active, rounds: [{...active.rounds[0]!, event: 'precision'}]}}},
      {last: {...last, arenaElite: true}}, {last: {...last, arenaEvent: 'precision'}}]) {
      expect(render(change)).not.toContain('result-tour-scorecard');
    }
  });

  it('shows post-Crown qualification only for the matching ordinary Quick win', () => {
    // Render fixture only: the canonical result is not earned gameplay evidence.
    const fresh = createArchiveCareer(1000, 'sport-stable');
    const sample = settleDeltaMatch(lockDeltaTactic(prepareDeltaMatch(fresh, false, 'balanced'), 'balanced'), 'balanced');
    const matchSeq = 21;
    const last = { ...sample.last!, champion: false, arenaEvent: undefined,
      match: { ...sample.last!.match, winner: 'player_pair' as const,
        seed: fresh.athlete.createdAtMs + ':delta:' + matchSeq,
        finalScore: { ...sample.last!.match.finalScore, gamesPlayer: 4, gamesOpponent: 2 } } };
    const reward = { ...loss, source: 'canonical' as const, scoreLabel: '4–2', rival: last.match.opponentName,
      cashCents: last.cashCents, xp: last.xp, won: true };
    const state = { ...fresh, cleared: 4, titles: 4, matchSeq, localWins: 1, last };
    const render = (change = {}, receipt = reward, clubhouse = true, ru = false) => renderToStaticMarkup(
      <LivingResult {...actions} clubhouse={clubhouse} explainRewardSource nextLive={false}
        t={(en, local) => ru ? local : en} ru={ru} state={{ ...state, ...change }} reward={receipt} />);
    expect(render()).toContain('Arena wins to unlock cups · 1/2');
    expect(render({ localWins: 2 }, reward, true, true)).toContain('Кубки арены доступны');
    for (const change of [{ localWins: 3 }, { cleared: 3 }, { matchSeq: 22 }, { sportResearch: 'durable-arena' },
      { last: { ...last, champion: true } }, { last: { ...last, match: { ...last.match, winner: 'opponent_pair' } } }]) {
      expect(render(change)).not.toContain('result-arena-cup-progress');
    }
    expect(render({}, { ...reward, won: false })).not.toContain('result-arena-cup-progress');
    expect(render({}, reward, false)).not.toContain('result-arena-cup-progress');
    expect(render()).toContain('data-testid="wx-reward-next"');
  });

  it('labels an explicit late Live rematch review and reports only attributable ordinary qualifying wins', () => {
    // Presentation-only receipt fixture; no protected event or played history.
    const fresh = createArchiveCareer(1000, 'sport-stable');
    const state = { ...fresh, cleared:4, titles:4, matchSeq:22, localWins:2,
      athlete:{...fresh.athlete,economy:{...fresh.athlete.economy,ledgerVersion:2 as const}} };
    const slot = '1000:delta:22', rival = 'Bruno & Alba', matchId = 'late-live';
    const setup = {...stageSetup('early').setup, seed:slot, seq:22, champion:false, frontierIndex:3, rivalName:rival, heroMasteryV1:5 as const};
    const record = {matchId, slot, setup, scale:CONVERGENCE_SCALE, attempts:[], outcome:{
      winner:'near', finalScore:{gamesPlayer:4,gamesOpponent:2,setsWonPlayer:1,setsWonOpponent:0,isTieBreak:false},
    }} as unknown as LiveMatchRecord;
    const reward = {...loss, rival, won:true, scoreLabel:'4–2'};
    const render = (confirmed:boolean, ru = false) => renderToStaticMarkup(
      <LivingResult {...actions} clubhouse explainRewardSource nextLive={false} state={state} liveRecord={record}
        athleteRpg={{...freshRpg(),earnedSets:[confirmed ? matchId : 'quick:22']}}
        t={(en, local)=>ru ? local : en} ru={ru} reward={reward} />);
    expect(render(true)).toContain('Ordinary qualifying wins · 2/2');
    expect(render(true,true)).toContain('Победы в отборочных сетах · 2/2');
    expect(render(true)).not.toContain('Arena cups available');
    expect(render(false)).not.toContain('Ordinary qualifying wins');
    const losing = renderToStaticMarkup(<LivingResult {...actions} clubhouse explainRewardSource
      nextLive={false} state={state} reward={{...loss,rival}} crownLiveRematchReview />);
    expect(losing).toContain('aria-label="Review rematch setup · Bruno &amp; Alba"');
  });

  it('offers banked development after an exact ordinary Arena Quick loss without claiming a new point', () => {
    const fresh = createArchiveCareer(1000, 'sport-stable');
    const sample = settleDeltaMatch(lockDeltaTactic(prepareDeltaMatch(fresh, false, 'balanced'), 'balanced'), 'balanced');
    const matchSeq = 23;
    const last = { ...sample.last!, champion: false, arenaEvent: undefined,
      match: { ...sample.last!.match, winner: 'opponent_pair' as const,
        seed: fresh.athlete.createdAtMs + ':delta:' + matchSeq,
        finalScore: { ...sample.last!.match.finalScore, gamesPlayer: 0, gamesOpponent: 4 } } };
    const reward = { ...loss, source: 'canonical' as const, scoreLabel: '0–4', rival: last.match.opponentName,
      cashCents: last.cashCents, xp: last.xp };
    const state = { ...fresh, cleared: 4, titles: 4, matchSeq, last };
    const render = (change = {}, spend = true, ru = false) => renderToStaticMarkup(
      <LivingResult {...actions} clubhouse explainRewardSource preserveLossTraining canSpendDevelopmentPoint={spend}
        onDevelopment={noOp} t={(en, local) => ru ? local : en} ru={ru} state={{ ...state, ...change }} reward={reward} />);
    for (const ru of [false, true]) {
      const html = render({}, true, ru);
      const rematch = html.indexOf('data-testid="wx-reward-rematch"');
      expect(rematch).toBeGreaterThan(-1);
      expect(html.indexOf('data-testid="result-development"')).toBeGreaterThan(rematch);
      const train = html.indexOf('data-testid="wx-reward-train"');
      expect(train).toBeGreaterThan(rematch);
      expect(train).toBeLessThan(html.indexOf('data-testid="result-development"'));
      expect(html).toContain(ru ? 'Развитие для Live' : 'Live development');
      expect(html).toContain('data-testid="result-rivalry-road"');
      expect(html).toContain('data-receipt-route="defeat"');
      expect(html).toContain(ru ? 'Соперник по реваншу' : 'Rematch opponent');
      expect(html.match(/data-testid="wx-reward-rematch"/g)).toHaveLength(1);
      expect(html).not.toContain('result-new-point');
      expect(html).not.toContain('result-arena-cup-progress');
    }
    for (const change of [{ matchSeq: 24 }, { cleared: 3 },
      { last: { ...last, match: { ...last.match, winner: 'player_pair' } } }]) {
      expect(render(change)).not.toContain('result-development');
    }
    expect(render({}, false)).not.toContain('result-development');
    expect(render({ last: { ...last, match: { ...last.match, finalScore: { ...last.match.finalScore, gamesOpponent: 3 } } } }))
      .not.toContain('result-rivalry-road');
  });

  it('keeps the authoritative action error and the original score inside the result dialog', () => {
    for (const problemText of ['This action is unavailable right now.', 'Это действие сейчас недоступно.']) {
      const html = renderToStaticMarkup(<LivingResult {...actions} clubhouse
        state={createArchiveCareer(1000, 'sport-stable')} reward={loss} problemText={problemText} />);
      expect(html).toContain('role="dialog" aria-modal="true"');
      expect(html).toContain(`role="alert" class="living-result-note">${problemText}`);
      expect(html).toMatch(/data-testid="wx-result-score" aria-label="[^"]+ 1, [^"]+ 4"/);
      expect(html).not.toContain('result-rivalry-road');
      expect(html).toContain('data-testid="wx-reward-rematch"');
    }
  });
  it('names on-court and quick receipts distinctly in both locales', () => {
    const state = createArchiveCareer(1000, 'sport-stable');
    for (const ru of [false, true]) {
      const translate = (en: string, local: string) => ru ? local : en;
      for (const [source, label] of [
        ['live', translate('On court', 'На корте')],
        ['canonical', translate('Quick result', 'Быстрый результат')],
      ] as const) {
        const html = renderToStaticMarkup(<LivingResult {...actions} state={state}
          reward={{ ...loss, source }} t={translate} ru={ru} />);
        expect(html).toContain(`class="living-result-mode">${label}</span>`);
        expect(html).toContain(`data-source="${source}"`);
      }
    }
  });

  it('reuses one trace observation only for the completed loss shown', () => {
    let record;
    const setup = stageSetup('advanced').setup;
    for (let i = 0; i < 8; i++) {
      const completed = playLiveSet({ ...setup, seed: setup.seed + '#loss-' + i }, PHYSICAL_POWER_V1_SCALE, 'idle');
      if (completed.outcome.winner === 'far') { record = completed; break; }
    }
    expect(record, 'fixture must actually lose').toBeDefined();
    if (!record) throw Error('no loss fixture');
    expect(verifyLiveRecord(record)).toMatchObject({ ok: true });
    const { gamesPlayer, gamesOpponent } = record.outcome.finalScore;
    const reward = { ...loss, scoreLabel: `${gamesPlayer}–${gamesOpponent}`, rival: record.setup.rivalName };
    const ourAttempts = record.attempts.filter(a => a.spec.server === 'alex' || a.spec.server === 'mateo');
    const first = ourAttempts.filter(a => a.spec.attempt === 1).length;
    const second = ourAttempts.filter(a => a.spec.attempt === 2).length;
    expect(firstDefeatNote(reward, record, t)).toBe(`Your first serves in: ${first - second}/${first}.`);
    for (const ru of [false, true]) {
      const html = renderToStaticMarkup(<LivingResult {...actions} experience ru={ru}
        t={(en, local) => ru ? local : en} state={createArchiveCareer(1000, 'sport-stable')}
        reward={reward} liveRecord={record} />);
      const fact = ru ? `Попадания с первой подачи: ${first - second}/${first}.` : `Your first serves in: ${first - second}/${first}.`;
      expect(html.split(fact)).toHaveLength(2);
      expect(html.indexOf(fact)).toBeLessThan(html.indexOf('class="x2-gains"'));
      expect(html).not.toContain('living-result-fact');

      // Record-backed rendering fixture; this does not award or replay a career claim.
      const archived = createArchiveCareer(1000, 'sport-stable');
      archived.matchSeq = record.setup.seq;
      const sourceHtml = renderToStaticMarkup(<LivingResult {...actions} explainRewardSource
        state={archived} ru={ru} t={(en, local) => ru ? local : en} reward={reward} liveRecord={record} />);
      expect(sourceHtml).toContain(ru ? 'Деньги за сет' : 'Match Cash');
      expect(sourceHtml).not.toContain('wx-result-case-pp');
    }
    expect(firstDefeatNote({ ...reward, rival: 'A different pair' }, record, t)).not.toMatch(/serve/);
    expect(firstDefeatNote({ ...reward, source: 'canonical' }, record, t)).not.toMatch(/serve/);
    expect(firstDefeatNote(reward, { ...record, outcomeDigest: 'corrupt' }, t)).not.toMatch(/serve/);
    expect(firstDefeatNote({ ...reward, won: true }, record, t)).toBeUndefined();
  });

  it('keeps optional table actions available along with one fact and no generic excuse', () => {
    const state = createArchiveCareer(1000, 'sport-stable');
    const html = renderToStaticMarkup(<LivingResult state={state} reward={loss} {...actions} />);
    expect(html).toContain('Your pair won one game.');
    expect(html.match(/data-testid="living-result-note"/g)).toHaveLength(1);
    expect(html).toContain('data-testid="wx-reward-rematch"');
    expect(html).toContain('data-testid="wx-reward-train"');
    expect(html).not.toContain('data-testid="wx-reward-next"');
    const noRematch = renderToStaticMarkup(<LivingResult state={state} reward={loss} {...actions} onRematch={undefined} />);
    expect(noRematch).not.toContain('data-testid="wx-reward-rematch"');
  });

  it('keeps score, earned rewards and same-pair rematch when omitting an unhelpful loss statistic', () => {
    for (const ru of [false, true]) {
      const html = renderToStaticMarkup(<LivingResult state={createArchiveCareer(1000, 'sport-stable')}
        reward={loss} {...actions} conciseLossResult ru={ru} t={(en, local) => ru ? local : en} />);
      expect(html).toContain('1–4');
      expect(html).toContain('data-testid="wx-athlete-xp">+12');
      expect(html).toContain('data-testid="wx-reward-rematch"');
      expect(html).toContain((ru ? 'Реванш' : 'Rematch') + ' · Nora &amp; Sam');
      expect(html).not.toContain('data-testid="living-result-note"');
    }
  });

  it('retains one earned PP and cash receipt, direct Equip for gains, inspect for equal and weaker, and no duplicate action', () => {
    const state = createArchiveCareer(1000, 'sport-stable');
    const receipt: ArchiveCase = { kind: 'earned', milestone: 'test', seq: 1, tier: 1, ppHalf: 4, cashCents: 120,
      draws: [{ id: '1:shoes:rare', duplicate: false }, { id: '1:jersey:common', duplicate: false },
        { id: '1:shorts:rare', duplicate: false }, { id: '1:racket:epic', duplicate: true }],
    };
    state.matchSeq = 1;
    state.archive!.equipped = { jersey: '1:jersey:common', shoes: '2:shoes:epic' };
    state.archive!.cases = [receipt];
    state.archive!.owned = receipt.draws.map(d => d.id);
    const html = renderToStaticMarkup(<LivingResult state={state} reward={{ ...loss, source: 'canonical', won: true, scoreLabel: '4–1' }}
      {...actions} story={<button>See the story</button>} />);
    expect(html.match(/data-testid="wx-reward-item"/g)).toHaveLength(4);
    expect(html.match(/data-testid="wx-duplicate-cash"/g)).toHaveLength(1);
    expect(html.match(/data-testid="px-equip-inline"/g)).toHaveLength(1);
    expect(html).toContain('data-testid="px-view-gear"');
    expect(html).toContain('data-testid="wx-reward-next"');
    expect(html).toContain('See the story');
    const ru = renderToStaticMarkup(<LivingResult state={state} reward={{ ...loss, source: 'canonical', won: true, scoreLabel: '4–1' }}
      {...actions} ru t={(_en, russian) => russian} />);
    expect(ru).toContain('+$7,20');
    expect(ru).toContain('+$1,20');
    expect(ru).toContain('уже в сумме выше');
    expect(ru).toContain('−0,9 ЛОВ · −0,225 КОН');
    expect(ru).not.toContain('−0.225 КОН');
    expect(html).toContain('−0.9 AGI · −0.225 CTL');
  });

  it('projects set-block and case PP as disjoint credits when reopening without a transient delta', () => {
    const fresh = createArchiveCareer(1000, 'sport-stable');
    const played = settleDeltaMatch(lockDeltaTactic(prepareDeltaMatch(fresh, false, 'balanced'), 'balanced'), 'balanced');
    // Targeted settlement fixture, not a naturally earned career trajectory.
    const before = { ...fresh, matchSeq: 7,
      archive: { ...fresh.archive!, eligibleSets: 7, eligibility: '1111111', carryHalf: 7 } };
    const after = { ...played, matchSeq: 8 };
    const withoutCase = settleArchiveMatch(before, after, undefined, 'career');
    const withCase = settleArchiveMatch(before, after, { id: 'milestone:first-win', pool: 'club-1' }, 'career');
    const render = (state: typeof fresh, resultPP?: number) => renderToStaticMarkup(
      <LivingResult {...actions} state={structuredClone(state)} reward={loss} resultPP={resultPP} />);
    const pp = (gain: number) => `</svg>PP</span><strong>+${gain}</strong>`;
    expect(withoutCase.archive!.ppHalf - before.archive.ppHalf).toBe(8);
    expect(render(withoutCase)).toContain(pp(4));
    const receipt = withCase.archive!.cases.at(-1)!;
    expect(withCase.archive!.ppHalf - withoutCase.archive!.ppHalf).toBe(receipt.ppHalf);
    expect(render(withCase)).toContain(pp(4 + receipt.ppHalf / 2));
    expect(render(withCase, 0)).toContain(pp(0));
  });

  it('shows exact credited Cash and random-case PP sources without relabeling fallback totals (render fixtures)', () => {
    const fresh = createArchiveCareer(1000, 'sport-stable');
    const settled = settleDeltaMatch(lockDeltaTactic(prepareDeltaMatch(fresh, false, 'balanced'), 'balanced'), 'balanced');
    expect(settled.last).toBeDefined();
    const last = settled.last!;
    const reward = {
      ...loss, source: 'canonical' as const, cashCents: last.cashCents, rival: last.match.opponentName,
      scoreLabel: `${last.match.finalScore.gamesPlayer}–${last.match.finalScore.gamesOpponent}`,
      won: last.match.winner === 'player_pair',
    };
    const state = { ...settled, archive: { ...settled.archive!, cases: [] as ArchiveCase[] } };
    const earned: ArchiveCase = {
      kind: 'earned', milestone: 'milestone:first-win', seq: state.matchSeq, tier: 1, ppHalf: 14, cashCents: 0,
      draws: [{ id: '1:shoes:rare', duplicate: false }],
    };
    const duplicate: ArchiveCase = {
      ...earned, cashCents: 120, draws: [{ id: '1:shoes:rare', duplicate: true }],
    };
    const paid: ArchiveCase = {
      kind: 'sport', seq: state.matchSeq, tier: 1, ppHalf: -24, cashCents: 0,
      draws: [{ id:'1:jersey:common', duplicate:false }],
    };
    for (const ru of [false, true]) {
      const render = (cases: ArchiveCase[], overrides: Partial<React.ComponentProps<typeof LivingResult>> = {}) =>
        renderToStaticMarkup(<LivingResult {...actions} explainRewardSource state={{ ...state, archive: { ...state.archive, cases } }}
          reward={reward} ru={ru} t={(en, local) => ru ? local : en} {...overrides} />);
      const matchCash = ru ? 'Деньги за сет' : 'Match Cash';
      expect(render([])).toContain(matchCash);
      const first = render([earned]);
      expect(first).toContain(matchCash);
      expect(first).toContain(`data-testid="wx-result-case-pp">${ru ? 'Бонус кейса: +7 PP.' : 'Case bonus: +7 PP.'}`);
      const repeated = render([duplicate]);
      expect(repeated).toContain(`data-testid="wx-result-purse">${matchCash}`);
      expect(repeated).toContain('data-testid="wx-duplicate-cash"');
      expect(repeated.match(/data-testid="wx-duplicate-cash"/g)).toHaveLength(1);
      expect(render([earned], { resultPP: 0 })).not.toContain('wx-result-case-pp');
      expect(render([duplicate], { reward: { ...reward, scoreLabel: 'unknown' } })).not.toContain('wx-result-purse');
      expect(render([duplicate], { reward: { ...reward, source: 'live' } })).not.toContain('wx-result-case-pp');
      expect(render([duplicate], { explainRewardSource: false })).not.toContain('wx-result-purse');
      // A purchase made after the same set does not replace its earned receipt or affect the breakdown.
      expect(render([duplicate, paid])).toBe(repeated);
      expect(render([paid])).toBe(render([]));
    }
  });

  it('explains an automatically opened earned case, never an absent or historical case', () => {
    const state = createArchiveCareer(1000, 'sport-stable');
    state.matchSeq = 1;
    const explain = (ru: boolean, enabled: boolean) => renderToStaticMarkup(<LivingResult {...actions} state={state}
      reward={loss} explainRewardSource={enabled} ru={ru} t={(en, local) => ru ? local : en} />);
    expect(explain(false, true)).not.toContain('earned-case-source');
    state.archive!.cases = [{ kind: 'earned', milestone: 'test', seq: 1, tier: 1, ppHalf: 6, cashCents: 0,
      draws: [{ id: '1:shoes:rare', duplicate: false }] }];
    expect(explain(false, false)).not.toContain('earned-case-source');
    expect(explain(false, true)).toContain('Earned case opened automatically. The item and bonus PP amount are random.');
    expect(explain(true, true)).toContain('Предмет и размер бонуса PP определяются случайно.');
    state.matchSeq = 2;
    expect(explain(false, true)).not.toContain('earned-case-source');
  });

  it('labels the stored earned case source without relabeling a paid case or an unknown source', () => {
    const state = createArchiveCareer(1000, 'sport-stable');
    state.matchSeq = 1;
    const reward = { ...loss, won: true };
    const draw = { id: '1:shoes:rare', duplicate: false } as const;
    const verify = (milestone: string, en: string, local: string) => {
      state.archive!.cases = [{ kind: 'earned', milestone, seq: 1, tier: 1, ppHalf: 6, cashCents: 0, draws: [draw] }];
      for (const ru of [false, true]) {
        const html = renderToStaticMarkup(<LivingResult {...actions} state={state} reward={reward}
          explainRewardSource ru={ru} t={(english, russian) => ru ? russian : english} />);
        expect(html).toContain(`data-testid="earned-case-source">${ru ? local : en}`);
      }
    };
    verify('milestone:first-win', 'First win · ', 'Первая победа · ');
    verify('win:0:2', 'Qualifying win · ', 'Победа в отборе · ');
    verify('milestone:title:1', 'Club title · ', 'Клубный титул · ');
    verify('milestone:cup:glass', 'Glass Cup · ', 'Кубок стекла · ');
    verify('milestone:unknown', 'Earned case opened automatically.', 'Заработанный кейс открыт автоматически.');
    state.archive!.cases = [{ kind: 'sport', seq: 1, tier: 1, ppHalf: -24, cashCents: 0, draws: [draw] }];
    expect(renderToStaticMarkup(<LivingResult {...actions} state={state} reward={reward} explainRewardSource />))
      .not.toContain('earned-case-source');
  });

  it('exposes a named scroll region only in the complete next playtest, without adding a duplicate claim', () => {
    const state = createArchiveCareer(1000, 'sport-stable');
    state.matchSeq = 2;
    state.archive!.owned = ['1:racket:epic'];
    state.archive!.cases = [{ kind: 'earned', milestone: 'test', seq: 2, tier: 1, ppHalf: 4, cashCents: 120,
      draws: [{ id: '1:racket:epic', duplicate: true }] }];
    const query = '?finish=1&beta=1&living=1&integrity=1&legacies=1&convergence=1&closure=1&experience=1&quickwins=1&premium2=1&complete=1&grand=1&floors=1&wave1=1';
    try {
      for (const [extra, expected] of [['', false], ['&next=1', false], ['&continuous=1', false], ['&continuous=1&next=1', true]] as const) {
        vi.stubGlobal('window', { location: { pathname: '/playtest', search: query + extra } });
        const html = renderToStaticMarkup(<LivingResult experience premium2 keyboardSafe
          {...actions} state={state} reward={{ ...loss, source: 'canonical', won: true, scoreLabel: '4–1' }} />);
        expect(html.includes('role="region" aria-label="Score and rewards"')).toBe(expected);
        expect(html.includes('data-testid="next-result-summary" tabindex="0"')).toBe(expected);
        expect(html).toContain('data-testid="wx-duplicate-cash"');
        expect(html).not.toContain('data-testid="px-equip-inline"');
        expect(html).toContain('data-testid="wx-reward-next"');
      }
    } finally {
      vi.unstubAllGlobals();
    }
  });

});

it('preserves direct training and the primary rematch when a V2 loss earns an allocation', () => {
  const state = createArchiveCareer(1000, 'sport-stable');
  for (const ru of [false, true]) {
    const t = (en: string, local: string) => ru ? local : en;
    const render = (won: boolean, preserveLossTraining: boolean | undefined, busy = false, incremental = true) =>
      renderToStaticMarkup(<LivingResult {...actions} t={t} ru={ru} state={state}
        reward={{ ...loss, won }} newPoint onDevelopment={noOp} explainRewardSource={incremental} preserveLossTraining={preserveLossTraining} busy={busy} />);
    const v2loss = render(false, true);
    expect(v2loss).toContain('data-testid="wx-reward-rematch"');
    expect(v2loss).toContain('data-testid="result-development"');
    expect(v2loss).toContain('data-testid="wx-reward-train"');
    expect(render(false, true, true)).toContain('data-testid="wx-reward-train" disabled');
    expect(render(false, false)).not.toContain('data-testid="wx-reward-train"');
    expect(render(false, undefined, false, false)).not.toContain('data-testid="wx-reward-train"');
    expect(render(true, true)).not.toContain('data-testid="wx-reward-train"');
  }
});

it('keeps the historical award on a V2 loss receipt but recommends Train if its last point was spent', () => {
  for (const ru of [false, true]) {
    const state = createArchiveCareer(1000, 'sport-stable');
    const props = { ...actions, state, reward: loss, ru, t: (en: string, local: string) => ru ? local : en,
      preserveLossTraining: true, newPoint: true, onDevelopment: noOp };
    const spent = renderToStaticMarkup(<LivingResult {...props} canSpendDevelopmentPoint={false} />);
    expect(spent).toContain('data-testid="result-new-point"');
    expect(spent).not.toContain('data-testid="result-development"');
    expect(spent).toContain('data-testid="wx-reward-train"');
    expect(spent).toContain('data-testid="wx-reward-rematch"');
    const available = renderToStaticMarkup(<LivingResult {...props} canSpendDevelopmentPoint />);
    expect(available).toContain('data-testid="result-new-point"');
    expect(available).toContain('data-testid="result-development"');
    expect(available).toContain('data-testid="wx-reward-train"');
  }
});

it('offers existing earned points after an ordinary Clubhouse V2 defeat without announcing a new point', () => {
  const state = createArchiveCareer(1000, 'sport-stable');
  for (const ru of [false, true]) {
    const props = { ...actions, state, clubhouse: true, reward: { ...loss, rival: 'Santi & Clara' },
      ru, t: (en: string, local: string) => ru ? local : en, preserveLossTraining: true,
      newPoint: false, canSpendDevelopmentPoint: true, onDevelopment: noOp };
    const html = renderToStaticMarkup(<LivingResult {...props} />);
    const primary = html.indexOf('data-testid="wx-reward-rematch"');
    const develop = html.indexOf('data-testid="result-development"');
    expect(primary).toBeGreaterThan(-1);
    expect(develop).toBeGreaterThan(primary);
    expect(html).toContain('data-testid="wx-reward-train"');
    expect(html).not.toContain('data-testid="result-new-point"');
    for (const other of [
      { canSpendDevelopmentPoint: false }, { canSpendDevelopmentPoint: undefined }, { onDevelopment: undefined },
      { clubhouse: false }, { preserveLossTraining: false },
      { reward: { ...props.reward, won: true } },
      { reward: { ...props.reward, source: 'canonical' as const } },
      { reward: { ...props.reward, champion: true } },
      { reward: { ...props.reward, arenaEvent: 'glass' as const } },
    ]) {
      expect(renderToStaticMarkup(<LivingResult {...props} {...other} />)).not.toContain('data-testid="result-development"');
    }
  }
});

it('names the real Cup destination for the exact settled Crown win without adding an action', () => {
  const state = createArchiveCareer(1000, 'sport-stable');
  const base = playLiveSet(stageSetup('advanced').setup, PHYSICAL_POWER_V1_SCALE, 'idle');
  // Isolated rendering fixture, not newly earned progression or validation of the sporting kernel.
  const rivalry = 'Helena & Marco';
  const record = { ...base, setup: { ...base.setup, frontierIndex: 3, seq: 21, champion: true, rivalName: rivalry },
    outcome: { ...base.outcome, winner: 'near' as const,
      finalScore: { ...base.outcome.finalScore, gamesPlayer: 4, gamesOpponent: 2 } } };
  state.cleared = 4; state.titles = 4; state.matchSeq = 21;
  state.archive!.cases = [{ kind: 'earned', milestone: 'milestone:title:4', seq: 21, tier: 4, ppHalf: 0, cashCents: 0, draws: [] }];
  const reward = { ...loss, won: true, champion: true, scoreLabel: '4–2', rival: rivalry };
  const render = (ru: boolean, other: Partial<Parameters<typeof LivingResult>[0]> = {}) =>
    renderToStaticMarkup(<LivingResult {...actions} clubhouse explainRewardSource cupAvailableAfterCrown
      state={state} liveRecord={record} reward={reward} ru={ru} t={(en, local) => ru ? local : en} {...other} />);
  for (const ru of [false, true]) {
    const html = render(ru);
    expect(html).toContain('result-crown-cup');
    expect(html).toContain(ru ? 'Кубок наследия доступен в карьере' : 'Legacies Cup is available in Career');
    expect(html.match(/data-testid="wx-reward-next"/g)).toHaveLength(1);
    expect(html).not.toMatch(/<a\s/);
  }
  for (const other of [
    { cupAvailableAfterCrown: false },
    { clubhouse: false },
    { reward: {...reward, arenaEvent: 'glass' as const} },
    { reward: {...reward, scoreLabel: '4–1'} },
    { liveRecord: {...record, setup: {...record.setup, seq: 20}} },
    { liveRecord: {...record, setup: {...record.setup, frontierIndex: 2}} },
    { state: {...state, archive: {...state.archive!, cases: []}} },
  ]) expect(render(false, other)).not.toContain('result-crown-cup');
});

it('reuses the career emblem only for the exact earned club title receipt', () => {
  const base = playLiveSet(stageSetup('advanced').setup, PHYSICAL_POWER_V1_SCALE, 'idle');
  const state = createArchiveCareer(1000, 'sport-stable');
  state.cleared = 4; state.titles = 4; state.matchSeq = 21;
  state.archive!.cases = [{ kind:'earned', milestone:'milestone:title:4', seq:21, tier:4, ppHalf:0, cashCents:0, draws:[] }];
  const rival = 'Helena & Marco';
  const record = {...base, setup:{...base.setup, frontierIndex:3, seq:21, champion:true, rivalName:rival},
    outcome:{...base.outcome,winner:'near' as const,finalScore:{...base.outcome.finalScore,gamesPlayer:4,gamesOpponent:2,setsWonPlayer:1,setsWonOpponent:0}}};
  const reward = {...loss, won:true, champion:true, scoreLabel:'4–2', rival};
  const render = (other:Partial<Parameters<typeof LivingResult>[0]> = {}) => renderToStaticMarkup(
    <LivingResult {...actions} clubhouse explainRewardSource state={state} liveRecord={record} reward={reward} {...other} />);
  expect(render()).toContain('wx-result-earned-club-emblem');
  expect(render()).toContain('data-reward-accent="title"');
  expect(render()).not.toContain('Skip effect');
  expect(render()).toContain('/assets/duet-visual-excellence/career/emblem-champions-arena.webp');
  expect(render({ru:true,t:(_en, ru)=>ru})).toContain('wx-result-earned-club-name');
  for (const patch of [{clubhouse:false}, {reward:{...reward,champion:false}},
    {reward:{...reward,arenaEvent:'glass' as const}}, {reward:{...reward,scoreLabel:'4–1'}},
    {liveRecord:{...record,setup:{...record.setup,frontierIndex:2}}},
    {state:{...state,archive:{...state.archive!,cases:[]}}}, {problemText:'Reopen'}]) {
    expect(render(patch)).not.toContain('wx-result-earned-club-emblem');
    expect(render({...patch, freshReward:true})).not.toContain('data-reward-accent');
  }
});

it('shows next-point XP only for the latest durable canonical loss credit of this exact receipt', () => {
  const base = createArchiveCareer(1000, 'sport-stable');
  const sample = settleDeltaMatch(lockDeltaTactic(prepareDeltaMatch(base, false, 'balanced'), 'balanced'), 'balanced');
  const matchSeq = 2;
  const last = {...sample.last!, match:{...sample.last!.match, winner:'opponent_pair' as const,
    seed:`${base.athlete.createdAtMs}:delta:${matchSeq}`,
    finalScore:{...sample.last!.match.finalScore,gamesPlayer:0,gamesOpponent:4}}};
  const state = {...base,last,matchSeq};
  const reward = {...loss,source:'canonical' as const,scoreLabel:'0–4',rival:last.match.opponentName,cashCents:last.cashCents};
  const first = creditSet(freshRpg(),{id:'quick:1',won:true});
  const xp = creditSet(creditSet(first,{id:'lived:1',won:true}),{id:'quick:2',won:false});
  const render = (props: Partial<React.ComponentProps<typeof LivingResult>> = {}) => renderToStaticMarkup(
    <LivingResult {...actions} clubhouse explainRewardSource state={state} reward={reward} rpgGain={10} athleteRpg={xp} {...props}/>);
  expect(render()).toContain('34/35 to next point');
  expect(render()).toContain('data-earned-segment="10"');
  expect(render()).toContain('aria-valuemax="35" aria-valuenow="34"');
  expect(render({ru:true,t:(_en,ru)=>ru})).toContain('34/35 до очка развития');
  for (const noProof of [
    {athleteRpg:undefined},
    {athleteRpg:{...xp,earnedSets:['quick:2','quick:3']}},
    {athleteRpg:creditSet(first,{id:'quick:2',won:false})},
    {athleteRpg:{...xp,xp:170}},
    {rpgGain:12},
    {newPoint:true},
    {state:{...state,matchSeq:3}},
    {reward:{...reward,rival:'Other'}},
    {reward:{...reward,cashCents:reward.cashCents+1}},
    {reward:{...reward,won:true}},
    {problemText:'Stale save'},
  ]) expect(render(noProof)).not.toContain('wx-athlete-xp-next-point');
});

it('carries the decisive Live tie-break into the Result without changing its actions', () => {
  const state = { ...createArchiveCareer(1000, 'sport-stable'), matchSeq: 21 };
  const base = playLiveSet(stageSetup('advanced').setup, PHYSICAL_POWER_V1_SCALE, 'idle');
  // Rendering fixture only; no earned gameplay or physical-device claim.
  const finalScore = { ...base.outcome.finalScore, gamesPlayer: 4, gamesOpponent: 5,
    setsWonPlayer: 0, setsWonOpponent: 1, pointDisplayPlayer: '8', pointDisplayOpponent: '10', isTieBreak: false };
  const record = { ...base, setup: { ...base.setup, seq: 21, rivalName: loss.rival },
    outcome: { ...base.outcome, winner: 'far' as const, finalScore } };
  const reward = { ...loss, scoreLabel: '4–5' };
  const render = (other: Partial<React.ComponentProps<typeof LivingResult>> = {}, ru = false) =>
    renderToStaticMarkup(<LivingResult {...actions} clubhouse explainRewardSource state={state} liveRecord={record}
      reward={reward} ru={ru} t={(en, local) => ru ? local : en} {...other} />);
  expect(render()).toContain('Tie-break');
  expect(render()).toContain('8–10');
  expect(render()).toContain('wx-reward-rematch');
  expect(render({}, true)).toContain('Тай-брейк');
  for (const other of [
    { clubhouse: false }, { problemText: 'Retry' }, { reward: { ...reward, source: 'canonical' as const } },
    { reward: { ...reward, won: true } }, { reward: { ...reward, scoreLabel: '4–2' } },
    { liveRecord: { ...record, setup: { ...record.setup, seq: 20 } } },
    { liveRecord: { ...record, outcome: { ...record.outcome, finalScore: { ...finalScore, pointDisplayOpponent: '9' } } } },
  ]) expect(render(other)).not.toContain('result-terminal-tiebreak');
});

it('connects the matching Live credit to the next Athlete point without treating an old receipt as new growth', () => {
  const state = { ...createArchiveCareer(1000, 'sport-stable'), matchSeq: 21 };
  const base = playLiveSet(stageSetup('advanced').setup, PHYSICAL_POWER_V1_SCALE, 'idle');
  // Isolated component fixture: settlement itself is neither exercised nor rerun.
  const record = { ...base, setup: { ...base.setup, seq: 21, rivalName: loss.rival },
    outcome: { ...base.outcome, winner: 'near' as const, finalScore: {
      ...base.outcome.finalScore, gamesPlayer: 4, gamesOpponent: 2, setsWonPlayer: 1, setsWonOpponent: 0,
    } } };
  const reward = { ...loss, scoreLabel: '4–2', won: true };
  const athleteRpg = creditSet(Array.from({length: 5}, (_, i) => i).reduce((rpg, i) =>
    creditSet(rpg, { id: 'previous:' + i, won: false }), freshRpg()), { id: record.matchId, won: true });
  const render = (other: Partial<React.ComponentProps<typeof LivingResult>> = {}) => renderToStaticMarkup(
    <LivingResult {...actions} clubhouse explainRewardSource state={state} liveRecord={record}
      reward={reward} rpgGain={12} athleteRpg={athleteRpg} {...other} />);
  expect(render()).toContain('62/70 to next point');
  expect(render()).toContain('data-earned-segment="12"');
  for (const invalid of [
    { athleteRpg: { ...athleteRpg, earnedSets: [record.matchId, 'next'] } },
    { athleteRpg: { ...athleteRpg, xp: 20 } },
    { reward: { ...reward, won: false } }, { rpgGain: 10 }, { newPoint: true },
    { liveRecord: { ...record, setup: { ...record.setup, seq: 20 } } },
  ]) expect(render(invalid)).not.toContain('wx-athlete-xp-next-point');
});

it('shows the exact Live pair preparation, not current equipment or a claim of technique use', () => {
  const state = { ...createArchiveCareer(1000, 'sport-stable'), matchSeq: 21 };
  const base = playLiveSet(stageSetup('advanced').setup, PHYSICAL_POWER_V1_SCALE, 'idle');
  const record = { ...base, setup: { ...base.setup, seq: 21, rivalName: loss.rival,
    styles: { ...base.setup.styles, near: 'defensive' as const }, courtSideV1: 'left' as const,
    progression: { endurance: 0, angle: true } },
    outcome: { ...base.outcome, winner: 'far' as const, finalScore: {
      ...base.outcome.finalScore, gamesPlayer: 1, gamesOpponent: 4, setsWonPlayer: 0, setsWonOpponent: 1,
    } } };
  const render = (other: Partial<React.ComponentProps<typeof LivingResult>> = {}, ru = false) => renderToStaticMarkup(
    <LivingResult {...actions} clubhouse explainRewardSource state={state} liveRecord={record} reward={loss}
      ru={ru} t={(en, local) => ru ? local : en} {...other} />);
  expect(render()).toContain('Defend · Left · Soft Angle equipped');
  expect(render({}, true)).toContain('Защита · Слева · Мягкий угол выбран');
  expect(render({liveRecord: {...record, setup: {...record.setup, courtSideV1: undefined, progression: undefined}}}))
    .not.toContain('Soft Angle equipped');
  for (const invalid of [
    {liveRecord: {...record, setup: {...record.setup, seq: 20}}}, {problemText: 'Retry'},
    {reward: {...loss, source: 'canonical' as const}}, {reward: {...loss, won: true}},
  ]) expect(render(invalid)).not.toContain('result-played-plan');
});


it('gives Clubhouse receipt actions the full footer width at 320 and 393 without a breakpoint', () => {
  // Static layout contract, not a native CSS/visual witness. The shared rule
  // must not leave victory/milestone on a narrower layout above 360px.
  const css = readFileSync(new URL('./livingResult.css', import.meta.url), 'utf8');
  const footer = '.living-result[data-club-result] .living-result-actions[data-receipt-route]';
  const actions = css.split(footer + ' {').slice(1).map(block => block.split('}')[0]);
  expect(actions).toHaveLength(1);
  expect(actions[0]).toMatch(/grid-template-columns:\s*minmax\(0, 1fr\);/);
  const secondary = css.split(footer + ' > .living-result-secondary:not(.has-three) {')[1]?.split('}')[0];
  expect(secondary).toMatch(/grid-auto-columns:\s*minmax\(0, 1fr\);/);
  expect(secondary).toMatch(/grid-auto-flow:\s*column;/);
});

it('keeps the committed score and opposing portrait groups together for all Clubhouse outcomes', () => {
  const state = createArchiveCareer(1000, 'sport-stable');
  for (const ru of [false, true]) for (const [won, champion, outcome] of [
    [false, false, 'defeat'], [true, false, 'victory'], [true, true, 'milestone'],
  ] as const) {
    const t = (en:string, local:string) => ru ? local : en;
    const html = renderToStaticMarkup(<LivingResult {...actions} clubhouse state={state} ru={ru} t={t}
      reward={{...loss, rival: 'Mia & Leo', won, champion, scoreLabel: won ? '4–1' : '1–4'}} />);
    expect(html).toContain(`data-outcome="${outcome}"`);
    expect(html).toContain('club-result-faceoff');
    expect(html).toMatch(/living-result-own-label[\s\S]+club-result-rival-art[\s\S]+wx-result-score/);
    expect(html).toContain(`${ru ? 'Ваша пара' : 'Your pair'} ${won ? '4' : '1'}, Mia &amp; Leo ${won ? '1' : '4'}`);
  }
  const css = readFileSync(new URL('./livingResult.css', import.meta.url), 'utf8');
  expect(css.match(/grid-template-columns: minmax\(0, 1fr\) var\(--result-center\) minmax\(0, 1fr\)/g)).toHaveLength(2);
  expect(css).toMatch(/club-result-faceoff \.living-result-rival \{\s+grid-column: 3;/);
});

it('names the pair that actually played on the exact Live scoreboard, not the currently selected partner', () => {
  const base = playLiveSet(stageSetup('advanced').setup, PHYSICAL_POWER_V1_SCALE, 'idle');
  const fresh = createArchiveCareer(1000, 'sport-stable');
  const state = { ...fresh, matchSeq: 21, athlete: { ...fresh.athlete, selectedPartnerId: 'partner_mateo' } };
  const record = { ...base,
    setup: { ...base.setup, seq: 21, rivalName: loss.rival, partnerId: 'partner_sofia', athletes: [
      { ...base.setup.athletes[0], name: 'Alex' }, { ...base.setup.athletes[1], name: 'Sofia' },
      base.setup.athletes[2], base.setup.athletes[3],
    ] as typeof base.setup.athletes },
    outcome: { ...base.outcome, winner: 'far' as const, finalScore: { ...base.outcome.finalScore,
      gamesPlayer: 1, gamesOpponent: 4, setsWonPlayer: 0, setsWonOpponent: 1 } },
  };
  const render = (other: Partial<React.ComponentProps<typeof LivingResult>> = {}) => renderToStaticMarkup(
    <LivingResult {...actions} clubhouse explainRewardSource state={state} liveRecord={record} reward={loss} {...other} />);
  expect(render()).toContain('Alex &amp; Sofia');
  expect(render()).not.toContain('Alex &amp; Mateo');
  expect(render()).toContain('wx-result-played-pair-art');
  expect(render()).toContain('/assets/wave-x/portrait-sofia.webp');
  expect(render()).not.toContain('/assets/wave-x8/busts/bust-mateo-192.webp');
  expect(render({liveRecord:{...record,setup:{...record.setup,partnerId:'unknown'}}}))
    .not.toContain('wx-result-played-pair-art');
  expect(render()).toContain('wx-reward-rematch');
  for (const other of [
    { problemText: 'Reopen' }, { clubhouse: false }, { state: { ...state, matchSeq: 22 } },
    { reward: { ...loss, scoreLabel: '0–4' } }, { reward: { ...loss, source: 'canonical' as const } },
  ]) {
    expect(render(other)).not.toContain('Alex &amp; Sofia');
    expect(render(other)).not.toContain('wx-result-played-pair-art');
  }
});

it('offers saved skill points after an exact ordinary Live win when the next opponent is preserved', () => {
  const base = playLiveSet(stageSetup('advanced').setup, PHYSICAL_POWER_V1_SCALE, 'idle');
  const state = {...createArchiveCareer(1000,'sport-stable'), matchSeq:1, localWins:1};
  const rival = 'Mia & Leo';
  const liveRecord = {...base, setup:{...base.setup,seq:1,frontierIndex:0,champion:false,rivalName:rival},
    outcome:{...base.outcome,winner:'near' as const, finalScore:{...base.outcome.finalScore,gamesPlayer:4,gamesOpponent:1,setsWonPlayer:1,setsWonOpponent:0}}};
  const reward = {...loss, source:'live' as const, won:true, scoreLabel:'4–1',rival};
  const next = matchIntent(state)!;
  const render = (props: Partial<Parameters<typeof LivingResult>[0]> = {}) => renderToStaticMarkup(<LivingResult
    {...actions} state={state} reward={reward} liveRecord={liveRecord} clubhouse explainRewardSource
    preserveLossTraining canSpendDevelopmentPoint onDevelopment={()=>{}} nextLive nextIntent={next}
    bankedWinDevelopmentRival={next.rivalName} {...props}/>);
  expect(render()).toContain('Use saved skill points');
  expect(render()).toContain('After development: Nora &amp; Sam');
  expect(render()).not.toContain('result-new-point');
  expect(render()).toContain('wx-reward-next');
  const trainerInvestment = {track:'power' as const, cost:2000,remaining:3000,from:12,to:13,rival:next.rivalName,open:()=>{}};
  const invest = render({trainerInvestment});
  expect(invest).toContain('result-review-home-investment');
  expect(invest).toContain('Power trainer · $20 Cash · short drill +12 → +13 effort');
  expect(invest).toContain('save all your Cash');
  expect(invest).toContain('wx-reward-home');
  const shorts: ArchiveCase = {kind:'earned', milestone:'milestone:first-win', seq:1, tier:1,
    ppHalf:14, cashCents:0, draws:[{id:'1:shorts:common', duplicate:false}]};
  const earnedState = {...state, archive:{...state.archive!, cases:[shorts],
    owned:['1:shorts:common' as const], eligibility:'1'}};
  const firstWin = render({state:earnedState, trainerInvestment, premium2:true, experience:true, onReviewUpgrade:()=>{}});
  const drawAt = firstWin.indexOf('data-testid="wx-reward-item"');
  const trainerAt = firstWin.indexOf('data-testid="result-review-home-investment"');
  const footerAt = firstWin.indexOf('<footer class="living-result-actions"');
  expect(drawAt).toBeGreaterThan(0);
  expect(trainerAt).toBeGreaterThan(drawAt);
  expect(footerAt).toBeGreaterThan(trainerAt);
  expect(firstWin.indexOf('data-testid="result-title-progress"')).toBeGreaterThan(drawAt);
  expect(firstWin.indexOf('data-testid="earned-case-source"')).toBeGreaterThan(drawAt);
  expect(firstWin.indexOf('data-testid="result-played-plan"')).toBeGreaterThan(drawAt);
  expect(firstWin).toContain('data-first-win-gear="true"');
  const firstOutcome = { ...earnedState, wins:1 };
  const proof = {...liveRecord, slot:`${state.athlete.createdAtMs}:delta:1`};
  const recognized = render({ state:firstOutcome, liveRecord:proof });
  expect(recognized).toContain('data-result-recognition="first-win"');
  expect(recognized).toContain('First career win');
  expect(recognized).toContain('data-reward-accent="first-win"');
  expect(recognized).not.toContain('living-result-earned-sparkle');
  try {
    vi.stubGlobal('window', { location:{ search:'' }, matchMedia: () => ({ matches:true }) });
    const fresh = render({state:firstOutcome, liveRecord:proof, freshReward:true});
    expect(fresh).toContain('living-result-earned-sparkle');
    expect(fresh).toContain('Skip effect');
    expect(fresh).toContain('wx-reward-next');
    expect(render({state:firstOutcome, liveRecord:proof, freshReward:false})).not.toContain('Skip effect');
    expect(render({state:firstOutcome, liveRecord:proof, freshReward:true, problemText:'Reopen'})).not.toContain('Skip effect');
    vi.stubGlobal('window', { location:{ search:'' }, matchMedia: () => ({ matches:false }) });
    expect(render({state:firstOutcome, liveRecord:proof, freshReward:true})).not.toContain('Skip effect');
  } finally { vi.unstubAllGlobals(); }

  const proven = render({state:firstOutcome,liveRecord:{...proof,scale:CONVERGENCE_SCALE},experience:true,premium2:true,rpgGain:12,newPoint:true,
    athleteRpg:{...creditSet(freshRpg(),{id:proof.matchId,won:true}),athleteDevelopmentV1:3},
    firstGlassPractice:{rival,prepare:()=>false}});
  // The validated Unified profile displays the exact earned model as a compact jump to
  // its existing receipt, without adding a claim or changing the settlement actions.
  try {
    const url = localCareerUrl({profile:'full', unifiedAlpha:true});
    vi.stubGlobal('window', { location:url, matchMedia:()=>({matches:false}) });
    const visual = render({state:firstOutcome, liveRecord:{...proof,scale:CONVERGENCE_SCALE},
      experience:true,premium2:true,rpgGain:12,newPoint:true, athleteRpg:{...creditSet(freshRpg(),
        {id:proof.matchId,won:true}),athleteDevelopmentV1:3}});
    expect(visual).toContain('data-testid="wf-prize-art"');
    expect(visual).toContain('data-testid="result-first-reward-jump"');
    expect(visual.match(/data-testid="wx-reward-next"/g)).toHaveLength(1);
    expect(visual).toContain('Earned gear');
    expect(visual.indexOf('wf-prize-art')).toBeLessThan(visual.indexOf('data-testid="wx-reward-item"'));
  } finally {vi.unstubAllGlobals();}
  expect(proven).not.toContain('wf-prize-art');
  expect(proven).toContain('data-testid="result-first-reward-jump"');
  expect(proven).toContain('View earned gear');
  expect(proven).toContain('data-testid="wx-reward-next"');
  expect(proven.indexOf('data-testid="result-first-reward-jump"')).toBeLessThan(proven.indexOf('data-testid="wx-reward-item"'));
  expect(proven).toContain('data-testid="result-first-glass-practice"');
  expect(proven.indexOf('data-testid="wx-reward-item"')).toBeLessThan(proven.indexOf('data-testid="result-first-glass-practice"'));
  expect(proven.indexOf('data-testid="wx-reward-item"')).toBeLessThan(proven.indexOf('data-testid="result-review-final-point"'));
  expect(recognized).not.toContain('result-first-reward-jump');
  expect(recognized).toContain('wx-reward-item');
  expect(recognized).toContain('wx-reward-next');
  const russian = render({ state:firstOutcome, liveRecord:proof, ru:true, t:(_en, ru)=>ru });
  expect(russian).toContain('Первая победа в карьере');
  for (const patch of [
    { state:firstOutcome },
    { liveRecord:proof },
    { state:{...firstOutcome, archive:{...firstOutcome.archive!,owned:[]}},liveRecord:proof },
    { state:{...firstOutcome, archive:{...firstOutcome.archive!,cases:[{...shorts,seq:0}]}},liveRecord:proof },
    { state:firstOutcome, liveRecord:proof, reward:{...reward,scoreLabel:'4–0'} },
    { state:firstOutcome, liveRecord:proof, problemText:'Reopen' },
  ]) {
    expect(render(patch)).not.toContain('data-result-recognition="first-win"');
    expect(render({...patch, freshReward:true})).not.toContain('data-reward-accent');
  }

  expect(firstWin.match(/<button[^>]*data-testid="wx-reward-next"[^>]*>/)?.[0]).not.toContain('autofocus');
  expect(firstWin).toContain('data-testid="px-review-upgrade"');
  expect(firstWin).toContain('data-testid="wx-reward-next"');
  expect(firstWin.match(/data-testid="result-review-home-investment"/g)).toHaveLength(1);
  const free = vi.fn();
  const firstWinFreeTraining = {rival:next.rivalName,open:free};
  const reserve = render({state:{...earnedState,wins:1},trainerInvestment,firstWinFreeTraining});
  expect(reserve.match(/data-testid="result-first-win-free-training"/g)).toHaveLength(1);
  expect(reserve).toContain('Keep Cash · Review free drills');
  expect(reserve).toContain('wx-reward-next');
  expect(reserve).toContain('result-review-home-investment');
  expect(free).not.toHaveBeenCalled();
  expect(render({state:{...earnedState,wins:1},firstWinFreeTraining})).toContain('result-first-win-free-training');
  for (const negative of [
    render({state:earnedState,firstWinFreeTraining}),
    render({state:{...earnedState,wins:1},firstWinFreeTraining:{...firstWinFreeTraining,rival:'Different pair'}}),
    render({state:{...earnedState,wins:1},firstWinFreeTraining,reward:{...reward,source:'canonical'}}),
    render({state:{...earnedState,wins:1},firstWinFreeTraining,busy:true}),
  ]) expect(negative).not.toContain('result-first-win-free-training');
  expect(invest.indexOf('data-testid="result-review-home-investment"')).toBeGreaterThan(
    invest.indexOf('<footer class="living-result-actions"'));

  for (const change of [
    {trainerInvestment:{...trainerInvestment,rival:'Marcos & Elena'}}, {trainerInvestment,problemText:'Reopen'},
    {trainerInvestment,reward:{...reward,champion:true}}, {trainerInvestment,clubhouse:false},
  ]) expect(render(change)).not.toContain('result-review-home-investment');
  for (const change of [{bankedWinDevelopmentRival:undefined},{canSpendDevelopmentPoint:false},
    {bankedWinDevelopmentRival:'Marcos & Elena'},{liveRecord:{...liveRecord,setup:{...liveRecord.setup,seq:0}}},
    {problemText:'Reopen'}, {reward:{...reward, champion:true}}]) expect(render(change)).not.toContain('result-banked-win-development');
});

it('restores the Home landmark on keyboard dismissal without changing the preserved rematch', async () => {
  const { readFileSync } = await import('node:fs');
  const modal = readFileSync(new URL('./LivingResult.tsx', import.meta.url), 'utf8');
  const career = readFileSync(new URL('./WaveX2CareerView.tsx', import.meta.url), 'utf8');
  expect(modal).toMatch(/data-testid="wx-reward-home"[^\n]*onClick=\{event => onHome\(event\.detail === 0\)\}/);
  expect(career).toMatch(/if \(modal \|\| keyboardDestination.current !== tab\) return;[\s\S]*?\}, \[tab, modal\]\);/);
  expect(career).toMatch(/if \(next === tab && !modal\) routeContent.current\?\.focus[\s\S]*?else keyboardDestination.current = next;/);
  const resultHome = career.match(/onHome=\{keyboard => \{([\s\S]*?)\}\} \/>/)?.[1];
  expect(resultHome).toMatch(/if \(preserveDeclinedRematch\) prepareFromResult\(\);[\s\S]*onDismissReward\(\);[\s\S]*goFromControl\('home', keyboard\);/);
});

it('keeps the first-win goal with the real rematch after a matching ordinary Live defeat', () => {
  const state = createArchiveCareer(1000, 'sport-stable');
  state.matchSeq = 1;
  state.archive!.eligibility = '1';
  const base = playLiveSet(stageSetup('advanced').setup, PHYSICAL_POWER_V1_SCALE, 'idle');
  // Presentation fixture only; the exact score/outcome/setup gates are exercised here.
  const record = {...base, slot:`${state.athlete.createdAtMs}:delta:1`, setup:{...base.setup, seq:1, frontierIndex:0, rivalName:loss.rival, champion:false},
    outcome:{...base.outcome, winner:'far' as const, finalScore:{...base.outcome.finalScore,
      gamesPlayer:1, gamesOpponent:4, setsWonPlayer:0, setsWonOpponent:1}}};
  const render = (props: Partial<Parameters<typeof LivingResult>[0]> = {}) => renderToStaticMarkup(
    <LivingResult {...actions} clubhouse explainRewardSource state={state} reward={loss} liveRecord={record} {...props}/>);
  expect(render()).toContain('Win a set to earn your first gear case.');
  const firstGlassPractice={rival:loss.rival,prepare:()=>false};
  const help=render({firstGlassPractice,liveRecord:{...record,scale:CONVERGENCE_SCALE}});
  expect(help).toContain('data-testid="result-first-glass-practice"');
  expect(help).toContain('You returned a ball off the glass in this set.');
  expect(help.indexOf('result-first-glass-practice')).toBeLessThan(help.indexOf('result-review-final-point'));
  expect(help).not.toContain('wx-own-warmup-dialog');
  expect(render({firstGlassPractice,problemText:'Reopen'})).not.toContain('result-first-glass-practice');
  expect(render({firstGlassPractice,state:{...state,matchSeq:2},liveRecord:{...record,slot:`${state.athlete.createdAtMs}:delta:2`,setup:{...record.setup,seq:2}}})).not.toContain('result-first-glass-practice');
  const html=render({liveLossSetupReview:{rival:loss.rival,open:noOp}});
  expect(html).toContain('data-testid="wx-reward-rematch"');
  expect(html).toContain('Review training before a rematch');
  expect(html.match(/data-testid="wx-reward-train"/g)).toHaveLength(1);
  expect(html.indexOf('data-testid="wx-reward-rematch"')).toBeLessThan(html.indexOf('data-testid="result-first-loss-choices"'));
  expect(html.indexOf('data-testid="result-first-loss-choices"')).toBeLessThan(html.indexOf('data-testid="wx-reward-review-rematch"'));
  expect(render({ru:true,t:(_en,ru)=>ru})).toContain('К тренировкам перед реваншем');
  for (const change of [{liveRecord:{...record,slot:'another:delta:1'}},
    {state:{...state,matchSeq:2},liveRecord:{...record,slot:`${state.athlete.createdAtMs}:delta:2`,setup:{...record.setup,seq:2}}},
    {reward:{...loss,source:'canonical' as const}}, {busy:true}, {problemText:'Reopen'}, {onRematch:undefined}]) {
    expect(render(change)).not.toContain('result-first-loss-choices');
  }
  expect(render({ru:true,t:(_en,ru) => ru})).toContain('Выиграйте сет, чтобы получить первый кейс экипировки.');
  for (const change of [{busy:true}, {problemText:'Reopen'}, {onRematch:undefined}, {clubhouse:false},
    {state:{...state,wins:1}}, {reward:{...loss,won:true}}, {reward:{...loss,source:'canonical' as const}},
    {liveRecord:{...record,setup:{...record.setup,seq:2}}}]) {
    expect(render(change)).not.toContain('Win a set to earn your first gear case.');
  }
});

it('hands an exact earned club title to the existing next objective, not a new match or story action', () => {
  const state = createArchiveCareer(1000, 'sport-stable');
  const base = playLiveSet(stageSetup('advanced').setup, PHYSICAL_POWER_V1_SCALE, 'idle');
  // Rendering fixture; the title award, receipt, and next intent are distinct inputs.
  const rival = 'Inez & Dani';
  const record = {...base, setup:{...base.setup, seq:3, frontierIndex:0, rivalName:rival, champion:true},
    outcome:{...base.outcome, winner:'near' as const, finalScore:{...base.outcome.finalScore,
      gamesPlayer:4, gamesOpponent:2, setsWonPlayer:1, setsWonOpponent:0}}};
  state.matchSeq = 3; state.cleared = 1; state.titles = 1; state.wins = 3; state.localWins = 0;
  state.archive!.cases = [{kind:'earned',milestone:'milestone:title:1',seq:3,tier:1,ppHalf:0,cashCents:0,draws:[]}];
  const reward = {...loss, scoreLabel:'4–2', rival, champion:true, won:true};
  const render = (change: Partial<Parameters<typeof LivingResult>[0]> = {}) => renderToStaticMarkup(
    <LivingResult {...actions} clubhouse explainRewardSource state={state} reward={reward} liveRecord={record} nextIntent={matchIntent(state)} {...change}/>);
  const html = render();
  expect(html).toContain('aria-label="Next: Regional Clay Circuit"');
  expect(html).toContain('Regional Clay Circuit');
  expect(html).toContain('Club wins to unlock title set · 0/2');
  const duplicate = {...state,archive:{...state.archive!,owned:['1:racket:common'] as NonNullable<typeof state.archive>['owned'],cases:[{
    ...state.archive!.cases[0]!,ppHalf:6,cashCents:200,draws:[{id:'1:racket:common' as const,duplicate:true}],
  }]}};
  const scoped = {...record,slot:`${state.athlete.createdAtMs}:delta:${state.matchSeq}`};
  const dupReward = {...reward,cashCents:4800};
  const dup = render({state:duplicate,reward:dupReward,liveRecord:scoped});
  expect(dup).toContain('Title case: duplicate gear. No new item.');
  expect(dup).toContain('data-testid="wx-duplicate-cash"');
  expect(dup.indexOf('Title won')).toBeLessThan(dup.indexOf('data-testid="result-first-title-next"'));
  expect(dup.indexOf('data-testid="result-first-title-next"')).toBeLessThan(dup.indexOf('Match Cash'));
  expect(dup.indexOf('Match Cash')).toBeLessThan(dup.indexOf('Title case: duplicate gear.'));
  expect(dup).toContain('+$46');
  expect(dup).toContain('+$2');
  expect(dup).not.toContain('+$48');
  expect(dup).toContain('credited separately from Match Cash');
  expect(dup).not.toContain('included in Cash above');
  expect(dup.match(/data-testid="wx-reward-next"/g)).toHaveLength(1);
  expect(dup.match(/data-testid="result-title-objective"/g)).toHaveLength(1);
  expect(dup).not.toContain('data-testid="wx-result-purse"');
  expect(dup.match(/Earned case opened automatically\./g)).toHaveLength(1);
  expect(dup).toContain('The item and bonus PP amount are random.');
  expect(dup.indexOf('Title case: duplicate gear.')).toBeLessThan(dup.indexOf('Earned case opened automatically.'));
  const zeroPurse = render({state:duplicate,reward:{...dupReward,cashCents:200},liveRecord:scoped});
  expect(zeroPurse).toMatch(/class="x2-gain" data-zero="true"><span>[^<]*<svg[\s\S]*?Match Cash<\/span><strong>\+\$0<\/strong>/);
  const duplicateRu = render({state:duplicate,reward:dupReward,liveRecord:scoped,ru:true,t:(_en,ru)=>ru});
  expect(duplicateRu).toContain('Титульный кейс: дубликат.');
  expect(duplicateRu).toContain('зачислено отдельно от денег за сет');
  expect(duplicateRu).not.toContain('уже в сумме выше');
  const aggregate = render({state:duplicate,reward:dupReward,liveRecord:record});
  expect(aggregate).toContain('+$48');
  expect(aggregate).toContain('included in Cash above');
  expect(aggregate).not.toContain('credited separately from Match Cash');
  for (const check of [
    render({state:duplicate,reward:dupReward,liveRecord:record}),
    render({state:duplicate,reward:{...dupReward,source:'canonical'}}),
    render({state:duplicate,reward:dupReward,liveRecord:scoped,problemText:'Reopen'}),
    render({state:{...duplicate,archive:{...duplicate.archive,cases:[{...duplicate.archive.cases[0]!,
      cashCents:0,draws:[{id:'1:jersey:common',duplicate:false}]}]}},reward:dupReward,liveRecord:scoped}),
  ]) expect(check).not.toContain('data-testid="result-first-title-next"');
  const authority = matchIntent(state)!;
  expect(html).toContain(`Next opponents: ${authority.rivalName.replace('&', '&amp;')}`);
  const staleIntent = render({nextIntent:{...authority, rivalName:'Mia & Leo'}});
  expect(staleIntent).toContain('result-title-objective');
  expect(staleIntent).not.toContain('Next opponents: Mia');

  const crown = {...state, cleared:4, titles:4, archive:{...state.archive!,cases:[{
    kind:'earned' as const,milestone:'milestone:title:4',seq:3,tier:4 as const,ppHalf:0,cashCents:0,draws:[],
  }]}};
  const crownReward = {...reward,rival:'Helena & Marco'};
  const crownReceipt = {...record,setup:{...record.setup,frontierIndex:3,rivalName:crownReward.rival}};
  const crownHtml = render({state:crown,reward:crownReward,liveRecord:crownReceipt,nextIntent:matchIntent(crown)});
  expect(crownHtml).toContain('aria-label="Next: Champions Arena"');
  expect(crownHtml).toContain('Arena wins to unlock cups · 0/2');

  expect(html.match(/data-testid="wx-reward-next"/g)).toHaveLength(1);
  expect(html).not.toContain('Play next set');
  expect(render({ru:true,t:(_en,ru) => ru})).toContain('aria-label="Далее: Региональный грунт"');
  for (const change of [{problemText:'Reopen'}, {clubhouse:false}, {reward:{...reward,rival:'Mia & Leo'}},
    {liveRecord:{...record,setup:{...record.setup,seq:2}}},
    {state:{...state,archive:{...state.archive!,cases:[]}}}]) expect(render(change)).not.toContain('result-title-objective');
});

it('anchors the confirmed title handoff to the existing Career activity only after the Result releases', async () => {
  const career = readFileSync(new URL('./WaveX2CareerView.tsx', import.meta.url), 'utf8');
  expect(career).toMatch(/if \(tab !== 'career' \|\| modal \|\| !request\) return;[\s\S]*?wx-career-now[\s\S]*?lc-play[\s\S]*?\.focus\(/);
  expect(career).toMatch(/onNext=\{\(keyboard, titleObjective\) => \{[\s\S]*if \(titleObjective\) titleObjectiveFocus.current = \{keyboard, career:state.athlete.createdAtMs, seq:state.matchSeq\};/);
});

it('uses the existing Train slot for supported Quick coaching without changing Rematch or inventing loss causation', () => {
  const fresh = createArchiveCareer(1000, 'sport-stable');
  const sample = settleDeltaMatch(lockDeltaTactic(prepareDeltaMatch(fresh, false, 'balanced'), 'balanced'), 'balanced');
  const at = 26;
  const last = { ...sample.last!, champion:false, arenaEvent:undefined, match:{...sample.last!.match,
    opponentName:'Bruno & Alba', winner:'opponent_pair' as const, seed:fresh.athlete.createdAtMs + ':delta:' + at,
    finalScore:{...sample.last!.match.finalScore, gamesPlayer:1,gamesOpponent:4}} };
  const state = {...fresh,cleared:4,titles:4,matchSeq:at,last};
  const reward = {...loss,source:'canonical' as const,rival:last.match.opponentName, cashCents:last.cashCents,xp:last.xp};
  const quickControlReview = {rival:reward.rival,succeeded:2,attempts:6,open:noOp};
  const render = (props: Partial<Parameters<typeof LivingResult>[0]> = {}) => renderToStaticMarkup(
    <LivingResult {...actions} clubhouse preserveLossTraining explainRewardSource conciseLossResult
      state={state} reward={reward} quickControlReview={quickControlReview} {...props}/>);
  const html = render();
  expect(html).toContain('2/6 evaluated pair lobs succeeded in this Quick set.');
  expect(html).toContain('Review Control drills');
  expect(html.match(/data-testid="wx-reward-train"/g)).toHaveLength(1);
  expect(html.indexOf('data-testid="wx-reward-rematch"')).toBeLessThan(html.indexOf('data-testid="wx-reward-train"'));
  expect(render({ru:true,t:(_en,ru) => ru})).toContain('К тренировкам контроля');
  for (const props of [{quickControlReview:undefined},{quickControlReview:{...quickControlReview,rival:'Santi & Clara'}},
    {reward:{...reward,scoreLabel:'0–4'}},{problemText:'Reopen'},
    {state:{...state,last:{...last,arenaEvent:'glass' as const}}},
    {state:{...state,matchSeq:27}},{reward:{...reward,source:'live' as const}}]) {
    const fallback = render(props);
    expect(fallback).not.toContain('Review Control drills');
    expect(fallback).toContain('>Train</button>');
  }
});

it('keeps the Quick coaching transition in existing exact preparation and focuses Control after dismissal', () => {
  const source = readFileSync(new URL('./WaveX2CareerView.tsx', import.meta.url), 'utf8');
  expect(source).toMatch(/quickLobTrainingChoice\(state, convergence\?\.rpg.earnedSets.at\(-1\)\)/);
  expect(source).toMatch(/quickControlReview=\{quickLobLesson && quickControlTarget \? \{\.\.\.quickLobLesson, open: keyboard => \{[\s\S]*?rememberPreparation\(quickControlTarget\);[\s\S]*?onDismissReward\(\);[\s\S]*?setTrainingFocusRequest\(\{axis:'control', keyboard\}\);[\s\S]*?go\('athlete', 'training'\)/);
});

it('shows an exact imported 1–1 as a title-set win, not a won championship', () => {
  const base = playLiveSet(stageSetup('advanced').setup, PHYSICAL_POWER_V1_SCALE, 'idle');
  const fresh = createArchiveCareer(1000,'sport-stable');
  const rival = 'Camila & Diego';
  const world = {...fresh.world!, integrated:true as const, finishImportedSeries:true as const,
    series:{won:1,lost:1},lastSeries:{frontier:1,seq:8,won:1,lost:1}};
  const state = {...fresh, cleared:1, titles:1, wins:6, localWins:2, matchSeq:8, world};
  const record = {...base,setup:{...base.setup,seq:8,champion:true,frontierIndex:1,rivalName:rival},
    outcome:{...base.outcome,winner:'near' as const,finalScore:{...base.outcome.finalScore,gamesPlayer:4,gamesOpponent:2,setsWonPlayer:1,setsWonOpponent:0}}};
  const reward = {...loss,rival,champion:true,won:true,scoreLabel:'4–2'};
  const render = (change:Partial<Parameters<typeof LivingResult>[0]> = {}) => renderToStaticMarkup(
    <LivingResult {...actions} clubhouse explainRewardSource state={state} reward={reward} liveRecord={record}
      nextIntent={matchIntent(state)} {...change}/>);
  const html = render();
  expect(html).toContain('Title set won');
  expect(html).not.toContain('Title won');
  expect(html).toContain('Series tied 1–1');
  expect(html).toContain('See deciding set');
  expect(html).toContain('data-outcome="victory"');
  expect(html.match(/data-testid="wx-reward-next"/g)).toHaveLength(1);
  expect(render({ru:true,t:(_en,ru) => ru})).toContain('Счёт в серии 1–1');
  expect(render({nextIntent:null})).toContain('Title set won');
  expect(render({nextIntent:null})).not.toContain('See deciding set');

  // The compatibility importer recognizes an already prepared Bo3 title at
  // 0–0 without a one-set legacy marker. Its first win writes a real 1–0.
  const preImport = prepareDeltaMatch({...state, matchSeq:7,world:{...world,integrated:undefined,
    functional:undefined, finishImportedSeries:undefined, lastSeries:undefined, series:{won:0,lost:0}}},true,'balanced');
  expect(preImport.draft).toMatchObject({champion:true,rivalName:rival});
  const migrated = initializeIntegratedWorld(preImport);
  expect(migrated.world?.finishImportedSeries).toBe(true);
  const afterFirst = recordCareerWorld(migrated,rival,true,true)!;
  expect(afterFirst.lastSeries).toEqual({frontier:1,seq:8,won:1,lost:0});
  const first = render({state:{...state,world:afterFirst}});
  expect(first).toContain('Title set won');
  expect(first).toContain('Series score 1–0');
  expect(first).toContain('See next title set');
  expect(first).not.toContain('See deciding set');
  expect(first).not.toContain('Title won');
  expect(render({state:{...state,world:{...afterFirst,lastSeries:{...afterFirst.lastSeries!,lost:1}}}})).not.toContain('result-imported-series');

  for (const change of [
    {clubhouse:false}, {problemText:'Reopen'},
    {reward:{...reward, scoreLabel:'4–1'}},
    {liveRecord:{...record,setup:{...record.setup,seq:7}}},
    {state:{...state,world:{...world,lastSeries:{...world.lastSeries,seq:7}}}},
    {state:{...state,world:{...world,series:{won:0,lost:1}}}},
  ]) expect(render(change)).not.toContain('result-imported-series');
  const final = {...state,cleared:2,localWins:0,world:{...world,finishImportedSeries:undefined,
    series:{won:0,lost:0},lastSeries:{...world.lastSeries,won:2}},
    archive:{...fresh.archive!,cases:[{kind:'earned' as const,milestone:'milestone:title:2',seq:8,tier:2 as const,
      cashCents:0,ppHalf:0,draws:[]}]}};
  expect(render({state:final,nextIntent:matchIntent(final)})).toContain('Title won');
  expect(render({state:final,nextIntent:matchIntent(final)})).not.toContain('result-imported-series');
  expect(render({freshReward:true})).not.toContain('data-reward-accent');
});

it('marks zero-value reward slots with data-zero without altering non-zero earned rewards', () => {
  const state = createArchiveCareer(1000, 'sport-stable');
  const html = renderToStaticMarkup(
    <LivingResult {...actions} clubhouse state={state} reward={loss} resultPP={0} rpgGain={10} />,
  );
  expect(html).toContain('class="x2-gain" data-zero="true"><span><svg');
  expect(html).toContain('+0</strong>');
  expect(html).toContain('data-testid="wx-athlete-xp">+10</strong>');
  const positivePp = renderToStaticMarkup(
    <LivingResult {...actions} clubhouse state={state} reward={loss} resultPP={2} rpgGain={10} />,
  );
  expect(positivePp).not.toContain('data-zero="true"');
});

it('offers setup review separately from immediate rematch only on the matching ordinary Live loss', () => {
  const state = createArchiveCareer(1000, 'sport-stable');
  const props = {...actions, clubhouse: true, state, reward: loss,
    liveLossSetupReview: {rival: loss.rival, open: noOp},
    changeoverReview: {rival:loss.rival, from:'balanced' as const, to:'net_pressure' as const, open:noOp}};
  const render = (change: Partial<typeof props & {problemText: string}> = {}) =>
    renderToStaticMarkup(<LivingResult {...props} {...change} />);
  expect(render()).toContain('data-testid="wx-reward-review-rematch"');
  expect(render()).toContain('Review rematch setup');
  expect(render()).toContain('Prepare rematch with Net pressure');
  expect(render()).toContain('After game 1: Balanced → Net pressure');
  expect(render({changeoverReview:undefined})).not.toContain('wx-reward-use-changeover');
  expect(render({changeoverReview:undefined})).toContain('wx-reward-review-rematch');
  expect(render()).toMatch(/autofocus=""[^>]*data-testid="wx-reward-rematch"/);
  expect(render()).toContain('data-testid="wx-reward-train"');
  for (const change of [
    {clubhouse: false}, {busy: true}, {problemText: 'Recover save'},
    {reward: {...loss, won: true}}, {reward: {...loss, champion: true}},
    {reward: {...loss, arenaEvent: 'glass' as const}}, {reward: {...loss, source: 'canonical' as const}},
    {liveLossSetupReview: {rival: 'Mia & Leo', open: noOp}},
    {state: prepareDeltaMatch(state, false, 'balanced')},
  ]) {
    expect(render(change)).not.toContain('wx-reward-review-rematch');
    expect(render(change)).not.toContain('wx-reward-use-changeover');
  }
});

it('offers the final verified point without hiding the ordinary Live receipt actions', () => {
  const initial = createArchiveCareer(1000, 'sport-stable');
  const seq = 1;
  const state = {...initial, matchSeq:seq};
  const setup = {...stageSetup('early').setup, seed:`${state.athlete.createdAtMs}:delta:${seq}`, seq, champion:false};
  const liveRecord = playLiveSet(setup, CONVERGENCE_SCALE, 'idle');
  const score = liveRecord.outcome.finalScore;
  const reward = {...loss, won:liveRecord.outcome.winner === 'near', rival:setup.rivalName,
    scoreLabel:`${score.gamesPlayer}–${score.gamesOpponent}`};
  const render = (change:Partial<Parameters<typeof LivingResult>[0]> = {}) => renderToStaticMarkup(
    <LivingResult {...actions} clubhouse explainRewardSource state={state} reward={reward} liveRecord={liveRecord} {...change} />);
  expect(render()).toContain('data-testid="result-review-final-point"');
  expect(render()).toContain(reward.won?'wx-reward-next':'wx-reward-rematch');
  expect(render()).not.toContain('result-final-point-details');
  expect(render()).toContain('result-set-summary');
  expect(render()).toContain('Active sim:');
  expect(render()).toContain('No intervention recorded');

  const record = earnedRecord('test', undefined);
  try {
    vi.stubGlobal('window', {location:{pathname:'/playtest',hostname:'localhost',search:'?visualPilot1=1'}});
    for(const ru of [false,true]) {
      const localized=(en:string, local:string)=>ru?local:en;
      const pilot=renderToStaticMarkup(<CollectionMasteryProvider value={{variant:2,record}}>
        <LivingResult {...actions} clubhouse explainRewardSource state={state} reward={reward} liveRecord={liveRecord} ru={ru} t={localized}/>
      </CollectionMasteryProvider>);
      expect(pilot).toContain('data-premium-result-pilot="true"');
      expect(pilot).toContain(ru?'Подробности сета':'Set details');
      expect(pilot).toMatch(/<details[^>]+pilot-result-analysis[\s\S]+result-set-summary/);
      expect(pilot.match(/data-testid="wx-athlete-xp"/g)).toHaveLength(1);
      expect(pilot.indexOf('wx-result-score')).toBeLessThan(pilot.indexOf('wx-athlete-xp'));
      expect(pilot.indexOf('wx-athlete-xp')).toBeLessThan(pilot.indexOf('pilot-result-analysis'));
      expect(pilot).toContain(reward.won?'wx-reward-next':'wx-reward-rematch');
      const options = pilot.match(/<details[^>]+pilot-result-options[^>]*>([\s\S]*?)<\/details>/)?.[1];
      expect(options).toContain(ru?'Другие действия':'Other options');
      expect(options).toContain('wx-reward-home');
      expect(options).not.toContain(reward.won?'wx-reward-next':'wx-reward-rematch');
      expect(pilot).not.toContain('</svg>PP</span><strong>+0</strong>');
      expect(pilot).toContain('data-no-pp="true"');
    }
    expect(render()).not.toContain('pilot-result-analysis');
  } finally { vi.unstubAllGlobals(); }

  expect(render({liveRecord:{...liveRecord,attempts:[{...liveRecord.attempts[0]!,inputs:[{tick:1} as never]}]}}))
    .toContain('Intervention recorded');
  expect(render({liveRecord:{...liveRecord,slot:'different-career:delta:1'}})).not.toContain('result-set-summary');
  expect(render({liveRecord:{...liveRecord,slot:'foreign:delta:1',setup:{...liveRecord.setup,seed:'foreign:delta:1'}}})).not.toContain('result-set-summary');
  expect(render({reward:{...reward,champion:true}})).not.toContain('result-set-summary');
  for(const override of [
    {clubhouse:false}, {busy:true}, {problemText:'Reopen Career'}, {reward:{...reward,champion:true}},
    {reward:{...reward,source:'canonical' as const}}, {reward:{...reward,scoreLabel:'0–0'}},
    {state:{...state,matchSeq:2}},
  ]) expect(render(override)).not.toContain('result-review-final-point');
});

it('offers an early winner a no-spend route to the same next ordinary setup without replacing immediate Play', () => {
  const state = { ...createArchiveCareer(1000, 'sport-stable'), matchSeq: 1, wins: 1, localWins: 1 };
  const base = playLiveSet(stageSetup('advanced').setup, CONVERGENCE_SCALE, 'idle');
  const reward = { ...loss, rival: 'Mia & Leo', won: true, scoreLabel: '4–1' };
  // Display fixture only, not a played first set or an acceptance witness.
  const liveRecord = { ...base, slot: '1000:delta:1',
    setup: { ...base.setup, seq: 1, frontierIndex: 0, champion: false, rivalName: reward.rival },
    outcome: { ...base.outcome, winner: 'near' as const, finalScore: { ...base.outcome.finalScore,
      gamesPlayer: 4, gamesOpponent: 1, setsWonPlayer: 1, setsWonOpponent: 0 } } };
  const nextIntent = matchIntent(state)!;
  const liveWinSetupReview = { rival: 'Nora & Sam', open: noOp };
  const render = (change: Partial<Parameters<typeof LivingResult>[0]> = {}) => renderToStaticMarkup(
    <LivingResult {...actions} clubhouse explainRewardSource reward={reward} liveRecord={liveRecord}
      state={state} nextIntent={nextIntent} canSpendDevelopmentPoint={false} liveWinSetupReview={liveWinSetupReview} {...change} />);
  expect(render()).not.toContain('wx-reward-use-changeover');
  const changeoverReview = {from:'balanced' as const, to:'net_pressure' as const, open:noOp, rival:'Nora & Sam'};
  const withSwitch = (change: Partial<Parameters<typeof LivingResult>[0]> = {}) => render({changeoverReview,...change});
  expect(withSwitch()).toContain('Prepare vs Nora &amp; Sam with Net pressure');
  expect(withSwitch()).toContain('Review next setup');
  expect(withSwitch({changeoverReview:{...changeoverReview,rival:'Mia & Leo'}})).not.toContain('wx-reward-use-changeover');
  const html = render();
  expect(html).toContain('data-testid="wx-reward-review-next"');
  expect(html).toContain('Review next setup');
  expect(html).toContain('Nora &amp; Sam');
  expect(html).toContain('data-testid="wx-reward-next"');
  expect(html).toContain('data-testid="wx-reward-home"');
  expect(html).not.toMatch(/result-development|result-trainer-investment|wx-reward-review-rematch/);
  expect(render({ ru: true, t: (_en, russian) => russian })).toContain('К подготовке к следующему сету');
  const prepared = prepareDeltaMatch(state, false, 'balanced');
  expect(prepared.draft).toBeTruthy();
  for (const change of [{ busy: true }, { problemText: 'Reopen' }, { clubhouse: false },
    { state: prepared }, { state: { ...state, tour: { completed: { styles: 0, mastery: 0 },
      active: { format: 'styles' as const, rounds: [] } } } },
    { liveWinSetupReview: { ...liveWinSetupReview, rival: 'Mia & Leo' } }, { nextLive: false },
    { nextIntent: null }, { nextIntent: { ...nextIntent, live: false } }, { nextIntent: { ...nextIntent, champion: true } },
    { nextIntent: { ...nextIntent, rivalName: 'Mia & Leo' } }, { reward: { ...reward, champion: true } },
    { reward: { ...reward, source: 'canonical' as const } }, { reward: { ...reward, won: false } }, { liveRecord: undefined },
    { liveRecord: { ...liveRecord, setup: { ...liveRecord.setup, seq: 2 } } },
    { liveRecord: { ...liveRecord, setup: { ...liveRecord.setup, champion: true } } }]) {
    expect(render(change)).not.toContain('wx-reward-review-next');
    expect(withSwitch(change)).not.toContain('wx-reward-use-changeover');
  }
});

it('places the exact ordinary Live result at its played club without marking a title', () => {
  // Presentation-only fixture. Real-play verification uses previously earned receipts.
  const original = createArchiveCareer(1000, 'sport-stable');
  const state = { ...original, cleared: 1, matchSeq: 8 };
  const base = playLiveSet(stageSetup('advanced').setup, CONVERGENCE_SCALE, 'idle');
  const reward = { ...loss, rival: 'Rafa & Bea', scoreLabel: '2–4' };
  const liveRecord = { ...base, slot: '1000:delta:8',
    setup: { ...base.setup, seq: 8, frontierIndex: 1, champion: false, bo3Leg: undefined, rivalName: reward.rival },
    outcome: { ...base.outcome, winner: 'far' as const, finalScore: { ...base.outcome.finalScore,
      gamesPlayer: 2, gamesOpponent: 4, setsWonPlayer: 0, setsWonOpponent: 1 } } };
  const render = (change: Partial<Parameters<typeof LivingResult>[0]> = {}) => renderToStaticMarkup(
    <LivingResult {...actions} clubhouse explainRewardSource state={state} reward={reward} liveRecord={liveRecord} {...change} />);
  const html = render();
  expect(html).toContain('data-testid="wx-result-played-venue"');
  expect(html).toContain('Regional Clay Circuit');
  expect(html).toContain('/assets/duet-visual-excellence/career/emblem-regional-clay-circuit.webp');
  expect(html).toContain('On court');
  expect(html).toContain('Set lost');
  expect(html).toContain('data-testid="wx-reward-rematch"');
  expect(html).not.toContain('wx-result-earned-club-emblem');
  expect(render({ru: true, t: (_en, ru) => ru})).toContain('Региональный грунт');
  for (const change of [
    { clubhouse: false }, { explainRewardSource: false }, { problemText: 'Reopen' },
    { reward: {...reward, source: 'canonical' as const} },
    { reward: {...reward, arenaEvent: 'glass' as const} }, { reward: {...reward, champion: true} },
    { reward: {...reward, won: true} }, { reward: {...reward, scoreLabel: '1–4'} },
    { liveRecord: undefined }, { liveRecord: {...liveRecord, slot:'2000:delta:8'} },
    { liveRecord: {...liveRecord, setup: {...liveRecord.setup, seq:7}} },
    { liveRecord: {...liveRecord, setup: {...liveRecord.setup, frontierIndex:0}} },
    { liveRecord: {...liveRecord, setup: {...liveRecord.setup, frontierIndex:4}} },
    { liveRecord: {...liveRecord, setup: {...liveRecord.setup, champion:true}} },
    { state: {...state, cleared: 2} },
  ]) expect(render(change)).not.toContain('wx-result-played-venue');
});

it('detects hidden rewards or gear below the Result fold and clears near bottom', () => {
  expect(hasResultOverflowBelow({ scrollHeight: 520, clientHeight: 320, scrollTop: 0 })).toBe(true);
  expect(hasResultOverflowBelow({ scrollHeight: 520, clientHeight: 320, scrollTop: 120 })).toBe(true);
  expect(hasResultOverflowBelow({ scrollHeight: 520, clientHeight: 320, scrollTop: 185 })).toBe(false);
  expect(hasResultOverflowBelow({ scrollHeight: 326, clientHeight: 320, scrollTop: 0 })).toBe(false);
});

it('gives a genuinely earned skill point one immediate action on the unified result, not on a non-award', () => {
  const url=localCareerUrl({profile:'full',unifiedAlpha:true});
  vi.stubGlobal('window',{location:url});
  try {
    const state=createArchiveCareer(1000,'sport-stable');
    const render=(newPoint:boolean,available:boolean)=>renderToStaticMarkup(<LivingResult {...actions} clubhouse state={state}
      reward={loss} newPoint={newPoint} canSpendDevelopmentPoint={available}
      onDevelopment={noOp} preserveLossTraining />);
    const html=render(true,true);
    expect(html.match(/data-testid="result-development"/g)).toHaveLength(1);
    expect(html).toContain('living-result-earned-development');
    expect(html.indexOf('data-testid="result-development"')).toBeLessThan(html.indexOf('data-testid="wx-reward-rematch"'));
    expect(render(true,false)).not.toContain('data-testid="result-development"');
    expect(render(false,true)).not.toContain('living-result-earned-development');
  } finally {vi.unstubAllGlobals();}
});

it('celebrates only a recorded terminal Cup placement in the premium headline', () => {
  try {
    vi.stubGlobal('window', {location:{pathname:'/playtest',hostname:'localhost',search:'?visualPilot1=1'}});
    const render = (won:boolean, ranked:Partial<NonNullable<Parameters<typeof LivingResult>[0]['rankedEvent']>>={}, ru=false) =>
      renderToStaticMarkup(<CollectionMasteryProvider value={{variant:2,record:earnedRecord('test',undefined)}}>
        <LivingResult {...actions} t={(en, local)=>ru?local:en} ru={ru} clubhouse
          state={createArchiveCareer(1000,'sport-stable')} reward={{...loss,won}}
          rankedEvent={{format:'cup',tier:'regional',ordinal:1,active:false,open:noOp,...ranked}}/>
      </CollectionMasteryProvider>);
    expect(render(true,{placement:'champion'})).toMatch(/id="x2-result-title"[^>]*>Cup champion<\/h2>/);
    expect(render(true,{placement:'champion'})).toContain('data-outcome="milestone"');
    expect(render(false,{placement:'runner-up'},true)).toMatch(/id="x2-result-title"[^>]*>Финалист кубка<\/h2>/);
    expect(render(false,{placement:'semifinal'})).toMatch(/id="x2-result-title"[^>]*>Cup semifinalist<\/h2>/);
    expect(render(true,{active:true,nextRival:'Rivals'})).toMatch(/id="x2-result-title"[^>]*>Set won<\/h2>/);
    expect(render(false,{placement:'champion'})).toMatch(/id="x2-result-title"[^>]*>Set lost<\/h2>/);
    expect(render(true,{placement:'champion'})).toContain('Ordinary match rewards only.');
    expect(render(false,{placement:'runner-up'})).toContain('View cup bracket');
  } finally { vi.unstubAllGlobals(); }
});


it('keeps one exact unified earned item by the score before secondary reward details and preserves older profiles', () => {
  const state0=createArchiveCareer(1000,'sport-stable');
  const matchSeq=7, rival='Mia & Leo', slot=`${state0.athlete.createdAtMs}:delta:${matchSeq}`;
  const item = '1:shoes:rare' as const;
  const earned:ArchiveCase={kind:'earned',milestone:'milestone:first-win',seq:matchSeq,tier:1,
    ppHalf:0,cashCents:0,draws:[{id:item,duplicate:false}]};
  // Presentation fixture only; genuine signed records are verified in the browser.
  const state={...state0,matchSeq,wins:4,archive:{...state0.archive!,cases:[earned],owned:[item]}};
  const record={matchId:'display-prize',slot,setup:{...stageSetup('early').setup,seq:matchSeq,rivalName:rival},
    outcome:{winner:'near',finalScore:{gamesPlayer:4,gamesOpponent:2,setsWonPlayer:1,setsWonOpponent:0}}} as unknown as LiveMatchRecord;
  const reward={...loss,rival,won:true,scoreLabel:'4–2'};
  const query='?unifiedPremiumTestV1=1&careerReputation1=1&manualServiceCareer1=6&collectionMastery1=2&visualPilot1=1&authoredKitMotion1=1&racketRolesV1=1&rarityOverlapV1=1&regionalRotation1=1&worldDraw1=1';
  const setLocation=(search=query)=>vi.stubGlobal('window',{location:{pathname:'/playtest',hostname:'localhost',search},matchMedia:()=>({matches:false})});
  const render=(change:Partial<Parameters<typeof LivingResult>[0]>={})=>renderToStaticMarkup(
    <CollectionMasteryProvider value={{variant:2,record:earnedRecord('test',undefined)}}>
      <LivingResult {...actions} clubhouse explainRewardSource premium2 state={state} liveRecord={record}
        onReviewUpgrade={noOp} reward={reward} {...change}/>
    </CollectionMasteryProvider>);
  try {
    setLocation();
    const html=render();
    const spot=html.indexOf('data-testid="result-earned-spotlight"');
    expect(spot).toBeGreaterThan(html.indexOf('data-testid="wx-result-score"'));
    expect(spot).toBeLessThan(html.indexOf('aria-label="Set rewards"'));
    expect(spot).toBeLessThan(html.indexOf('data-testid="wx-reward-item"'));
    expect(html).toContain('data-model="1:shoes:rare" data-outcome="new"');
    expect(html).toContain('Compare gear');
    expect(render({ru:true,t:(_en,ru)=>ru})).toContain('Полученная вещь');
    expect(render({onReviewUpgrade:undefined})).toContain('View receipt');
    for(const change of [
      {state:{...state, matchSeq:8}},
      {state:{...state,archive:{...state.archive,owned:[]}}},
      {state:{...state,archive:{...state.archive,cases:[earned,earned]}}},
      {liveRecord:{...record,slot:'different:delta:7'}},
      {reward:{...reward,won:false}},
      {problemText:'Reopen'},
    ]) expect(render(change)).not.toContain('result-earned-spotlight');
    setLocation('?visualPilot1=1');
    expect(render()).not.toContain('result-earned-spotlight');
  }finally{vi.unstubAllGlobals();}
});

it('puts the review of a signed noir result directly inside Details, ahead of optional story and receipts', () => {
  const initial = createArchiveCareer(1000, 'sport-stable');
  const state = {...initial, matchSeq: 1};
  const setup = {...stageSetup('early').setup, seed:`${state.athlete.createdAtMs}:delta:1`, seq:1, champion:false};
  const liveRecord = playLiveSet(setup, CONVERGENCE_SCALE, 'idle');
  const score = liveRecord.outcome.finalScore;
  const reward = {...loss, won:liveRecord.outcome.winner === 'near', rival:setup.rivalName,
    scoreLabel:`${score.gamesPlayer}–${score.gamesOpponent}`};
  const careerInc = {...freshInc(state), world:freshWorldBlock(state)};
  const search = '?manualServiceCareer1=6&collectionMastery1=2&visualPilot1=1&unifiedPremiumTestV1=1&careerReputation1=1&authoredKitMotion1=1&racketRolesV1=1&rarityOverlapV1=1&regionalRotation1=1&worldDraw1=1&careerWorld1=1&unifiedCareerWorldV1=1&club4ChangeoverV1=1';
  try {
    vi.stubGlobal('window', {location:{pathname:'/playtest',hostname:'localhost',search},matchMedia:()=>({matches:false})});
    const html = (change:Partial<Parameters<typeof LivingResult>[0]>={}) => renderToStaticMarkup(
      <CollectionMasteryProvider value={{variant:2,record:earnedRecord('test',undefined)}}>
        <LivingResult {...actions} clubhouse courtNoir explainRewardSource state={state} reward={reward} liveRecord={liveRecord} careerInc={careerInc} {...change}/>
      </CollectionMasteryProvider>);
    const good = html();
    expect(good).toContain('data-court-noir-result="true"');
    const sheet = good.slice(good.indexOf('data-testid="cw-result-details"'));
    const lead = sheet.indexOf('data-testid="road12-result-review"');
    const point = sheet.indexOf('data-testid="result-review-final-point"');
    const story = sheet.indexOf('data-testid="road8-rally-report"');
    const receipts = sheet.indexOf('data-testid="road8-receipts"');
    expect(lead).toBeGreaterThan(0);
    expect(point).toBeGreaterThan(lead);
    expect(story).toBeGreaterThan(point);
    expect(receipts).toBeGreaterThan(story);
    expect(sheet.indexOf('data-testid="result-played-plan"')).toBeLessThan(story);
    expect(sheet.match(/data-testid="result-review-final-point"/g)).toHaveLength(1);
    expect(sheet.match(/data-testid="result-played-plan"/g)).toHaveLength(1);
    expect(sheet).not.toContain('data-testid="result-final-point-details"'); // expensive replay stays opt-in
    expect(good.match(/data-testid="wx-reward-(next|rematch)"/g)).toHaveLength(1);
    for (const invalid of [{busy:true},{problemText:'Retry'},{state:{...state,matchSeq:2}},{reward:{...reward,source:'canonical' as const}},{ru:true}]) {
      expect(html(invalid)).not.toContain('road12-result-review');
    }
  } finally { vi.unstubAllGlobals(); }
});

it('uses the existing first-title reaction once to identify optional doors, never a second Play or award',()=>{
  const initial=createArchiveCareer(1000,'sport-stable');
  const state={...initial, matchSeq:3,cleared:1,titles:1,wins:3,localWins:0,archive:{...initial.archive!,cases:[{kind:'earned' as const,milestone:'milestone:title:1' as const,seq:3,tier:1 as const,ppHalf:0,cashCents:0,draws:[]}]}};
  const rival='Inez & Dani',base=playLiveSet(stageSetup('advanced').setup,PHYSICAL_POWER_V1_SCALE,'idle');
  const record={...base,slot:`${state.athlete.createdAtMs}:delta:3`,setup:{...base.setup,seq:3,seed:`${state.athlete.createdAtMs}:delta:3`,frontierIndex:0,rivalName:rival,champion:true},outcome:{...base.outcome,winner:'near' as const,finalScore:{...base.outcome.finalScore,gamesPlayer:4,gamesOpponent:2,setsWonPlayer:1,setsWonOpponent:0}}};
  const reward={...loss,scoreLabel:'4–2',rival,champion:true,won:true};
  const careerInc={...freshInc(state),world:{...freshWorldBlock(state),titles:[['club-0',3,rival,4,2] as const]}};
  const search='?manualServiceCareer1=6&collectionMastery1=2&visualPilot1=1&unifiedPremiumTestV1=1&careerReputation1=1&authoredKitMotion1=1&racketRolesV1=1&rarityOverlapV1=1&regionalRotation1=1&worldDraw1=1&careerWorld1=1&unifiedCareerWorldV1=1&club4ChangeoverV1=1';
  try {
    vi.stubGlobal('window',{location:{pathname:'/playtest',hostname:'localhost',search},matchMedia:()=>({matches:false})});
    const render=(change:Partial<Parameters<typeof LivingResult>[0]>={})=>renderToStaticMarkup(<CollectionMasteryProvider value={{variant:2,record:earnedRecord('test',undefined)}}><LivingResult {...actions} clubhouse courtNoir explainRewardSource state={state} reward={reward} liveRecord={record} careerInc={careerInc} nextIntent={matchIntent(state)} {...change}/></CollectionMasteryProvider>);
    const html=render();
    expect(html).toContain('data-first-champion-doors="true"');
    expect(html).toContain('Sofia trial and sponsor offers available');
    expect(html.match(/data-testid="wx-reward-next"/g)).toHaveLength(1);
    expect(html.match(/data-testid="wx-result-career-reaction"/g)).toHaveLength(1);
    // The title opens the next club at a glance: its two pairs, how they play and what the sponsor pays now.
    const club=html.slice(html.indexOf('data-testid="cr-next-club"'));
    expect(html.match(/data-testid="cr-next-club"/g)).toHaveLength(1);
    for(const word of ['Regional Clay Circuit','Rafa &amp; Bea','Lina &amp; Hugo'])expect(club).toContain(word);
    expect(html.match(/data-testid="cr-pair-style"/g)).toHaveLength(2);
    expect(html).toContain('data-testid="cr-sponsor"');
    for(const change of [{ru:true},{problemText:'Retry'},{careerInc:undefined},{reward:{...reward,won:false},liveRecord:{...record,outcome:{...record.outcome,winner:'far' as const}}}])expect(render(change)).not.toContain('cr-next-club');
    for(const change of [{ru:true},{problemText:'Retry'},{state:{...state,cleared:2}},{reward:{...reward,won:false}},{careerInc:undefined}])expect(render(change)).not.toContain('data-first-champion-doors');
  }finally{vi.unstubAllGlobals();}
});

it('routes a completed contract from the existing Result reaction, never claiming it or duplicating Play',async()=>{
 const {signDeal,settleDeal,closeDeal}=await import('../careerWorld/life');
 const initial=createArchiveCareer(1000,'sport-stable');
 const started={...initial,cleared:1,matchSeq:4,wins:3};
 const state={...started,matchSeq:7,wins:6};
 const signed=signDeal(started,undefined,1200,'rayo')!;
 const done=[5,6,7].reduce((d,seq)=>settleDeal(d,seq,{seq,live:true,rival:'Lina & Hugo',won:true,gamesFor:3,gamesAgainst:0,champion:false,ranked:false,veteran:false,plan:'net_pressure',partner:'partner_mateo'})!,signed);
 const careerInc={...freshInc(state),world:{...freshWorldBlock(state),deals:done}};
 const reward={...loss,won:true,rival:'Lina & Hugo',scoreLabel:'3–0'};
 const search='?manualServiceCareer1=6&collectionMastery1=2&visualPilot1=1&unifiedPremiumTestV1=1&careerReputation1=1&authoredKitMotion1=1&racketRolesV1=1&rarityOverlapV1=1&regionalRotation1=1&worldDraw1=1&careerWorld1=1&unifiedCareerWorldV1=1&club4ChangeoverV1=1';
 try{
  vi.stubGlobal('window',{location:{pathname:'/playtest',hostname:'localhost',search},matchMedia:()=>({matches:false})});
  const render=(change:Partial<Parameters<typeof LivingResult>[0]>={})=>renderToStaticMarkup(<CollectionMasteryProvider value={{variant:2,record:earnedRecord('test',undefined)}}><LivingResult {...actions} clubhouse courtNoir explainRewardSource state={state} reward={reward} careerInc={careerInc} onReviewContract={noOp} nextIntent={matchIntent(state)} {...change}/></CollectionMasteryProvider>);
  const h=render();
  expect(h).toContain('data-testid="wx-result-contract-ready"');
  expect(h).toContain('Sponsor reward ready · $60');
  expect(h.match(/data-testid="wx-reward-next"/g)).toHaveLength(1);
  expect(render({careerInc:{...careerInc,world:{...careerInc.world,deals:closeDeal(done)}}})).not.toContain('wx-result-contract-ready');
  expect(render({ru:true})).not.toContain('wx-result-contract-ready');
  expect(render({problemText:'Retry'})).not.toContain('wx-result-contract-ready');
 }finally{vi.unstubAllGlobals();}
});
