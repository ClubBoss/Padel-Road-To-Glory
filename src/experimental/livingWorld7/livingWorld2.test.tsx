import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { createArchiveCareer } from '../v10g/sportFirst';
import { initializeFunctionalWorld, recordCareerWorld } from '../v10d/career';
import { lockDeltaTactic, prepareDeltaMatch, settleDeltaSportingScore, type DeltaState } from '../w19/deltaEngine';
import { CONVERGENCE_SCALE } from '../livePractice/sportingSetup';
import { preparedLiveSetup } from '../liveSettlement/deltaAdapter';
import type { LiveMatchRecord } from "../liveSettlement/record";

import { MeetingLine, ruCount, TitleMomentCard, WorldBook } from './LivingWorld';
import { nextMatch } from '../waveX2/waveX2Model';
import { clubPlace, honours, lastMeeting, titleMoment, worldBook } from './worldModel';

const tEn = (en: string) => en;
const tRu = (_en: string, ru: string) => ru;
const base = initializeFunctionalWorld({ ...createArchiveCareer(1000, 'sport-stable'), cleared: 0, localWins: 0 });
const play = (s: DeltaState, name: string, won: boolean): DeltaState =>
  ({ ...s, world: recordCareerWorld(s, name, false, won), matchSeq: s.matchSeq + 1 });
const receipt = (s: DeltaState, name: string, won: boolean, extra: Partial<NonNullable<DeltaState['last']>> = {}, seed?: string): DeltaState => ({
  ...s,
  last: {
    champion: true, advanced: false, ...extra,
    match: { opponentName: name, winner: won ? 'player_pair' : 'opponent_pair', finalScore: { gamesPlayer: won ? 6 : 3, gamesOpponent: won ? 3 : 6 },
      seed: seed ?? `${s.athlete.createdAtMs}:delta:${s.matchSeq}` },
  } as unknown as DeltaState['last'],
});

describe('places and last meetings', () => {
  it('gives each club its school place line and nothing past the circuit', () => {
    expect(clubPlace(0, false)).toBeTruthy();
    expect(clubPlace(3, true)).toBeTruthy();
    expect(clubPlace(0, false)).not.toBe(clubPlace(1, false));
    expect(clubPlace(4, false)).toBeUndefined();
  });

  it('reads the last set only for that pair and only with a whole score', () => {
    const s = receipt(base, 'Mia & Leo', true);
    expect(lastMeeting(s, 'Mia & Leo')).toEqual({ won: true, score: '6–3' });
    expect(lastMeeting(s, 'Nora & Sam')).toBeUndefined();
    const broken = { ...s, last: { ...s.last!, match: { ...s.last!.match, finalScore: { gamesPlayer: 1.5, gamesOpponent: 6 } } } } as DeltaState;
    expect(lastMeeting(broken, 'Mia & Leo')).toBeUndefined();
    expect(lastMeeting({ ...s, matchSeq: s.matchSeq + 1 }, 'Mia & Leo')).toBeUndefined();
    const negative = { ...s, last: { ...s.last!, match: { ...s.last!.match, finalScore: { gamesPlayer: 6, gamesOpponent: -1 } } } } as DeltaState;
    expect(lastMeeting(negative, 'Mia & Leo')).toBeUndefined();
    expect(lastMeeting(base, 'Mia & Leo')).toBeUndefined();
  });
});

describe('club history', () => {
  it('sums recorded sets per reached club and stays absent without records', () => {
    let s = play(play(base, 'Mia & Leo', true), 'Nora & Sam', false);
    s = play(s, 'Mia & Leo', true);
    const [club, next] = worldBook(s, false);
    expect(club!.record).toEqual({ played: 3, won: 2, lost: 1 });
    expect(next!.record).toBeUndefined();
    expect(worldBook(base, false)[0]!.record).toBeUndefined();
    const en = renderToStaticMarkup(<WorldBook state={s} ru={false} t={tEn} />);
    expect(en).toContain('Recorded sets here: 2 won, 1 lost');
    expect(en).toContain('<span>Sets</span> 2–1');
    expect(en).not.toContain('lw-club-record-1');
    const ru = renderToStaticMarkup(<WorldBook state={s} ru t={tRu} />);
    expect(ru).toContain('Учтённые сеты здесь: 2–1');
    expect(ru).toContain('<span>Сеты</span> 2–1');
  });
  it('does not count unknown pairs, future clubs, or malformed rows', () => {
    const s = play(play(base, 'Marcos & Elena', true), 'Mia & Leo', true);
    const corrupt = { ...s, world: { ...s.world!, rivals: {
      ...s.world!.rivals, 'Mia & Leo': { played: 1, won: 2 },
      'Untracked pair': { played: 4, won: 2 },
    } } } as DeltaState;
    expect(worldBook(corrupt, false).every(club => !club.record)).toBe(true);
  });

});

