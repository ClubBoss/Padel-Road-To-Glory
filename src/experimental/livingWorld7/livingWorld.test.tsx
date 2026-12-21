import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { incExtension } from '../incrementalV02/extension';
import { wrapCandidate } from '../liveSettlement/candidateSave';
import { createArchiveCareer } from '../v10g/sportFirst';
import { initializeFunctionalWorld, recordCareerWorld } from '../v10d/career';
import type { DeltaState } from '../w19/deltaEngine';
import { developmentPreparationTarget, preparationChoice } from '../waveX2/rematchPreparation';
import { crownRivalPreparation } from './crownRivalPreparation';
import { AfterCrown, MeetingLine, WorldBook } from './LivingWorld';
import { afterCrown, livingWorldEnabled, meeting, recordedSets, worldBook } from './worldModel';

const tRu = (_en: string, ru: string) => ru;
const tEn = (en: string) => en;
const base = initializeFunctionalWorld({ ...createArchiveCareer(1000, 'sport-stable'), cleared: 0, localWins: 0 });
const play = (s: DeltaState, name: string, won: boolean): DeltaState =>
  ({ ...s, world: recordCareerWorld(s, name, false, won), matchSeq: s.matchSeq + 1 });
const lastSet = (s: DeltaState, name: string, won: boolean): DeltaState =>
  ({ ...s, last: { match: { opponentName: name, winner: won ? 'player_pair' : 'opponent_pair',
    seed: `${s.athlete.createdAtMs}:delta:${s.matchSeq}`, finalScore: { gamesPlayer: won ? 4 : 2, gamesOpponent: won ? 2 : 4 } } } as unknown as DeltaState['last'] });

describe('Living World flag', () => {
  it('is default-off and opens only on world7=1', () => {
    expect(livingWorldEnabled('')).toBe(false);
    expect(livingWorldEnabled('?world7=0&universe4=1')).toBe(false);
    expect(livingWorldEnabled('?living5=1&world7=1')).toBe(true);
  });
});

describe('head-to-head', () => {
  it('reads only saved sets and never invents a first meeting', () => {
    expect(recordedSets(base, 'Mia & Leo')).toBeUndefined();
    expect(meeting(base, 'Mia & Leo', false)).toMatchObject({ tone: 'none', text: 'No recorded sets yet' });
    expect(meeting(base, undefined, false)).toBeUndefined();
    expect(meeting({ ...base, world: undefined }, 'Mia & Leo', false)?.tone).toBe('none');
  });

  it('frames lead, trail and level from the real record', () => {
    const one = play(base, 'Mia & Leo', true);
    expect(meeting(one, 'Mia & Leo', false)).toMatchObject({ tone: 'lead', label: 'Head-to-head', text: 'You lead 1–0 in recorded sets' });
    const two = play(one, 'Mia & Leo', false);
    expect(meeting(two, 'Mia & Leo', true)?.text).toBe('Счёт равный: 1–1 по учтённым сетам');
    const three = play(two, 'Mia & Leo', false);
    expect(meeting(three, 'Mia & Leo', false)).toMatchObject({ tone: 'trail', text: 'They lead 2–1 in recorded sets' });
  });

  it('connects the rivalry to the exact same pair’s current receipt without offering a fictional rematch', () => {
    const s = play(base, 'Nora & Sam', false);
    const defeat = lastSet(s, 'Nora & Sam', false);
    expect(meeting(defeat, 'Nora & Sam', false)?.answer).toBe('Last set together · Lost 2–4');
    const won = lastSet(play(s, 'Nora & Sam', true), 'Nora & Sam', true);
    expect(meeting(won, 'Nora & Sam', true)?.answer).toBe('Последний сет с ними · Победа 4–2');
    expect(meeting({ ...defeat, matchSeq: defeat.matchSeq + 1 }, 'Nora & Sam', false)?.answer).toBeUndefined();
    expect(meeting(lastSet(s, 'Mia & Leo', false), 'Nora & Sam', false)?.answer).toBeUndefined();
    expect(meeting(lastSet(base, 'Nora & Sam', false), 'Nora & Sam', false)?.answer).toBeUndefined();
    const html = renderToStaticMarkup(<MeetingLine state={defeat} name="Nora & Sam" ru={false} />);
    expect(html).toContain('Last set together · Lost 2–4');
    expect(html).toContain('Open pair profile');
    expect(html).not.toMatch(/Rematch/);
  });

  it('rejects malformed rows instead of showing them', () => {
    const bad = { ...base, world: { ...base.world!, rivals: { 'Mia & Leo': { played: 1, won: 2 } } } };
    expect(recordedSets(bad, 'Mia & Leo')).toBeUndefined();
  });

  it('renders the meeting line', () => {
    const html = renderToStaticMarkup(<MeetingLine state={play(base, 'Mia & Leo', true)} name="Mia & Leo" ru={false} />);
    expect(html).toContain('data-testid="lw-meeting"');
    expect(html).toContain('You lead 1–0');
  });
});

