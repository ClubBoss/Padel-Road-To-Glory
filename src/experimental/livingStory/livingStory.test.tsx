import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { localCareerUrl } from '../../../scripts/local-career-profile.mjs';
import { createArchiveCareer } from '../v10g/sportFirst';
import { canPlayChampion, deltaFrontier, inviteDeltaTrial, lockDeltaTactic, prepareDeltaMatch, settleDeltaMatch } from '../w19/deltaEngine';
import { HomeStorySheet, LivingStoryJournal, LivingStoryTeaser } from './LivingStory';
import { matchIntent, nextMatch } from '../waveX2/waveX2Model';
import { isStoryResult, livingStory, postCrownJournalRival } from './storyModel';

const fresh = () => createArchiveCareer(1797000000000, 'sport-stable');
const noop = () => {};

describe('living career story', () => {
  it('offers Matchday only from the latest earned chapter with an available route', () => {
    const state = { ...fresh(), wins: 1 };
    const show = (ru: boolean, initialChapter?: number, available = true) =>
      renderToStaticMarkup(<LivingStoryJournal state={state} ru={ru} expanded initialChapter={initialChapter}
        onToggle={noop} {...(available ? { onOpenNext: noop } : {})} />);
    expect(livingStory(state, false)).toHaveLength(2);
    expect(show(false)).toContain('living-story-open-matchday');
    expect(show(false)).toContain('Open Matchday');
    expect(show(true)).toContain('Открыть «Матч»');
    expect(show(false, 0)).not.toContain('living-story-open-matchday');
    expect(show(false, undefined, false)).not.toContain('living-story-open-matchday');
    for (const blocked of [fresh(), prepareDeltaMatch(state, false, 'balanced')]) {
      expect(renderToStaticMarkup(<LivingStoryJournal state={blocked} ru={false} expanded onToggle={noop} onOpenNext={noop} />))
        .not.toContain('living-story-open-matchday');
    }
  });

  it('makes the opening chapter lead to the current real ordinary setup, never a guessed or protected one', () => {
    const state = fresh();
    const ordinary = matchIntent(state, { kind: 'ordinary', name: 'Mia & Leo' });
    expect(ordinary).toMatchObject({live: true, champion: false, rivalName: 'Mia & Leo'});
    const show = (s = state, ru = false, name = ordinary?.rivalName, open = true) =>
      renderToStaticMarkup(<LivingStoryJournal state={s} ru={ru} restoredCanon expanded initialChapter={0}
        onToggle={noop} currentOrdinaryRival={name} onOpenNext={open ? noop : undefined} />);
    expect(show()).toContain('Open setup vs Mia &amp; Leo');
    expect(show(state, true)).toContain('Открыть подготовку: Mia &amp; Leo');
    expect(show(state, false, 'Inez & Dani')).not.toContain('living-story-open-matchday');
    expect(show(state, false, 'Mia & Leo', false)).not.toContain('living-story-open-matchday');
    expect(show(prepareDeltaMatch(state, false, 'balanced'))).not.toContain('living-story-open-matchday');
    expect(show({...state,wins:1,matchSeq:1})).not.toContain('living-story-open-matchday');
  });

  it('names the prepared opponent in the earned first-win chapter without replacing other routes', () => {
    const state = { ...fresh(), wins: 1, matchSeq: 1 };
    const show = (ru: boolean, initialChapter = 1, onOpenNext = noop) =>
      renderToStaticMarkup(<LivingStoryJournal state={state} ru={ru} expanded initialChapter={initialChapter}
        onToggle={noop} onOpenNext={onOpenNext} firstWinNextRival="Nora & Sam" />);
    expect(show(false)).toContain('Prepare vs Nora &amp; Sam');
    expect(show(true)).toContain('Подготовка: Nora &amp; Sam');
    expect(show(false, 0)).not.toContain('Prepare vs');
    const source = readFileSync(new URL('../waveX2/WaveX2CareerView.tsx', import.meta.url), 'utf8');
    expect(source).toMatch(/story=\{<LivingStoryTeaser[^]*?onOpen=\{\(\) => \{[^]*?winDevelopment[^]*?prepareFromResult\(true\);[^]*?openLivingJournal\(\);/);
  });

  it('shows the V10.F opener in both languages without spoiling or exposing the actual payoff', () => {
    expect(livingStory(fresh(), false).map(c => c.title)).toEqual(['The empty square']);
    const markup = renderToStaticMarkup(<LivingStoryJournal state={fresh()} ru expanded onToggle={noop}/>);
    expect(markup).toContain('Пустая клетка');
    expect(markup).toContain('Дальше на корте');
    expect(markup).toContain('0/2');
    expect(markup).not.toContain('Две подписи');
    const hidden = renderToStaticMarkup(<LivingStoryJournal state={fresh()} ru={false} expanded={false} onToggle={noop}/>);
    expect(hidden).toContain('Journal');
    expect(hidden).not.toContain('The empty square');
  });

  it('does not make up a first win, title or new chapter from an uncommitted draft', () => {
    const live = fresh();
    const draft = prepareDeltaMatch(live, false, 'balanced');
    expect(draft.draft).toBeTruthy();
    expect(livingStory(draft,false)).toEqual(livingStory(live,false));
    const fake = { won:true, rival:'Mia & Leo' };
    expect(isStoryResult(draft,fake)).toBe(false);
    expect(renderToStaticMarkup(<LivingStoryTeaser state={draft} ru={false} onOpen={noop}/>)).toBe('');
  });

  it('sources first-win and title reveals from actual canonical settlements, leaving progress untouched when rendered', () => {
    let s = fresh();
    let verified = 0;
    for (let i=0;i<50 && s.cleared===0;i++) {
      const champion = canPlayChampion(s);
      const draft = lockDeltaTactic(prepareDeltaMatch(s, champion, 'balanced'), 'balanced');
      const n = settleDeltaMatch(draft, 'balanced');
      const r = { won: n.wins > s.wins, champion, rival: draft.draft!.rivalName };
      expect(isStoryResult(n,r)).toBe((r.won && !champion && s.wins===0) || n.cleared===1);
      if (isStoryResult(n,r)) {
        const frozen = JSON.stringify(n);
        const markup = renderToStaticMarkup(<LivingStoryTeaser state={n} ru={false} context="result" result={r} onOpen={noop}/>);
        expect(markup).toContain(n.cleared ? 'missing signature' : 'name on the board');
        // Reuse this actual earned settlement, not another generated career.
        vi.stubGlobal('window',{location:localCareerUrl({profile:'full',unifiedAlpha:true})});
        try {
          const next=nextMatch(n);
          const journal=renderToStaticMarkup(<LivingStoryJournal state={n} ru={false} expanded restoredCanon careerNotes
            currentOrdinaryRival={next?.rivalName} onToggle={noop} onOpenNext={noop}/>);
          expect(journal).toContain(`data-chapter="${n.cleared?2:1}"`);
          expect(journal).toContain(n.cleared?'portrait-sofia.webp':'nora.webp');
          expect(journal).not.toContain('portrait-lucas.webp');
          expect(journal.match(/data-testid="living-story-open-matchday"/g)).toHaveLength(1);
          if(n.cleared) {
            expect(journal).toContain('trophy-club-0.webp');
            expect(journal.indexOf('living-story-open-matchday')).toBeLessThan(journal.indexOf('journal-club-album'));
          } else {
            expect(journal).not.toContain('journal-chapter-earned-trophy');
          }
        } finally {vi.unstubAllGlobals();}
        expect(JSON.stringify(n)).toBe(frozen);
        verified++;
      }
      s = n;
    }
    expect(verified).toBe(2);
    expect(s.cleared).toBe(1);
  }, 10_000);

  it('won is not enough to announce a title, and episode seven requires all three distinct cups', () => {
    const title = { ...fresh(), wins: 20, cleared: 3, matchSeq: 42 };
    expect(isStoryResult(title,{won:true,champion:true,rival:deltaFrontier(title).champion.name})).toBe(false);
    expect(isStoryResult({...title,cleared:4},{won:true,champion:true,rival:deltaFrontier(title).champion.name})).toBe(true);
    const almost = { ...title, cleared:4, arenaMedals: ['precision','glass','glass'] as const };
    const duplicateCup = { ...almost, arenaMedals:[...almost.arenaMedals] };
    expect(livingStory(duplicateCup, false).at(-1)?.title).toBe('Both signatures');
    const complete = { ...almost, arenaMedals: ['precision','glass','overhead'] as ('precision'|'glass'|'overhead')[] };
    expect(livingStory(complete, false).map(c=>c.id)).toEqual([0,1,2,3,4,5,6]);
    expect(livingStory(complete, true).at(-1)?.title).toBe('Следующая страница');
    expect(isStoryResult(complete,{won:true,champion:true,arenaEvent:'overhead',rival:'Cup'})).toBe(false);
    expect(renderToStaticMarkup(<LivingStoryTeaser state={complete} ru={false} seen={7} onOpen={noop}/>)).toBe('');
  });
});

it('links only the presently earned Sofia chapter to the actual partner status, without inventing a trial', () => {
  const start = fresh();
  const titled = {...start, cleared:1, wins:3, matchSeq:6};
  for(const ru of [false, true]) {
    const render = (state: typeof start, chapter=2, active=true) => renderToStaticMarkup(
      <LivingStoryJournal state={state} ru={ru} restoredCanon expanded initialChapter={chapter}
        onToggle={noop} onOpenSofia={active?noop:undefined} />);
    const invited = render(titled);
    expect(invited).toContain('data-testid="journal-sofia-status" data-status="available"');
    expect(invited).toContain(ru ? 'Открыть Софию в разделе «Пара»' : 'Open Sofia in Partners');
    expect(render({...titled,trialPartner:'partner_sofia'})).toContain('data-status="queued"');
    const played={...titled, athlete:{...titled.athlete,story:{...titled.athlete.story,
      pairHistory:{partner_sofia:{played:1, wins:1, sessions:0}}}}};
    expect(render(played)).toContain('data-status="played"');
    const requeued = inviteDeltaTrial(played, 'partner_sofia');
    expect(requeued.trialPartner).toBe('partner_sofia');
    expect(render(requeued)).toContain('data-status="queued"');
    const paired = {...played,athlete:{...played.athlete,selectedPartnerId:'partner_sofia'}};
    expect(inviteDeltaTrial(paired, 'partner_sofia')).toBe(paired);
    const differentTrial = inviteDeltaTrial(paired, 'partner_mateo');
    expect(differentTrial.trialPartner).toBe('partner_mateo');
    for (const settledPartner of [paired, differentTrial]) {
      const markup = render(settledPartner);
      expect(markup).toContain('data-status="paired"');
      expect(markup).toContain(ru ? 'София сейчас ваша постоянная напарница.' : 'Sofia is your current permanent partner.');
    }
    expect(render(titled,1)).not.toContain('data-testid="journal-sofia-status"');
    expect(render(titled,2,false)).not.toContain('data-testid="journal-sofia-status"');
    expect(render(start)).not.toContain('data-testid="journal-sofia-status"');
    expect(render({...titled,cleared:2})).not.toContain('data-testid="journal-sofia-status"');
    expect(render(prepareDeltaMatch(titled,false,'balanced'))).not.toContain('data-testid="journal-sofia-status"');
  }
});

it('remembers actual sets with Sofia differently in the Regional and Masters chapters', () => {
  const start = fresh();
  const withHistory = (cleared: number, played: number) => ({...start,cleared,wins:8,matchSeq:13,
    athlete:{...start.athlete,story:{...start.athlete.story,
      pairHistory:{partner_sofia:{played,wins:0,sessions:0}}}}});
  for(const ru of [false,true]) {
    const render = (state: typeof start, chapter: number, careerNotes = true, restoredCanon = true) =>
      renderToStaticMarkup(<LivingStoryJournal {...{state,ru,careerNotes,restoredCanon}} expanded
        initialChapter={chapter} onToggle={noop}/>);
    const regional = render(withHistory(2,4),3);
    expect(regional).toContain('data-testid="journal-sofia-payoff"');
    expect(regional).toContain('/assets/wave-x/portrait-sofia.webp');
    expect(regional).toContain(ru ? 'Ваши сеты с Софией стали частью вашей истории на корте.' : 'Your sets with Sofia are part of your own story on court.');
    const masters = render(withHistory(3,7),4);
    expect(masters).toContain(ru ? 'У вас с Софией уже есть общие страницы, независимо от счёта.' : 'You and Sofia already share pages of your own, whatever the score says.');
    expect(masters).not.toContain('journal-open-sofia');
    expect(render(withHistory(3,1),4)).toContain(ru ? 'Тот первый сет с Софией тоже часть вашей истории.' : 'That first set with Sofia is part of your story, too.');
    for (const untouched of [
      render(withHistory(3,0),4),render(withHistory(1,4),2),
      render(withHistory(1,4),3),render(withHistory(3,4),4,false),render(withHistory(3,4),4,true,false),
    ]) expect(untouched).not.toContain('journal-sofia-payoff');
  }
});

it('shows only the score slip or invitations warranted by the earned chapter, even on a later revisit', () => {
  const start = fresh();
  for (const ru of [false,true]) {
    const render = (cleared: number, chapter: number, careerNotes=true) =>
      renderToStaticMarkup(<LivingStoryJournal state={{...start,cleared,wins:cleared ? 3 : 0,matchSeq:cleared ? 2 : 0}} {...{ru,careerNotes}}
        restoredCanon expanded initialChapter={chapter} onToggle={noop}/>);
    const opening = render(0,0);
    expect(opening).toContain('data-invitation-stage="score"');
    expect(opening).not.toContain('data-signature');
    const clue = render(1,2);
    expect(clue).toContain('data-invitation-stage="clue"');
    expect(clue).toContain('data-signature="marco"');
    expect(clue).not.toContain('data-signature="elena"');
    expect(clue).not.toContain(ru ? 'Финал не сыграли.' : 'The final was never played.');
    const answer = render(3,4);
    expect(answer).toContain('data-invitation-stage="answer"');
    expect(answer).toContain(ru ? 'Финал не сыграли.' : 'The final was never played.');
    expect(answer).not.toContain('data-signature="elena"');
    const payoff = render(4,5);
    expect(payoff).toContain('data-invitation-stage="signed"');
    expect(payoff).toContain('data-signature="elena"');
    expect(render(4,2)).toContain('data-invitation-stage="clue"');
    expect(render(4,2)).not.toContain('data-signature="elena"');
    expect(render(4,5,false)).not.toContain('data-invitation-stage');
  }
});

it('chooses the Clubhouse mentor motif only from earned, explicitly selected chapters', () => {
  const render = (cleared: number, chapter: number, careerNotes = true) =>
    renderToStaticMarkup(<LivingStoryJournal state={{...fresh(),cleared,wins:cleared > 0 ? 3 : 0,matchSeq:cleared > 0 ? 3 : 0}} ru={false} restoredCanon {...{careerNotes}}
       expanded initialChapter={chapter} onToggle={noop}/>);
  expect(render(1,4)).not.toContain('data-earned-illustration');
  expect(render(2,3)).toContain('data-earned-illustration="lucas"');
  expect(render(3,4)).toContain('data-earned-illustration="marco"');
  expect(render(3,3)).not.toContain('data-earned-illustration="marco"');
  expect(render(3,4,false)).not.toContain('data-earned-illustration');
});

it('continues the latest earned Crown or three-cup page to the existing Arena drawer without conflating the exhibition Cup', () => {
  const crown = { ...fresh(), wins: 15, cleared: 4, sportResearch: 'durable-arena' as const };
  const full = { ...crown, arenaMedals: ['glass', 'overhead', 'precision'] as ('glass' | 'overhead' | 'precision')[] };
  const journal = (state: typeof crown, opts: Partial<Parameters<typeof LivingStoryJournal>[0]> = {}) =>
    renderToStaticMarkup(<LivingStoryJournal state={state} ru={false} restoredCanon expanded onToggle={noop} onOpenArena={noop} {...opts} />);
  expect(journal(crown)).toContain('Open Arena cups');
  expect(journal(full, { ru: true })).toContain('Открыть туры Арены');
  expect(journal(full, { initialChapter: 5 })).not.toContain('living-story-open-arena');
  expect(journal(full, { restoredCanon: false })).not.toContain('living-story-open-arena');
  expect(journal(full, { onOpenArena: undefined })).not.toContain('living-story-open-arena');
  expect(journal({ ...crown, sportResearch: undefined as never })).not.toContain('living-story-open-arena');
  expect(journal({ ...crown, draft: {} as NonNullable<typeof crown.draft> })).not.toContain('living-story-open-arena');
  expect(journal({ ...full, tour: { completed: { mastery: 0, styles: 0 }, active: { format: 'styles', rounds: [] } } }))
    .toContain('Review active Arena tour');
});


it('shows the same earned journal and safe supplied handoff from the Home sheet', () => {
  const state = {...fresh(), cleared: 1, wins: 3, matchSeq: 6};
  const frozen = JSON.stringify(state);
  for (const ru of [false, true]) {
    const show = (candidate = state, allowed = true) => renderToStaticMarkup(
      <HomeStorySheet state={candidate} ru={ru} restoredCanon careerNotes onSeen={noop} onDismiss={noop}
        onOpenSofia={allowed ? noop : undefined} />);
    expect(show()).toContain('data-testid="journal-open-sofia"');
    expect(show()).toContain(ru ? 'Открыть Софию в разделе «Пара»' : 'Open Sofia in Partners');
    expect(show(state, false)).not.toContain('journal-open-sofia');
    expect(show(prepareDeltaMatch(state, false, 'balanced'))).not.toContain('journal-open-sofia');
    const firstWin = {...fresh(), wins: 1};
    const crown = {...state, cleared: 4, sportResearch: 'durable-arena' as const};
    const showSport = (candidate: typeof state) => renderToStaticMarkup(
      <HomeStorySheet state={candidate} ru={ru} restoredCanon careerNotes onSeen={noop} onDismiss={noop}
        onOpenNext={noop} onOpenArena={noop} />);
    expect(showSport(firstWin)).toContain('living-story-open-matchday');
    expect(showSport(firstWin)).not.toContain('living-story-open-arena');
    expect(showSport(crown)).toContain('living-story-open-arena');
    expect(showSport(crown)).not.toContain('living-story-open-matchday');
  }
  expect(JSON.stringify(state)).toBe(frozen);
});


it('wires both Clubhouse entries to the same earned journal presentation and guarded actions', () => {
  const source = readFileSync(new URL('../waveX2/WaveX2CareerView.tsx', import.meta.url), 'utf8');
  expect(source).toMatch(/<HomeStorySheet\s+\{\.\.\.\(clubhouse \? earnedJournal : \{\}\)\}/);
  expect(source).toMatch(/<LivingStoryJournal\s+\{\.\.\.earnedJournal\}/);
  expect(source).toMatch(/const mayNavigateJournal = !disabled && !onReopen && !problemText && !pendingPlay && !modal;/);
});

it('offers the supplied school after the latest title entry, never after a fresh or interrupted set', () => {
  const state = {...fresh(), cleared: 1, wins: 3, matchSeq: 7};
  const show = (candidate = state, ru = false, initialChapter?: number) => renderToStaticMarkup(
    <LivingStoryJournal state={candidate} ru={ru} initialChapter={initialChapter} expanded onToggle={noop}
      onOpenSchool={{name: ru ? 'Поток' : 'Slipstream', run: noop}} />);
  expect(show()).toContain('Continue at Slipstream');
  expect(show(state, true)).toContain('Продолжить в школе «Поток»');
  expect(show(state, false, 0)).not.toContain('journal-open-school');
  expect(show({...fresh(), wins: 1})).not.toContain('journal-open-school');
  expect(show(prepareDeltaMatch(state, false, 'balanced'))).not.toContain('journal-open-school');
});

it('connects a later earned Sofia page to the real partnership after both wins and setbacks', () => {
  const start = fresh();
  const state = { ...start, cleared: 2, wins: 7, matchSeq: 10,
    athlete: { ...start.athlete, selectedPartnerId: 'partner_sofia', story: { ...start.athlete.story,
      pairHistory: { partner_sofia: { played: 4, wins: 3, sessions: 0 } } } } };
  const render = (s: typeof state = state, ru = false, route = true) => renderToStaticMarkup(
    <LivingStoryJournal state={s} ru={ru} restoredCanon careerNotes expanded onToggle={noop}
      onOpenSofia={route ? noop : undefined} onOpenNext={noop}/>);
  const html = render();
  expect(html).toContain('Together on court · 3 wins, 1 loss');
  expect(html).toContain('journal-review-sofia');
  expect(html).toContain('Review your pair with Sofia');
  expect(html).toContain('living-story-open-matchday');
  expect(render(state, true)).toContain('Вместе на корте · 3 победы, 1 поражение');
  expect(render(state, false, false)).not.toContain('journal-review-sofia');
  expect(render({ ...state, draft: {} as NonNullable<typeof state.draft> })).not.toContain('journal-review-sofia');
  const history = { ...state, athlete: { ...state.athlete, selectedPartnerId: 'partner_mateo' } };
  expect(render(history)).toContain('Review Sofia in Partners');
  const invalid = { ...state, athlete: { ...state.athlete, story: { ...state.athlete.story,
    pairHistory: { partner_sofia: { played: 3, wins: 9, sessions: 0 } } } } };
  expect(render(invalid)).not.toContain('journal-review-sofia');
});

it('distinguishes the selected ordinary matchup from an unlocked title objective', () => {
  const state = { ...fresh(), cleared: 1, localWins: 2, wins: 3, matchSeq: 4 };
  const rival = deltaFrontier(state).ordinaryRivals[0]!.name;
  const prepared = matchIntent(state, { kind: 'ordinary', name: rival });
  const fallback = nextMatch(state);
  expect(prepared).toMatchObject({ live: true, champion: false, rivalName: rival });
  expect(fallback.champion).toBe(true);
  const show = (ru: boolean, initialChapter?: number, active = true) => renderToStaticMarkup(
    <LivingStoryJournal state={state} ru={ru} restoredCanon expanded onToggle={noop}
      initialChapter={initialChapter} currentOrdinaryRival={prepared?.rivalName} onOpenNext={active ? noop : undefined} />);
  const escape = (name: string) => name.replaceAll('&', '&amp;');
  expect(show(false)).toContain('Open setup vs ' + escape(rival));
  expect(show(false)).toContain('<strong>' + escape(rival) + '</strong>');
  expect(show(false)).toContain('Club objective · Title set · ' + escape(fallback.rivalName));
  expect(show(true)).toContain('Открыть подготовку: ' + escape(rival));
  expect(show(false, 0)).not.toContain('Open setup vs');
  expect(show(false, undefined, false)).not.toContain('Open setup vs');
});

it('uses the same editable Matchday intent and guards the Journal return without writes', () => {
  const source = readFileSync(new URL('../waveX2/WaveX2CareerView.tsx', import.meta.url), 'utf8');
  expect(source).toContain('const matchdayIntent = preparedIntent ?? intent;');
  expect(source).toContain('const journalMatchday = matchdayIntent === undefined ? next : matchdayIntent;');
  expect(source).toContain('const mayNavigateJournal = !disabled && !onReopen && !problemText && !pendingPlay && !modal;');
  expect(source).toMatch(/const journalCrownRival = careerEvolution && integratedRpg && postCrownLive\s+\? postCrownJournalRival\(state, journalMatchday\) : undefined/);
  expect(source).toMatch(/onOpenNext: clubhouse && livingV05 && mayNavigateJournal && !state.draft && !state.tour\?\.active &&\s+\(\(journalMatchday\?\.live && !journalMatchday.arenaEvent\) \|\| journalCrownRival\) \? openMatchday : undefined/);
  expect(source).toMatch(/function openMatchday\(keyboard = false\) \{\s*goFromControl\('matchday', keyboard\);/);
});

it('requires the existing exact post-Crown ordinary authority rather than a guessed rival or Quick result', () => {
  const base = fresh();
  const crown = {...base, cleared: 4, titles: 4, wins: 12, matchSeq: 16,
    athlete: {...base.athlete, economy: {...base.athlete.economy, ledgerVersion: 2 as const}}};
  const [first, second] = deltaFrontier(crown).ordinaryRivals;
  const actual = matchIntent(crown, {kind:'ordinary', name:second!.name}, true)!;
  expect(actual).toMatchObject({live:false, postCrownOrdinaryLive:true, ordinaryName:second!.name});
  expect(postCrownJournalRival(crown, actual)).toBe(second!.name);
  expect(postCrownJournalRival(crown, null)).toBeUndefined();
  expect(postCrownJournalRival(crown, {...actual, postCrownOrdinaryLive:undefined})).toBeUndefined();
  expect(postCrownJournalRival(crown, {...actual, ordinaryName:first!.name})).toBeUndefined();
  expect(postCrownJournalRival(crown, {...actual, champion:true})).toBeUndefined();
  expect(postCrownJournalRival(crown, {...actual, arenaEvent:'glass'})).toBeUndefined();
  expect(postCrownJournalRival(crown, {...actual, elite:true})).toBeUndefined();
  expect(postCrownJournalRival(crown, {...actual, rivalName:'Mia & Leo', ordinaryName:'Mia & Leo'})).toBeUndefined();
  expect(postCrownJournalRival({...crown,draft:{} as NonNullable<typeof crown.draft>}, actual)).toBeUndefined();
  expect(postCrownJournalRival({...crown,trialPartner:'partner_sofia'}, actual)).toBeUndefined();
  expect(postCrownJournalRival({...crown,sportResearch:'durable-arena'}, actual)).toBeUndefined();
});

it('resumes the exact ordinary Live setup from the latest earned Crown page without advertising a cup', () => {
  const crown = {...fresh(), cleared: 4, titles: 4, wins: 12, matchSeq: 16};
  const rival = deltaFrontier(crown).ordinaryRivals[1]!.name;
  const show = (props: Partial<Parameters<typeof LivingStoryJournal>[0]> = {}) => renderToStaticMarkup(
    <LivingStoryJournal state={crown} ru={false} restoredCanon expanded onToggle={noop}
      onOpenNext={noop} postCrownOrdinaryRival={rival} {...props} />);
  const escaped = rival.replaceAll('&', '&amp;');
  const en = show();
  expect(en).toContain('Open Live setup vs ' + escaped);
  expect(en).toContain('<strong>' + escaped + '</strong>');
  expect(en).not.toContain('Club objective');
  expect(en).not.toContain('living-story-open-arena');
  expect(en.match(/living-story-open-matchday/g)).toHaveLength(1);
  expect(show({ru:true})).toContain('Открыть подготовку на корте: ' + escaped);
  expect(show({initialChapter:4,onOpenNext:undefined})).not.toContain('living-story-open-matchday');
  expect(show({initialChapter:4})).not.toContain('living-story-open-matchday');
  expect(show({state:{...crown,draft:{} as NonNullable<typeof crown.draft>}})).not.toContain('living-story-open-matchday');
  expect(show({state:{...crown,tour:{active:{}} as NonNullable<typeof crown.tour>}})).not.toContain('living-story-open-matchday');
  expect(show({state:{...crown,localWins:2},onOpenArena:noop})).toContain('living-story-open-arena');
  expect(show({state:{...crown,localWins:2},onOpenArena:noop})).not.toContain('living-story-open-matchday');
});