describe('honours', () => {
  it('lights only earned club titles and cups', () => {
    const h = honours({ ...base, cleared: 2, arenaMedals: ['glass'], arenaMastery: [] } as DeltaState);
    expect(h.clubs).toEqual([true, true, false, false]);
    expect(h.cups.map(c => [c.event, c.won, c.mastered])).toEqual([['glass', true, false], ['overhead', false, false], ['precision', false, false]]);
  });
});

describe('title moment', () => {
  it('shows a won title set and the next club, only from the current receipt', () => {
    const s = receipt({ ...base, cleared: 1 } as DeltaState, 'Inez & Dani', true, { advanced: true });
    const m = titleMoment(s, false)!;
    expect(m).toMatchObject({ kind: 'won', clubIndex: 0, opponent: 'Inez & Dani', score: '6–3' });
    expect(m.next?.index).toBe(1);
    const html = renderToStaticMarkup(<TitleMomentCard state={s} ru={false} t={tEn} />);
    expect(html).toContain('You beat Inez &amp; Dani');
    expect(html).toContain('data-testid="lw-moment-next"');
  });

  it('hands an exact earned club arrival to eligible ordinary preparation only', () => {
    const s = receipt({ ...base, cleared: 1 }, 'Inez & Dani', true, { advanced: true });
    const nextIntent = nextMatch(s);
    const onPrepare = () => undefined;
    const render = (state = s, intent: ReturnType<typeof nextMatch> | null = nextIntent, enabled = true) =>
      renderToStaticMarkup(<TitleMomentCard state={state} ru={false} t={tEn} nextIntent={intent} onPrepare={enabled ? onPrepare : undefined} />);
    expect(render()).toContain('lw-moment-prepare-arrival');
    expect(render()).toContain(`Prepare your club debut vs ${nextIntent.rivalName.replace('&', '&amp;')}`);
    // Advancing retires an explicit title choice; host projection can stay null
    // until focus returns to Matchday, but Career still knows the next legal set.
    expect(render(s, null)).toContain(`Prepare your club debut vs ${nextIntent.rivalName.replace('&', '&amp;')}`);
    expect(render(s, null, false)).not.toContain('lw-moment-prepare-arrival');
    expect(render({...s, tour:{active:{}} as NonNullable<DeltaState['tour']>}, null)).not.toContain('lw-moment-prepare-arrival');
    expect(render(s, {...nextIntent, arenaEvent:'glass'})).not.toContain('lw-moment-prepare-arrival');
    expect(render(s, { ...nextIntent, ordinaryName: 'Inez & Dani' })).not.toContain('lw-moment-prepare-arrival');
    expect(render(s, { ...nextIntent, live: false })).not.toContain('lw-moment-prepare-arrival');
    expect(render(receipt({ ...s, cleared: 0 }, 'Inez & Dani', false))).not.toContain('lw-moment-prepare-arrival');
  });

  it('frames a lost title set neutrally and never as a decided title', () => {
    let s = play({ ...base, cleared: 1 } as DeltaState, 'Camila & Diego', false);
    s = receipt(s, 'Camila & Diego', false);
    const m = titleMoment(s, true)!;
    expect(m).toMatchObject({ kind: 'lost', clubIndex: 1, record: { won: 0, lost: 1 } });
    const html = renderToStaticMarkup(<TitleMomentCard state={s} ru t={tRu} />);
    expect(html).toContain('взяли этот сет');
    expect(html).toContain('0–1');
    expect(html).not.toMatch(/проигран|lost the title/i);
    const eligible = { ...s, localWins: 2 };
    const en = (enabled: boolean, state = eligible) => renderToStaticMarkup(<TitleMomentCard state={state} ru={false} t={tEn} onPrepare={enabled ? () => undefined : undefined} />);
    expect(en(true)).toContain('lw-moment-prepare-title');
    expect(en(false)).not.toContain('lw-moment-prepare-title');
    expect(en(true, s)).not.toContain('lw-moment-prepare-title');
  });

  it('stays silent for stale, ordinary, Arena or mismatched receipts', () => {
    const cleared = { ...base, cleared: 1 } as DeltaState;
    expect(titleMoment(base, false)).toBeUndefined();
    expect(titleMoment(receipt(cleared, 'Inez & Dani', true, { advanced: true }, 'old:delta:0'), false)).toBeUndefined();
    expect(titleMoment(receipt(cleared, 'Inez & Dani', true, { advanced: true, champion: false }), false)).toBeUndefined();
    expect(titleMoment(receipt(cleared, 'Inez & Dani', true, { advanced: true, arenaEvent: 'glass' }), false)).toBeUndefined();
    expect(titleMoment(receipt(cleared, 'Mia & Leo', true, { advanced: true }), false)).toBeUndefined();
    expect(titleMoment({ ...receipt(cleared, 'Inez & Dani', true, { advanced: true }), draft: {} } as unknown as DeltaState, false)).toBeUndefined();
    expect(renderToStaticMarkup(<TitleMomentCard state={base} ru={false} t={tEn} />)).toBe('');
  });
});

