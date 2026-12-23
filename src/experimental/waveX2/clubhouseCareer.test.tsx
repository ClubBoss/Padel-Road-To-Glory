import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import { createArchiveCareer } from '../v10g/sportFirst';
import { DELTA_ARENA_EVENTS, lockDeltaTactic, prepareDeltaMatch, settleDeltaMatch } from '../w19/deltaEngine';
import { initializeFunctionalWorld } from '../v10d/career';
import { freshRpg, learnAngle } from '../../lib/legacies/progression';
import { WaveX2Career } from './WaveX2Career';

const visualPilot = vi.hoisted(() => ({ active: false }));
vi.mock('../premiumVisualPilot/flag', () => ({ usePremiumVisualPilot: () => visualPilot.active }));

const noop = () => {};
const fresh = () => createArchiveCareer(1797000000000, 'sport-stable');
function render(clubhouse: boolean, ru: boolean, state = fresh(), canOpenCup = false, onOpenChapter?: (chapter: number, opener: HTMLButtonElement) => void, learnedTechnique = false, canReview = false, disabled = false, onResumeOrdinaryLive?: () => void) {
  const rpg = freshRpg();
  const eligible = { ...rpg, sets: 1, ranks: {...rpg.ranks, control: 1} };
  return renderToStaticMarkup(<WaveX2Career {...{clubhouse,ru,state}} t={(en,localized)=>ru?localized:en}
    living livingV05 legacies playtest disabled={disabled} muted={false} techniqueProgress={learnedTechnique ? learnAngle(eligible) : eligible}
    onReviewTechnique={canReview ? noop : undefined}
    universe={<aside data-testid="existing-universe">Universe</aside>}
    story={<aside data-testid="existing-journal">Journal</aside>}
    onToggleMute={noop} onCollectBank={noop} onStartStudy={noop} onPauseStudy={noop} onCancelStudy={noop}
    onDismissChapter={noop} onGoPlay={noop} onResumeOrdinaryLive={onResumeOrdinaryLive} onOpenArenaCup={canOpenCup ? noop : undefined} onOpenChapter={onOpenChapter}/>);
}

it('keeps the existing sporting CTA first, then one optional World group with both existing entries and a working native disclosure', () => {
  for (const ru of [false,true]) {
    const html = render(true,ru);
    const play = html.indexOf('data-testid="wx-career-play"');
    const world = html.indexOf('data-testid="wx-career-world"');
    const journal = html.indexOf('data-testid="existing-journal"');
    expect(play).toBeGreaterThan(0);
    expect(world).toBeGreaterThan(play);
    expect(journal).toBeGreaterThan(world);
    expect(html.match(/data-testid="existing-journal"/g)).toHaveLength(1);
    expect(html).toContain('<details class="clubhouse-career-practice" data-testid="wx-career-school-practice"><summary>');
    expect(html).toContain(ru ? 'Школьные тренировки и заметки' : 'School practice and local notes');
    expect(html).toContain('class="pier-route"');
    expect(html).not.toContain('data-testid="wx-career-story-echo"');
    const off = render(false,ru);
    expect(off).not.toContain('data-testid="wx-career-world"');
    expect(off).toContain('data-testid="existing-universe"');
    expect(off.indexOf('data-testid="existing-journal"')).toBeGreaterThan(off.indexOf('data-testid="wx-study-panel"'));
  }
});