describe('world book', () => {
  it('keeps clubs ahead unseen and shows the current club pairs with schools', () => {
    const clubs = worldBook(base, false);
    expect(clubs.map(c => c.status)).toEqual(['current', 'locked', 'locked', 'locked']);
    expect(clubs.map(c => c.school.id)).toEqual(['tide', 'slipstream', 'kiln', 'bedrock']);
    expect(clubs[0]!.pairs.map(p => p.name)).toEqual(['Mia & Leo', 'Nora & Sam', 'Inez & Dani']);
    expect(clubs[0]!.pairs.at(-1)!.champion).toBe(true);
    expect(clubs[1]!.pairs).toEqual([]);
    const html = renderToStaticMarkup(<WorldBook state={play(base, 'Mia & Leo', true)} ru={false} t={tEn} />);
    expect(html).toContain('Pairs with recorded sets: 1 of 3 you have reached');
    expect(html).toContain('Three pairs wait here');
    expect(html).not.toContain('Camila &amp; Diego');
  });

  it('opens a won club with its champions after the title', () => {
    const s = { ...base, cleared: 1 } as DeltaState;
    const clubs = worldBook(s, true);
    expect(clubs[0]!.status).toBe('won');
    expect(clubs[1]!.status).toBe('current');
    const html = renderToStaticMarkup(<WorldBook state={s} ru t={tRu} />);
    expect(html).toContain('Титул взят');
    expect(html).toContain('Прилив');
  });

  it('closes WorldBook career dead ends for playable current-club pairs while keeping blocked titles and drafts honest', () => {
    const noop = () => undefined;
    const ordinaryHtml = renderToStaticMarkup(<WorldBook state={base} ru={false} t={tEn} onPreparePair={noop} initialProfile="Nora & Sam" />);
    expect(ordinaryHtml).toContain('data-testid="lw-prepare-pair"');
    expect(ordinaryHtml).toContain('Prepare match vs Nora &amp; Sam');

    // Title pair before 2 qualifying wins stays honestly blocked
    const lockedChamp = renderToStaticMarkup(<WorldBook state={base} ru={false} t={tEn} onPreparePair={noop} initialProfile="Inez & Dani" />);
    expect(lockedChamp).not.toContain('lw-prepare-title');
    expect(lockedChamp).toContain('data-testid="lw-title-locked-note"');
    expect(lockedChamp).toContain('0/2');

    // Title pair once qualified (localWins: 2) offers direct title preparation
    const readyChamp = renderToStaticMarkup(<WorldBook state={{ ...base, localWins: 2 }} ru={false} t={tEn} onPreparePair={noop} initialProfile="Inez & Dani" />);
    expect(readyChamp).toContain('data-testid="lw-prepare-title"');
    expect(readyChamp).not.toContain('lw-title-locked-note');

    // Disabled, active draft, or without callback suppresses action buttons
    expect(renderToStaticMarkup(<WorldBook state={base} ru={false} t={tEn} onPreparePair={noop} disabled initialProfile="Nora & Sam" />)).not.toContain('lw-prepare-pair');
    expect(renderToStaticMarkup(<WorldBook state={{ ...base, draft: { rivalName: 'Mia & Leo' } as NonNullable<DeltaState['draft']> }} ru={false} t={tEn} onPreparePair={noop} initialProfile="Nora & Sam" />)).not.toContain('lw-prepare-pair');
    expect(renderToStaticMarkup(<WorldBook state={base} ru={false} t={tEn} initialProfile="Nora & Sam" />)).not.toContain('lw-prepare-pair');
  });
});