describe('world book, wave 2', () => {
  it('shows the Arena as a locked road stop, the current club place and a blurred next-club teaser without its pairs', () => {
    const html = renderToStaticMarkup(<WorldBook state={base} ru={false} t={tEn} />);
    expect(html).not.toContain('data-testid="lw-honours"');
    expect(html).toMatch(/data-status="locked" data-arena="true"/);
    expect(html).toContain('aria-label="Arena cups: next after all four club titles"');
    expect(html).toContain('data-testid="lw-place-0"');
    expect(html).toContain(clubPlace(0, false)!.replace(/&/g, '&amp;').slice(0, 20));
    expect(html).not.toContain('Camila &amp; Diego');
  });

  it('opens on the current club and keeps won clubs one tap away', () => {
    const html = renderToStaticMarkup(<WorldBook state={{ ...base, cleared: 1 } as DeltaState} ru={false} t={tEn} />);
    expect(html).toContain('data-testid="lw-place-1"');
    expect(html).not.toContain('data-testid="lw-place-0"');
    expect(html).toContain('data-testid="lw-place-2"');
    expect(html).not.toContain('data-testid="lw-place-3"');
    expect(html).toContain('Three pairs wait here');
    expect(html).toContain('Three new pairs are waiting.');
    expect(html).toContain('Municipal Club · Tide: title won');
  });

  it('uses Russian plurals for recorded sets', () => {
    expect([1, 2, 5, 11, 12, 21, 22, 25].map(n => ruCount(n, 'победа', 'победы', 'побед')))
      .toEqual(['1 победа', '2 победы', '5 побед', '11 побед', '12 побед', '21 победа', '22 победы', '25 побед']);
  });

  it('makes the meeting line a shortcut to the pair profile', () => {
    const html = renderToStaticMarkup(<MeetingLine state={base} name="Mia & Leo" ru={false} />);
    expect(html).toMatch(/^<button type="button" class="lw-meeting"/);
    expect(html).toContain('Open pair profile');
  });
});