it('puts one optional story clue after direct Career Play and changes the speaker only after the first win', () => {
  const noWin = fresh();
  const won = {...noWin, wins: 1, matchSeq: 1};
  vi.stubGlobal('window', { location: { search: '?world7=1&experience=1&complete=1&grand=1&floors=1' } });
  try {
    for (const ru of [false, true]) {
      const enOrRu = render(true, ru, noWin, false, noop);
      expect(enOrRu.match(/data-testid="lw-board"/g)).toHaveLength(1);
      expect(enOrRu.indexOf('data-testid="wx-career-play"')).toBeLessThan(enOrRu.indexOf('data-testid="lw-board-entry"'));
      expect(enOrRu.indexOf('data-testid="lw-board-entry"')).toBeLessThan(enOrRu.indexOf('data-testid="wx-career-club-goals"'));
      expect(enOrRu).toContain(ru ? 'Клетка финального счёта пустует.' : 'The final score box is blank.');
      expect(enOrRu).not.toContain('data-testid="lw-pin-nora"');
      expect(enOrRu).not.toContain(ru ? 'Почему подпись только одна?' : 'Why is there only one signature?');
      const earned = render(true, ru, won, false, noop);
      expect(earned).toContain(ru ? 'Почему подпись только одна?' : 'Why is there only one signature?');
      const entry = earned.slice(earned.indexOf('data-testid="lw-board-entry"'), earned.indexOf('data-testid="wx-career-club-goals"'));
      expect(entry).toContain('nora.webp');
      expect(entry).toContain('data-testid="lw-board-entry-journal"');
      expect(entry).not.toContain('data-testid="lw-board-detail"');
      expect(render(true, ru, won, false, noop, false, false, true)).not.toContain('data-testid="lw-board-entry"');
    }
    expect(render(true, false, prepareDeltaMatch(won, false, 'balanced'), false, noop)).not.toContain('data-testid="lw-board-entry"');
    expect(render(true, false, {...won, cleared: 1}, false, noop)).not.toContain('data-testid="lw-board-entry"');
    expect(render(false, false, won, false, noop)).not.toContain('data-testid="lw-board-entry"');
  } finally { vi.unstubAllGlobals(); }
});

it('does not offer a Closed Alpha journey button when the real preparation handler is unavailable', () => {
  const freshState = initializeFunctionalWorld(fresh());
  const state = {...freshState, localWins:2, wins:2, matchSeq:3,
    world:{...freshState.world!, rivals:{'Inez & Dani':{played:1,won:0}}}};
  try {
    vi.stubGlobal('window', {location:{pathname:'/playtest', hostname:'127.0.0.1', search:'?closedAlpha1=1&career8=1&world7=1'}});
    for (const ru of [false,true]) {
      const view = renderToStaticMarkup(<WaveX2Career clubhouse living livingV05 legacies playtest state={state}
        t={(en,loc)=>ru?loc:en} ru={ru} disabled={false} muted={false}
        onToggleMute={noop} onCollectBank={noop} onStartStudy={noop} onPauseStudy={noop} onCancelStudy={noop}
        onDismissChapter={noop} onGoPlay={noop} />);
      expect(view).toContain('lc-goal-title');
      expect(view).not.toContain('lc-goal-prepare');
      expect(view.match(/data-testid="wx-career-play"/g)).toHaveLength(1);
      const withHandler = renderToStaticMarkup(<WaveX2Career clubhouse living livingV05 legacies playtest state={state}
        t={(en,loc)=>ru?loc:en} ru={ru} disabled={false} muted={false}
        onToggleMute={noop} onCollectBank={noop} onStartStudy={noop} onPauseStudy={noop} onCancelStudy={noop}
        onDismissChapter={noop} onGoPlay={noop} onPrepareWorldPair={noop} />);
      expect(withHandler).toContain('lc-goal-prepare-title');
    }
  } finally { vi.unstubAllGlobals(); }
});

it('does not infer a read narrative or reveal it from a migrated legacy count', () => {
  const state = {...fresh(),cleared:3,seenChapters:7};
  const html = render(true,false,state);
  expect(html).not.toContain('Your road through the Arena is still open');
  expect(html).toContain('data-testid="existing-journal"');
});