describe('after the Crown (P06)', () => {
  it('stays absent before four club titles', () => {
    expect(afterCrown(base, false)).toBeUndefined();
    expect(renderToStaticMarkup(<AfterCrown state={base} ru={false} t={tEn} />)).toBe('');
  });

  it('lists only real unfinished history and adds no rewards', () => {
    let s = { ...base, cleared: 4, arenaMedals: ['glass'], arenaMastery: ['glass'] } as DeltaState;
    s = play(play(s, 'Bruno & Alba', false), 'Bruno & Alba', false);
    s = play(s, 'Mia & Leo', false);
    const items = afterCrown(s, false)!;
    expect(items.find(i => i.kind === 'rival')).toMatchObject({ title: 'Even the score with Bruno & Alba', done: false });
    expect(items.some(i => i.title.includes('Mia & Leo'))).toBe(false);
    expect(worldBook(s, false)[0]!.pairs.find(p => p.name === 'Mia & Leo')?.record?.lost).toBe(1);
    expect(items.find(i => i.id === 'cup:overhead')?.detail).toBe('Locked · Arena entry unavailable');
    expect(items.filter(i => i.kind === 'cup').map(i => [i.id, i.done])).toEqual([['cup:glass', true], ['cup:overhead', false], ['cup:precision', false]]);
    expect(items.some(i => i.kind === 'tour')).toBe(false);
    const html = renderToStaticMarkup(<AfterCrown state={s} ru={false} t={tEn} />);
    expect(html).toContain('They add no new rewards.');
    expect(html).not.toMatch(/<button/);
  });

  it('opens the exact guarded Live rivalry from the trailing goal, distinct from Quick', () => {
    const noop = () => undefined;
    let late = { ...base, cleared: 4, titles: 4, localWins: 0 } as DeltaState;
    late = play(play(late, 'Bruno & Alba', false), 'Santi & Clara', true);
    const eligible = (rival: string): boolean => rival === 'Bruno & Alba';
    const render = (canPrepare = eligible, disabled = false, ru = false, state = late) =>
      renderToStaticMarkup(<AfterCrown state={state} ru={ru} t={ru ? tRu : tEn} disabled={disabled}
        onPrepareRematch={noop} onOpenArenaCup={noop} postCrownRivalPreparation={{canPrepare, open:noop}} />);
    const html = render();
    expect(html).toContain('Even the score with Bruno &amp; Alba');
    expect(html).toContain('Prepare Live rematch vs Bruno &amp; Alba');
    expect(html).not.toContain('Prepare Live rematch vs Santi');
    expect(html.indexOf('lw-after-rival-live')).toBeLessThan(html.indexOf('lw-after-rival-action'));
    expect(html).not.toContain('lw-after-cup-action');
    expect(render(() => false)).not.toContain('lw-after-rival-live');
    expect(render(() => false)).toContain('lw-after-rival-action');
    expect(render(eligible, true)).not.toContain('lw-after-rival-live');
    expect(render(eligible, false, true)).toContain('Подготовка к Live-реваншу против Bruno &amp; Alba');
    expect(render(eligible, false, false, {...late, draft:{rivalName:'Bruno & Alba'} as NonNullable<DeltaState['draft']>})).not.toContain('lw-after-rival-live');
  });

  it('suggests one next objective from existing goals, folds the rest, and keeps ordinary Live separate', () => {
    const noop = () => undefined;
    let late = { ...base, cleared: 4, titles: 4, localWins: 0 } as DeltaState;
    late = play(play(late, 'Bruno & Alba', false), 'Bruno & Alba', false);
    const prep = { canPrepare: (r: string) => r === 'Bruno & Alba', open: noop } as never;
    const mastery = { id: 'mastery:Santi & Clara', kind: 'mastery' as const, title: 'Crown Mastery · 1/2', detail: 'Next: Santi & Clara on court',
      label: 'Prepare · Balanced', act: noop };
    const athleteNext = { id: 'athlete:endurance', kind: 'athlete' as const, title: 'Endurance rank 1', detail: '0/30', label: 'Open Endurance training', act: noop };
    const render = (props: Partial<Parameters<typeof AfterCrown>[0]> = {}, ru = false) => renderToStaticMarkup(<AfterCrown state={late} ru={ru}
      t={ru ? tRu : tEn} postCrownRivalPreparation={prep} onOpenCollection={noop} {...props} />);
    const prepared = { id: 'prepared:Santi & Clara', kind: 'prepared' as const, title: 'Your prepared set vs Santi & Clara',
      detail: 'Net pressure · receive right', label: 'Continue match setup', act: noop };
    expect(render({ mastery, prepared })).toMatch(/data-testid="lw-after-next" data-kind="prepared"/);
    expect(render({ mastery, prepared })).toContain('Your prepared set vs Santi &amp; Clara');
    // Played goals first: Crown Mastery, then a Live rematch, then athlete growth.
    expect(render({ mastery, athlete: { rows: null, open: true, next: athleteNext } })).toMatch(/data-testid="lw-after-next" data-kind="mastery"/);
    expect(render({ athlete: { rows: null, open: true, next: athleteNext } })).toMatch(/data-testid="lw-after-next" data-kind="rival"/);
    expect(render({ postCrownRivalPreparation: undefined, athlete: { rows: null, open: true, next: athleteNext } }))
      .toMatch(/data-testid="lw-after-next" data-kind="athlete"/);
    const html = render({ mastery });
    expect(html).toContain('data-testid="lw-after-all"');
    expect(html).toContain('lw-after-rival-live'); // every goal stays reachable in the fold
    expect(html).toContain('an ordinary Live set stays available on the Match tab');
    expect(render({ mastery }, true)).toContain('Что дальше');
    // No suggestion while acting is not allowed; the list stays as before, unfolded.
    const busy = render({ mastery, disabled: true });
    expect(busy).not.toContain('lw-after-next');
    expect(busy).not.toContain('lw-after-all');
  });

  it('points to an unfinished earned Quick round before optional new development but preserves explicit preparation', () => {
    const open = () => { throw Error('Render cannot open a match'); };
    const series = { id: 'crown-series', kind: 'series' as const, title: 'Crown Club Series',
      detail: 'Round 2 vs Bruno & Alba · Quick Result', label: 'Review round setup', act: open };
    const mastery = { id: 'mastery', kind: 'mastery' as const, title: 'Mastery', detail: 'Live',
      label: 'Open', act: open };
    const prepared = { ...mastery, id: 'prepared', kind: 'prepared' as const };
    const late = { ...base, cleared: 4, titles: 4 };
    const render = (props: Partial<Parameters<typeof AfterCrown>[0]> = {}) => renderToStaticMarkup(
      <AfterCrown state={late} ru={false} t={tEn} mastery={mastery} series={series} {...props} />);
    const html = render();
    expect(html).toMatch(/data-testid="lw-after-next" data-kind="series"/);
    expect(html).toContain('Round 2 vs Bruno &amp; Alba · Quick Result');
    expect(html).toContain('Review round setup');
    expect(html).toContain('Other goals');
    expect(render({prepared})).toMatch(/data-testid="lw-after-next" data-kind="prepared"/);
    expect(render({disabled:true})).not.toContain('Review round setup');
    expect(render({state:{...late, draft:{} as NonNullable<DeltaState['draft']>}})).not.toContain('Review round setup');
  });

  it('keeps gear earned at a title actionable without duplicating or overriding an explicit match setup', () => {
    const action = () => { throw Error('Rendering must not start gear review'); };
    const titleGear = { id:'title-gear:grip', kind:'title-gear' as const, title:'Tour Grip',
      detail:'From your title at Champions Arena', label:'Compare with worn kit', act:action };
    const prepared = { id:'prepared:rival', kind:'prepared' as const, title:'Your match setup',
      detail:'Left · Balanced', label:'Continue', act:action };
    const state = { ...base, cleared: 4, titles: 4 };
    const render = (props: Partial<Parameters<typeof AfterCrown>[0]> = {}) => renderToStaticMarkup(
      <AfterCrown state={state} ru={false} t={tEn} titleGear={titleGear} onOpenCollection={action} {...props}/>);
    const suggestion = render();
    expect(suggestion).toMatch(/data-testid="lw-after-next" data-kind="title-gear"/);
    expect(suggestion).toContain('Compare first, then keep or change your kit');
    expect(suggestion).not.toContain('lw-after-title-gear-action');
    const pick = render({prepared});
    expect(pick).toMatch(/data-testid="lw-after-next" data-kind="prepared"/);
    expect(pick).toContain('lw-after-title-gear-action');
    expect(pick).toContain('lw-after-collection-action');
    expect(render({disabled:true,prepared})).not.toContain('Compare with worn kit');
  });

  it('connects actionable post-Crown goals (rival rematch, unlocked cups/tours, collection) while keeping blocked Arena entry honest', () => {
    const noop = () => undefined;
    // Arena entry locked (localWins < 2): cup action stays hidden, rival rematch and collection remain valid
    let locked = { ...base, cleared: 4, localWins: 0, arenaMedals: ['glass'], arenaMastery: ['glass'] } as DeltaState;
    locked = play(play(locked, 'Bruno & Alba', false), 'Bruno & Alba', false);
    const lockedHtml = renderToStaticMarkup(<AfterCrown state={locked} ru={false} t={tEn}
      onPrepareRematch={noop} onOpenArenaCup={noop} onOpenArenaTours={noop} onOpenCollection={noop} />);
    expect(lockedHtml).toContain('data-testid="lw-after-rival-action"');
    expect(lockedHtml).toContain('Prepare Quick Result rematch');
    expect(lockedHtml).not.toContain('lw-after-cup-action');
    expect(lockedHtml).not.toContain('lw-after-tour-action');
    expect(lockedHtml).toContain('data-testid="lw-after-collection-action"');

    // Arena entry open + all 3 medals won -> tours unlocked & cup objective still open on overhead/precision
    const openArena = {
      ...locked, localWins: 2,
      arenaMedals: ['glass', 'overhead', 'precision'],
      arenaMastery: ['glass'],
    } as DeltaState;
    const openHtml = renderToStaticMarkup(<AfterCrown state={openArena} ru={false} t={tEn}
      onPrepareRematch={noop} onOpenArenaCup={noop} onOpenArenaTours={noop} onOpenCollection={noop} />);
    expect(openHtml).toContain('data-testid="lw-after-cup-action"');
    expect(openHtml).toContain('data-testid="lw-after-tour-action"');

    const allSportGoalsDone = {
      ...openArena, world: base.world, arenaMastery: ['glass', 'overhead', 'precision'],
      tour: { completed: { styles: 1, mastery: 1 } },
    } as unknown as DeltaState;
    expect(afterCrown(allSportGoalsDone, false)?.every(goal => goal.done)).toBe(true);
    const collectionOnly = renderToStaticMarkup(<AfterCrown state={allSportGoalsDone} ru={false} t={tEn} onOpenCollection={noop} />);
    expect(collectionOnly).toContain('Open gear collection');
    expect(collectionOnly).not.toContain('Every goal in your record is complete.');

    // Active draft suppresses all AfterCrown actions
    const drafted = { ...openArena, draft: { rivalName: 'Bruno & Alba' } as NonNullable<DeltaState['draft']> };
    const draftHtml = renderToStaticMarkup(<AfterCrown state={drafted} ru={false} t={tEn}
      onPrepareRematch={noop} onOpenArenaCup={noop} onOpenArenaTours={noop} onOpenCollection={noop} />);
    expect(draftHtml).not.toMatch(/<button/);
  });
});