it('keeps the earned arrival chapter available in its current club after a newer ordinary result', () => {
  // Rendering fixture matching the shape of one durable Regional title and a later ordinary set.
  const award = { kind: 'earned', milestone: 'milestone:title:2', seq: 10, tier: 2, draws: [], ppHalf: 0, cashCents: 0 } as const;
  const archive = { ...base.archive!, cases: [{...award, draws: []}] };
  const state = { ...base, cleared: 2, titles: 2, wins: 7, matchSeq: 11, archive };
  const render = (s: DeltaState, ru = false, onOpenChapter: (() => void) | undefined = () => {}) =>
    renderToStaticMarkup(<WorldBook state={s} ru={ru} t={ru ? tRu : tEn} onOpenChapter={onOpenChapter} />);
  const en = render(state);
  expect(en).toContain('lw-earned-arrival');
  expect(en).toContain('Arrived here after your Regional Clay Circuit title');
  expect(en).toContain('Two sides of the glass');
  expect(render(state, true)).toContain('Две стороны стекла');
  const canonical = { ...state, matchSeq: 10, last: null };
  const upcoming = nextMatch(canonical);
  expect(render(canonical)).toContain('lw-earned-arrival');
  const renderAction = (s: DeltaState, disabled = false, intent: ReturnType<typeof nextMatch> | null = upcoming) =>
    renderToStaticMarkup(<WorldBook state={s} ru={false} t={tEn} nextIntent={intent}
      onPreparePair={() => undefined} disabled={disabled} />);
  expect(renderAction(canonical)).toContain('lw-arrival-prepare');
  expect(renderAction(canonical)).toContain(`Prepare club set vs ${upcoming.rivalName.replace('&', '&amp;')}`);
  expect(renderAction(canonical)).not.toContain('club debut');
  expect(renderAction(canonical, true)).not.toContain('lw-arrival-prepare');
  expect(renderAction(canonical, false, null)).toContain(`Prepare club set vs ${upcoming.rivalName.replace('&', '&amp;')}`);
  expect(renderAction({...canonical, localWins:2}, false, null)).not.toContain('lw-arrival-prepare');
  expect(renderAction(canonical, false, {...upcoming, live:false})).not.toContain('lw-arrival-prepare');
  expect(renderAction({ ...canonical, archive: { ...archive, cases: [] } })).not.toContain('lw-arrival-prepare');
  expect(render(receipt({ ...state, matchSeq: 10 }, 'Camila & Diego', true, { advanced: true }))).not.toContain('lw-earned-arrival');
  for (const other of [
    { ...state, matchSeq: 9 },
    { ...state, draft: {} as NonNullable<DeltaState['draft']> },
    { ...state, archive: {...archive,cases: []} },
    { ...state, archive: {...archive,cases: [...archive.cases,...archive.cases]} },
  ]) expect(render(other)).not.toContain('lw-earned-arrival');
});

it('offers the same title preparation for a matching authoritative Live loss without a canonical last result', () => {
  const state = {...base, localWins:2, matchSeq:3, last:null};
  const slot = `${state.athlete.createdAtMs}:delta:${state.matchSeq}`;
  // Structural display fixture, not a played match or a synthetic save.
  const live = {slot,scale:'physical-v1-convergence-v1',setup:{seq:3,frontierIndex:0,rivalName:'Inez & Dani',champion:true,seed:slot},
    outcome:{winner:'far',finalScore:{gamesPlayer:2,gamesOpponent:4,setsWonPlayer:0,setsWonOpponent:1}}} as unknown as LiveMatchRecord;
  const render = (liveRecord=live, s=state, onPrepare: (()=>void) | undefined = ()=>{}) => renderToStaticMarkup(
    <TitleMomentCard state={s} liveRecord={liveRecord} ru={false} t={tEn} onPrepare={onPrepare} />);
  expect(render()).toContain('Prepare title set vs Inez &amp; Dani');
  expect(render()).toContain('2–4');
  expect(render({...live, slot:'other-career:delta:3'})).not.toContain('lw-title-moment');
  expect(render(live,{...state,matchSeq:4})).not.toContain('lw-title-moment');
  expect(render({...live,setup:{...live.setup,champion:false}})).not.toContain('lw-title-moment');
  expect(render(live,{...state,localWins:0})).not.toContain('lw-moment-prepare-title');
});