it('illustrates the actual next rival only in the Clubhouse with no new action', () => {
  const state = fresh();
  const markup = (clubhouse: boolean, ru: boolean, named: boolean) =>
    renderToStaticMarkup(<WaveX2Career {...{clubhouse,ru,state}} t={(en,localized)=>ru?localized:en}
      living livingV05 legacies playtest disabled={false} muted={false}
      intent={named ? {champion:false,live:true,rivalName:'Nora & Sam',ordinaryName:'Nora & Sam'} : null}
      onToggleMute={noop} onCollectBank={noop} onStartStudy={noop} onPauseStudy={noop} onCancelStudy={noop}
      onDismissChapter={noop} onGoPlay={noop}/>);
  for (const ru of [false,true]) {
    const selected = markup(true,ru,true);
    expect(selected).toContain('data-testid="wx-career-next-art"');
    expect(selected).toContain('data-pair="Nora &amp; Sam"');
    expect(selected.match(/data-testid="wx-career-play"/g)).toHaveLength(1);
    expect(markup(true,ru,false)).not.toContain('data-testid="wx-career-next-art"');
    expect(markup(false,ru,true)).not.toContain('data-testid="wx-career-next-art"');
  }
});

it('distinguishes earned Cup mastery, an optional Cup objective, and separate Elite records', () => {
  // Component fixtures, not earned career evidence.
  const late = { ...fresh(), cleared:4, localWins:2, arenaMedals:[...DELTA_ARENA_EVENTS],
    arenaMastery:['glass' as const], tour:{ completed:{styles:1, mastery:0}, eliteCompleted:{styles:0, mastery:2} } };
  const en = render(true,false,late,true);
  expect(en).toContain('data-testid="wx-cup-mastery-glass"');
  expect(en).toContain('data-testid="wx-cup-optional-overhead"');
  expect(en).not.toContain('wx-cup-optional-glass');
  expect(en).toContain('It’s optional; your medal stays yours.');
  expect(en).toContain('Regular tours completed: styles 1 · mastery 0');
  expect(en).toContain('Elite tours completed: styles 0 · mastery 2');
  const readOnly = render(true,true,late,false);
  expect(readOnly).toContain('Цель выполнена');
  expect(readOnly).not.toMatch(/wx-career-cup-|wx-optional-cup-objective|wx-cup-optional-/);
  const arena = {...fresh(),cleared:4,localWins:0};
  expect(render(true,true,arena)).not.toMatch(/wx-cup-mastery-|wx-optional-cup-objective|wx-career-elite-tour-record/);
  expect(render(false,false,late,true)).not.toMatch(/wx-cup-mastery-|wx-career-elite-tour-record/);
});


it('pairs each earned season with its existing optional chapter, with no duplicate shelf or early Arena claim', () => {
  const regional = { ...fresh(), cleared: 1, wins: 2, matchSeq: 3 };
  const en = render(true,false,regional,false,noop);
  expect(en).toContain('Career seasons');
  expect(en).not.toContain('data-testid="living5-honors"');
  expect(en.match(/data-testid="living5-story-title-0"/g)).toHaveLength(1);
  expect(en).not.toContain('living5-story-title-1');
  expect(en).not.toContain('career-season-arena');
  expect(render(false,false,regional,false,noop)).toContain('data-testid="living5-honors"');
  const crown = {...regional,cleared:4,wins:13,matchSeq:26};
  const ru = render(true,true,crown,false,noop);
  for(let i=0;i<4;i++)expect(ru.match(new RegExp(`data-testid="living5-story-title-${i}"`, 'g'))).toHaveLength(1);
  expect(ru).toContain('data-testid="career-season-arena" aria-current="step"');
  expect(ru).not.toContain('living5-story-arena-epilogue');
  expect(ru).not.toContain('career-season-clincher');
  const withCups = {...crown, arenaMedals:[...DELTA_ARENA_EVENTS]};
  expect(render(true,true,withCups,false,noop).match(/data-testid="living5-story-arena-epilogue"/g)).toHaveLength(1);
});