it('targets the actual gear collection after the Crown, independently of Arena qualification', () => {
  const state = { ...base, cleared: 4, localWins: 0 };
  const render = (s = state, disabled = false, ru = false) => renderToStaticMarkup(
    <AfterCrown state={s} ru={ru} t={ru ? tRu : tEn} disabled={disabled} onOpenCollection={() => {}} />);
  expect(render()).toContain('Open gear collection');
  expect(render()).not.toContain('lw-after-cup-action');
  expect(render(state, false, true)).toContain('Открыть коллекцию экипировки');
  expect(render(state, true)).not.toContain('lw-after-collection-action');
  expect(render(base)).not.toContain('lw-after-collection-action');
});

it('offers optional training for an ordinary post-Crown opponent, not entry to an event', () => {
  const afterTitle = { ...base, cleared: 4, localWins: 0 };
  const training = { rival: 'Bruno & Alba', open: () => {} };
  const render = (state = afterTitle, disabled = false, ru = false) => renderToStaticMarkup(
    <AfterCrown state={state} disabled={disabled} ru={ru} t={ru ? tRu : tEn} training={training} />);
  expect(render()).toMatch(/Bruno &amp; Alba[\s\S]*Ordinary Quick Result[\s\S]*data-testid="lw-after-training"/);
  expect(render()).not.toContain('data-testid="lw-after-cup-action"');
  expect(render(afterTitle, false, true)).toContain('быстрый результат');
  expect(render(afterTitle, true)).not.toContain('data-testid="lw-after-training"');
  expect(render(base)).not.toContain('data-testid="lw-after-training"');
  expect(render({...afterTitle, draft: {} as NonNullable<DeltaState['draft']>})).not.toContain('data-testid="lw-after-training"');
});