describe('earned Live title handoff', () => {
  // A structural contract fixture around the existing settlement adapter, not a
  // human match, persisted player save, or new title-earning evidence.
  const prepared = lockDeltaTactic(prepareDeltaMatch({ ...base, localWins: 2, wins: 2, matchSeq: 2 }, true, 'balanced'), 'balanced');
  const finalScore = {
    gamesPlayer: 4, gamesOpponent: 2, setsWonPlayer: 1, setsWonOpponent: 0,
    pointDisplayPlayer: '0', pointDisplayOpponent: '0', isTieBreak: false, servingPair: 'player_pair',
  } as const;
  const earned = settleDeltaSportingScore(prepared, { winner: 'player_pair', finalScore });
  const setup = preparedLiveSetup(prepared)!;
  const record = { slot: setup.seed, scale: CONVERGENCE_SCALE, setup,
    outcome: { winner: 'near', finalScore } } as unknown as LiveMatchRecord;
  const render = (state = earned, live = record, ru = false, intent = nextMatch(earned)) =>
    renderToStaticMarkup(<TitleMomentCard state={state} liveRecord={live} ru={ru} t={ru ? tRu : tEn}
      nextIntent={intent} onPrepare={() => undefined} onOpenChapter={() => undefined} />);

  it('connects a newly settled Live title to the earned Journal and real next-club preparation', () => {
    expect(earned).toMatchObject({ cleared: 1, titles: 1, matchSeq: 3, draft: null, last: null });
    expect(earned.archive!.cases).toContainEqual(expect.objectContaining({ kind: 'earned', milestone: 'milestone:title:1', seq: 3, tier: 1 }));
    const en = render();
    expect(en).toContain('You beat Inez &amp; Dani');
    expect(en).toContain('4–2');
    expect(en).toContain('data-testid="lw-moment-story"');
    expect(en).toContain('data-testid="lw-moment-prepare-arrival"');
    expect(en).toContain('Prepare your club debut vs Rafa &amp; Bea');
    expect(render(earned, record, true)).toContain('Подготовка к первому матчу клуба: Rafa &amp; Bea');
    expect(render(earned, record, false, { ...nextMatch(earned), live: false })).not.toContain('lw-moment-prepare-arrival');
  });

  it('only attributes the authenticated current title score to the earned club', () => {
    const recordView = (live = record) => renderToStaticMarkup(<WorldBook state={earned}
      liveTitleRecord={live} initialProfile="Inez & Dani" ru={false} t={tEn} />);
    expect(recordView()).toContain('Title clincher: won 4–2 vs Inez &amp; Dani.');
    expect(recordView({...record, slot:'other-career:delta:3'})).toContain('Clinching score not recorded here.');
    expect(recordView({...record, setup:{...record.setup,bo3Leg:{version:'bo3-short-v1',ordinal:0,first:'near'}}})).not.toContain('Title clincher:');
  });

  it('does not duplicate the immediate title handoff in the World Book, but keeps the later return path', () => {
    const renderBook = (state: DeltaState) => renderToStaticMarkup(
      <WorldBook state={state} ru={false} t={tEn} liveTitleRecord={record} nextIntent={nextMatch(state)}
        onPreparePair={() => undefined} onOpenChapter={() => undefined} />);
    expect(renderBook(earned)).not.toContain('lw-earned-arrival');
    expect(renderBook({ ...earned, matchSeq: 4 })).toContain('lw-earned-arrival');
  });

  it('does not treat another career, event, partial series, stale state or mismatched award as a title win', () => {
    const renderTitle = (state: DeltaState, live = record) => expect(render(state, live)).not.toContain('data-kind="won"');
    renderTitle(earned, { ...record, slot: 'other:delta:3' });
    renderTitle(earned, { ...record, setup: { ...setup, frontierIndex: 1 } });
    renderTitle(earned, { ...record, setup: { ...setup, champion: false } });
    renderTitle(earned, { ...record, setup: { ...setup, bo3Leg: { version: 'bo3-rpg-v2', ordinal: 1, first: 'near' } } });
    renderTitle(earned, { ...record, outcome: { ...record.outcome, finalScore: { ...finalScore, setsWonPlayer: 0 } } });
    renderTitle({ ...earned, matchSeq: 4 });
    renderTitle({ ...earned, draft: prepared.draft });
    renderTitle({ ...earned, cleared: 0 });
    renderTitle({ ...earned, archive: { ...earned.archive!, cases: [] } });
    renderTitle({ ...earned, archive: { ...earned.archive!, cases: [...earned.archive!.cases, ...earned.archive!.cases] } });
    renderTitle({ ...earned, archive: { ...earned.archive!, cases: earned.archive!.cases.map(x => ({ ...x, seq: 2 })) } });
  });
});