it('names the title opponent only from the exact latest winning advancement receipt', () => {
  const base = fresh();
  const sample = settleDeltaMatch(lockDeltaTactic(prepareDeltaMatch(base,false,'balanced'),'balanced'),'balanced');
  const state = {...base,cleared:1,wins:2,matchSeq:3,last:{...sample.last!,champion:true,advanced:true,
    match:{...sample.last!.match,seed:base.athlete.createdAtMs+':delta:3',winner:'player_pair' as const,
      opponentName:'Inez & Dani',finalScore:{...sample.last!.match.finalScore,gamesPlayer:4,gamesOpponent:2}}}};
  expect(render(true,false,state)).toContain('Title clinched against Inez &amp; Dani · 4–2');
  expect(render(true,false,{...state,matchSeq:4})).not.toContain('career-season-clincher');
  expect(render(true,false,{...state,last:{...state.last,match:{...state.last.match,opponentName:'Lina & Hugo'}}})).not.toContain('career-season-clincher');
});

it('recognizes the already learned Tide technique separately from club titles, with one optional review', () => {
  const state = {...fresh(), cleared: 2, matchSeq: 10};
  const html = render(true, false, state, false, undefined, true, true);
  expect(html.match(/data-testid="wx-season-technique"/g)).toHaveLength(1);
  expect(html).toContain('Learned technique · Tide');
  expect(html).toContain('Soft Angle');
  expect(html.match(/data-testid="wx-season-technique-review"/g)).toHaveLength(1);
  expect(html.match(/data-testid="wx-career-play"/g)).toHaveLength(1);
  expect(render(true, true, state, false, undefined, true, true)).toContain('Изученный приём · Прилив');
  expect(render(true, false, state, false, undefined, false, true)).not.toContain('wx-season-technique');
  expect(render(true, false, {...fresh(), matchSeq: 4}, false, undefined, true, true)).toContain('wx-season-technique');
  expect(render(false, false, state, false, undefined, true, true)).not.toContain('wx-season-technique');
  const readOnly = render(true, false, state, false, undefined, true, true, true);
  expect(readOnly).toContain('data-testid="wx-season-technique"');
  expect(readOnly).not.toContain('wx-season-technique-review');
});

it('carries keyboard activation to a guarded Cup preparation focus destination', () => {
  const world = readFileSync(new URL('../livingWorld7/LivingWorld.tsx', import.meta.url), 'utf8');
  const career = readFileSync(new URL('./WaveX2Career.tsx', import.meta.url), 'utf8');
  const view = readFileSync(new URL('./WaveX2CareerView.tsx', import.meta.url), 'utf8');
  expect(world).toContain("onOpenArenaCup(item.id.slice('cup:'.length) as DeltaArenaEvent, click.detail === 0)");
  expect(career).toContain('onOpenArenaCup(ev, click.detail === 0)');
  const route = view.slice(view.indexOf('onOpenArenaCup={continuousCareerRoutes'), view.indexOf('onGoPlay={keyboard =>'));
  expect(route).toMatch(/livingArenaAvailable\(state\)[\s\S]*if \(!matchIntent\(state, pick\)\) return;[\s\S]*chooseMatchday\(pick\);[\s\S]*goFromControl\('matchday', keyboard\);/);
});