it('offers a no-reward exhibition only for a named recorded ordinary rival in a previously passed club', () => {
  const historical = play({ ...base, cleared: 1 }, 'Mia & Leo', false);
  const go = () => {};
  const render = (state = historical, initialProfile = 'Mia & Leo', params = '?clubExhibition1=1', side = false) => renderToStaticMarkup(
    <WorldBook state={state} ru={false} t={tEn} showSeason={false} exhibitSearch={params} exhibitSide={side} onExhibition={go} initialProfile={initialProfile} />);
  expect(render()).toMatch(/data-testid="lw-play-club-exhibition"[^>]*>[\s\S]*exhibition/);
  expect(render()).toContain('No rewards or career progress');
  expect(render()).toContain('aria-label="Exhibition plan"');
  expect(render()).toMatch(/aria-checked="true"[^>]*data-testid="lw-exhibition-plan-balanced"/);
  expect(render()).toMatch(/aria-checked="false"[^>]*data-testid="lw-exhibition-plan-net_pressure"/);
  expect(render()).toMatch(/aria-checked="false"[^>]*data-testid="lw-exhibition-plan-patient_defense"/);
  expect(render()).not.toContain('data-testid="wx-plan-balanced"');
  expect(render()).not.toContain('lw-exhibition-side-right');
  expect(render(historical, 'Mia & Leo', '?clubExhibition1=1', true)).toContain('lw-exhibition-side-right');
  expect(render(historical, 'Mia & Leo', '', true)).not.toContain('lw-exhibition-side-right');
  expect(render(historical, 'Mia & Leo', '')).not.toContain('lw-play-club-exhibition');
  expect(render({ ...historical, draft: {} as NonNullable<DeltaState['draft']> })).not.toContain('lw-play-club-exhibition');
  expect(render(historical, 'Nora & Sam')).not.toContain('lw-play-club-exhibition');
  expect(render({ ...historical, cleared: 0 })).not.toContain('lw-play-club-exhibition');
});