it('exposes one collapsed world7 club-goals route directly after the existing Career action', () => {
  vi.stubGlobal('window', { location: { search: '?world7=1' } });
  try {
    const html = render(true, false);
    expect(html.match(/data-testid="lw-season"/g)).toHaveLength(1);
    expect(html).toMatch(/<details[^>]*data-testid="wx-career-club-goals"><summary>/);
    expect(html.indexOf('data-testid="wx-career-play"')).toBeLessThan(html.indexOf('data-testid="wx-career-club-goals"'));
    expect(html.indexOf('data-testid="wx-career-club-goals"')).toBeLessThan(html.indexOf('data-testid="wx-career-world"'));
    expect(render(true, true)).toContain('Необязательные цели клуба');
    const crown = render(true, false, { ...fresh(), cleared: 4 });
    expect(crown).not.toContain('wx-career-club-goals');
    expect(crown.match(/data-testid="lw-after-crown"/g)).toHaveLength(1);
    expect(crown.indexOf('data-testid="wx-career-play"')).toBeLessThan(crown.indexOf('data-testid="lw-after-crown"'));
    expect(crown.indexOf('data-testid="lw-after-crown"')).toBeLessThan(crown.indexOf('data-testid="wx-career-world"'));
    expect(render(false, false)).not.toContain('wx-career-club-goals');
    vi.stubGlobal('window', { location: { search: '?world7=0' } });
    expect(render(true, false)).not.toContain('wx-career-club-goals');
  } finally {
    vi.unstubAllGlobals();
  }
});

it('offers one direct Career resume action only with a saved draft and the authorised callback', () => {
  const started = prepareDeltaMatch(fresh(), false, 'balanced');
  expect(started.draft).toBeDefined();
  const resume = vi.fn();
  const markup = (state: ReturnType<typeof fresh>, resumeEnabled: boolean, ru = false) =>
    render(true, ru, state, false, undefined, false, false, false, resumeEnabled ? resume : undefined);
  expect(markup(started, true)).toContain('Resume live set');
  expect(markup(started, true, true)).toContain('Продолжить сет');
  expect(markup(started, true).match(/data-testid="wx-career-play"/g)).toHaveLength(1);
  expect(markup(started, false)).toContain('Open match');
  expect(markup(fresh(), true)).not.toContain('Resume live set');
  expect(resume).not.toHaveBeenCalled();
});

it('promotes one illustrated four-club road without displacing Play or optional World on the local visual pilot', () => {
  visualPilot.active = true;
  try {
    for (const ru of [false, true]) {
      const html = render(true, ru, {...fresh(), cleared: 2});
      expect(html).toContain('data-premium-career="true"');
      expect(html.match(/data-testid="wx-stage-[0-3]"/g)).toHaveLength(4);
      expect(html.match(/mw2-club-map-backdrop/g)).toHaveLength(4);
      expect(html).toMatch(/data-testid="wx-stage-2"[^>]*aria-current="step"/);
      expect(html.indexOf('data-testid="wx-stage-0"')).toBeLessThan(html.indexOf('data-testid="wx-career-play"'));
      expect(html.match(/data-testid="wx-career-play"/g)).toHaveLength(1);
      expect(html).toContain('data-testid="existing-journal"');
      expect(html).toContain(ru ? 'Трофеи и рекорды' : 'Trophies &amp; records');
      expect(render(false, ru)).not.toContain('data-premium-career');
    }
  } finally { visualPilot.active = false; }
});

it('makes only reached clubs actionable on the premium road when the world book is available', () => {
  visualPilot.active = true;
  vi.stubGlobal('window', { location: { search: '?world7=1&experience=1&complete=1&grand=1&floors=1' } });
  try {
    for (const ru of [false, true]) {
      const html = render(true, ru, {...fresh(), cleared: 1});
      expect(html.match(/data-testid="pv-career-club-[01]"/g)).toHaveLength(2);
      expect(html).not.toMatch(/data-testid="pv-career-club-[23]"/);
      expect(html).toContain(ru ? 'Нужен предыдущий титул' : 'Previous title needed');
      expect(html).toContain('data-testid="lw-book"');
      const crown = render(true, ru, {...fresh(), cleared: 4});
      expect(crown.match(/data-testid="pv-career-club-[0-3]"/g)).toHaveLength(4);
    }
    vi.stubGlobal('window', { location: { search: '?world7=0' } });
    expect(render(true, false)).not.toContain('data-testid="pv-career-club-');
  } finally { visualPilot.active = false; vi.unstubAllGlobals(); }
});