it('shows the Regional pair portrait and venue only for reached ordinary profiles', () => {
  const regional = {...base,cleared:1};
  const render = (state:DeltaState,pair:string) => renderToStaticMarkup(
    <WorldBook state={state} ru={false} t={tEn} initialProfile={pair} onPreparePair={()=>{}} />);
  const lina=render(regional,'Lina & Hugo');
  expect(lina).toContain('data-testid="lw-profile-duo"');
  expect(lina).toContain('data-testid="lw-profile-art"');
  expect(lina).toContain('data-testid="lw-prepare-pair"');
  expect(render(regional,'Rafa & Bea')).toContain('data-testid="lw-profile-duo"');
  expect(render(base,'Lina & Hugo')).not.toContain('lw-profile-duo');
  expect(render(regional,'Mia & Leo')).not.toContain('lw-profile-duo');
  expect(render(regional,'Camila & Diego')).not.toContain('lw-profile-duo');
});


it('lets a played eligible rival profile return to the court after Crown, not the champion or an old club', () => {
  const seed=incExtension('phase2-200',2).prepareInitial!(wrapCandidate(createArchiveCareer(1000,'sport-stable'))).delta;
  const state=play(play(play({...seed,cleared:4,titles:4,matchSeq:10},'Santi & Clara',false),'Mia & Leo',true),
    'Helena & Marco',true);
  const available={canPrepare:()=>true,open:()=>{}};
  const render = (initialProfile:string, overrides:Partial<Parameters<typeof WorldBook>[0]>={}) =>
    renderToStaticMarkup(<WorldBook state={state} ru={false} t={tEn} initialProfile={initialProfile}
      postCrownRivalPreparation={available} {...overrides}/>);
  expect(render('Santi & Clara')).toContain('Prepare Live vs Santi &amp; Clara');
  expect(render('Santi & Clara',{ru:true,t:tRu})).toContain('Подготовка к Live против Santi &amp; Clara');
  expect(render('Mia & Leo')).not.toContain('lw-prepare-crown-live-rival');
  expect(render('Helena & Marco')).not.toContain('lw-prepare-crown-live-rival');
  expect(render('Bruno & Alba')).not.toContain('lw-prepare-crown-live-rival');
  expect(render('Santi & Clara',{state:{...state,draft:{} as never}})).not.toContain('lw-prepare-crown-live-rival');
  expect(render('Santi & Clara',{disabled:true})).not.toContain('lw-prepare-crown-live-rival');
  expect(render('Santi & Clara',{postCrownRivalPreparation:undefined})).not.toContain('lw-prepare-crown-live-rival');
});


it('projects the exact ordinary rival without overriding an existing author-selected setup', () => {
  const seed=incExtension('phase2-200',2).prepareInitial!(wrapCandidate(createArchiveCareer(1000,'sport-stable'))).delta;
  const state=play(play({...seed,cleared:4,titles:4,matchSeq:10},'Santi & Clara',false),'Bruno & Alba',true);
  const opts={plan:'net_pressure',side:'right',sideEnabled:true} as const;
  const exact=crownRivalPreparation(state,'Santi & Clara',opts);
  expect(exact).toMatchObject({rival:'Santi & Clara',plan:'net_pressure',side:'right',development:'live',champion:false});
  expect(preparationChoice(state,exact,true,true)).toEqual({kind:'ordinary',name:'Santi & Clara'});
  const keep=crownRivalPreparation(state,'Santi & Clara',{...opts,plan:'balanced',side:undefined,remembered:exact});
  expect(keep).toEqual(exact);
  expect(crownRivalPreparation(state,'Santi & Clara',{...opts,sideEnabled:false,remembered:exact})?.side).toBeUndefined();
  const conflicting=crownRivalPreparation(state,'Bruno & Alba',opts);
  expect(crownRivalPreparation(state,'Santi & Clara',{...opts,remembered:conflicting})).toBeUndefined();
  expect(crownRivalPreparation(state,'Santi & Clara',{...opts,selected:{kind:'ordinary',name:'Bruno & Alba'}})).toBeUndefined();
  const quick=developmentPreparationTarget(state,{rivalName:'Santi & Clara',champion:false},'quick','balanced',undefined,true);
  expect(quick).toBeTruthy();
  expect(crownRivalPreparation(state,'Santi & Clara',{...opts,remembered:quick})).toBeUndefined();
  expect(crownRivalPreparation({...state,sportResearch:'durable-arena'},'Santi & Clara',opts)).toBeUndefined();
  expect(crownRivalPreparation({...state,tour:{active:{}} as never},'Santi & Clara',opts)).toBeUndefined();
  expect(crownRivalPreparation({...state,draft:{} as never},'Santi & Clara',opts)).toBeUndefined();
  expect(crownRivalPreparation(state,'Helena & Marco',opts)).toBeUndefined();
  expect(crownRivalPreparation({...state,titles:3},'Santi & Clara',opts)).toBeUndefined();
});
