import { UnfinishedFinalVenueArt } from '../megaWave2/ClosedAlphaWorld';
import { useId, useLayoutEffect, useRef, useState } from 'react';
import { BookOpen, ChevronRight } from 'lucide-react';
import { careerPartnerEligible } from '../v10d/career';
import { canPlayChampion, deltaTourUnlocked, type DeltaState } from '../w19/deltaEngine';
import { resolvePartnerPortrait } from '../waveX/waveXAssets';
import { livingDestination } from '../waveX2/livingCareerProgress';
import { livingArenaAvailable, sportingGoal } from '../waveX2/waveX2Model';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { isStoryResult, livingStory, type LivingStoryResult } from './storyModel';
import { JournalClubAlbum } from './JournalClubAlbum';
import { JournalFinalSlip } from './JournalFinalSlip';
import { StoryOpening } from './StoryOpening';
import { JournalChapterIllustration } from './JournalChapterIllustration';
import { unifiedAlphaVisualWorldEnabled } from '../visualWorld/visualWorldAssets';
import './livingStory.css';

type StoryProps = { state: DeltaState; ru: boolean; seen?: number };
type JournalProps = StoryProps & {
  preciseRead?: boolean;
  honestGoal?: boolean;
  restoredCanon?: boolean;
  careerNotes?: boolean;
  onOpenSofia?: (keyboard: boolean) => void;
  onOpenSchool?: { name: string; run: () => void };
  onOpenNext?: (keyboard: boolean) => void;
  currentOrdinaryRival?: string;
  postCrownOrdinaryRival?: string;
  onOpenArena?: (keyboard: boolean) => void;
};
export function LivingStoryTeaser({ state, ru, seen = 0, context = 'home', result, onOpen }: StoryProps & {
  context?: 'home' | 'result';
  result?: LivingStoryResult;
  onOpen: () => void;
}) {
  const story = livingStory(state, ru);
  const chapter = story.at(-1);
  if (!chapter || state.draft || seen >= story.length || (context === 'result' && !isStoryResult(state, result))) return null;
  return (
    <button className="living-story-teaser" type="button" onClick={onOpen} data-testid={`living-story-${context}`}>
      <BookOpen size={16} aria-hidden="true" />
      <span>{ru ? 'Дневник' : 'Journal'} · <strong>{chapter.title}</strong></span>
      <ChevronRight size={14} aria-hidden="true" />
    </button>
  );
}

/** Inline and skippable: disclosure does not gate play or change save data.
 * The local presentation acknowledgement belongs to the surrounding view. */
export function LivingStoryJournal({ state, ru, seen = 0, onSeen, expanded, onToggle, onCloseFocus, onOpenSofia, onOpenNext, onOpenArena, onOpenSchool, firstWinNextRival, currentOrdinaryRival, postCrownOrdinaryRival, initialChapter, preciseRead = false, honestGoal = false, restoredCanon = false, careerNotes = false }: JournalProps & {
  onSeen?: (count: number) => void;
  initialChapter?: number;
  firstWinNextRival?: string;
  expanded: boolean;
  onToggle: (open: boolean) => void;
  onCloseFocus?: () => boolean;
}) {
  const trigger = useRef<HTMLButtonElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const panelId = useId();
  const chapters = livingStory(state, ru, restoredCanon);
  const latest = chapters.at(-1)!;
  const [selected, setSelected] = useState<number | undefined>(initialChapter);
  const entry = chapters[selected ?? latest.id] ?? latest;
  // A deep link into an old clue must not dismiss a later unseen chapter.
  // Retain the highest displayed chapter in this visit, including archive navigation.
  const shownThrough = useRef(0);
  useLayoutEffect(() => {
    shownThrough.current = expanded && preciseRead ? Math.max(shownThrough.current, entry.id + 1) : 0;
  }, [expanded, preciseRead, entry.id]);
  const unread = seen < chapters.length;
  const illustrated = careerNotes && restoredCanon && unifiedAlphaVisualWorldEnabled();
  const t = (en: string, russian: string) => ru ? russian : en;
  const sofia = restoredCanon && onOpenSofia && entry.id === 2 && state.cleared === 1 && !state.draft &&
    !state.tour?.active && careerPartnerEligible(state, 'partner_sofia')
    ? state.athlete.selectedPartnerId === 'partner_sofia' ? 'paired'
      : state.trialPartner === 'partner_sofia' ? 'queued'
      : state.athlete.story.pairHistory?.partner_sofia?.played ? 'played' : 'available'
    : undefined;
  const sofiaText = {
    available: t('The club title opened a trial with Sofia. In Partners, choose her for a regular set.',
      'После титула доступен пробный сет с Софией. Выберите её в разделе «Пара» для обычного сета.'),
    queued: t('Sofia is queued for your next regular set. Title sets keep your usual partner.',
      'София ждёт следующего обычного сета. В титульном сете сыграет ваш постоянный напарник.'),
    played: t('You’ve played a trial set with Sofia. You can now choose her as your regular partner.',
      'Пробный сет с Софией сыгран. Теперь её можно выбрать постоянной напарницей.'),
    paired: t('Sofia is your current permanent partner.',
      'София сейчас ваша постоянная напарница.'),
  };
  const sofiaRecord = state.athlete.story.pairHistory?.partner_sofia;
  const knownSofiaRecord = sofiaRecord && Number.isSafeInteger(sofiaRecord.played) && Number.isSafeInteger(sofiaRecord.wins) &&
    sofiaRecord.played > 0 && sofiaRecord.wins >= 0 && sofiaRecord.wins <= sofiaRecord.played ? sofiaRecord : undefined;
  const setsWithSofia = knownSofiaRecord?.played ?? 0;
  // Cumulative history recognizes the player's own partnership without attributing either title.
  const sofiaPayoff = careerNotes && restoredCanon && (entry.id === 3 || entry.id === 4) && setsWithSofia > 0
    ? setsWithSofia === 1
      ? t('That first set with Sofia is part of your story, too.', 'Тот первый сет с Софией тоже часть вашей истории.')
      : entry.id === 3
        ? t('Your sets with Sofia are part of your own story on court.', 'Ваши сеты с Софией стали частью вашей истории на корте.')
        : t('You and Sofia already share pages of your own, whatever the score says.',
          'У вас с Софией уже есть общие страницы, независимо от счёта.')
    : undefined;
  const reviewSofia = sofiaPayoff && onOpenSofia && entry.id === latest.id && !state.draft && !state.tour?.active &&
    careerPartnerEligible(state, 'partner_sofia') ? onOpenSofia : undefined;
  const sofiaScore = knownSofiaRecord && (() => {
    const wins = knownSofiaRecord.wins;
    const losses = knownSofiaRecord.played - wins;
    const plurals = new Intl.PluralRules('ru');
    const word = (n: number, one: string, few: string, many: string) => {
      const category = plurals.select(n);
      return category === 'one' ? one : category === 'few' ? few : many;
    };
    return t(`Together on court · ${wins} ${wins === 1 ? 'win' : 'wins'}, ${losses} ${losses === 1 ? 'loss' : 'losses'}`,
      `Вместе на корте · ${wins} ${word(wins, 'победа', 'победы', 'побед')}, ${losses} ${word(losses, 'поражение', 'поражения', 'поражений')}`);
  })();
  const arenaNext = restoredCanon && onOpenArena && entry.id === latest.id && (entry.id === 5 || entry.id === 6) &&
    livingArenaAvailable(state) ? deltaTourUnlocked(state)
      ? state.tour?.active ? t('Review active Arena tour', 'Открыть текущий тур Арены') : t('Open Arena tours', 'Открыть туры Арены')
      : t('Open Arena cups', 'Открыть кубки Арены') : undefined;
  const next = sportingGoal(state, ru, t);
  const gate = honestGoal && !state.draft && !canPlayChampion(state) ? livingDestination(state, ru, t, undefined) : undefined;
  const nextGoal = gate && !gate.club ? `${gate.titleTrack} · ${gate.count}/${gate.goal}` : next.goal;
  // Only Career supplies the current named ordinary route. The opener is
  // skippable and may lead to existing Matchday, not to a guessed/locked set.
  const hasOpeningSetup = restoredCanon && state.cleared === 0 &&
    FRONTIERS[0]?.ordinaryRivals.some(pair => pair.name === currentOrdinaryRival);
  const canOpenMatchday = (entry.id > 0 || hasOpeningSetup) && entry.id === latest.id &&
    !state.draft && !state.tour?.active && !arenaNext && onOpenNext;
  const crownRival = canOpenMatchday && restoredCanon && (entry.id === 5 || entry.id === 6) ? postCrownOrdinaryRival : undefined;
  const namedOrdinary = canOpenMatchday ? crownRival ?? currentOrdinaryRival : undefined;
  function close() {
    setSelected(undefined);
    if (!preciseRead) onSeen?.(chapters.length);
    else {
      const shown = Math.max(shownThrough.current, entry.id + 1);
      if (shown > seen) onSeen?.(shown);
    }
    onToggle(false);
    if (!onCloseFocus?.()) trigger.current?.focus();
  }
  const nextAction = (
    <div className="living-story-next">
          <span>{t('On court next', 'Дальше на корте')}</span><strong>{namedOrdinary ?? nextGoal}</strong>
          {namedOrdinary && !crownRival && <small>{t('Club objective', 'Цель клуба')} · {nextGoal}</small>}
          {arenaNext && <button type="button" className="x2-btn is-small is-quiet" data-testid="living-story-open-arena"
            onClick={event => { close(); onOpenArena?.(event.detail === 0); }}>{arenaNext}</button>}
          {canOpenMatchday &&
            <button type="button" className="x2-btn is-small is-quiet" data-testid="living-story-open-matchday"
              onClick={event => { close(); canOpenMatchday(event.detail === 0); }}>
              {crownRival ? t(`Open Live setup vs ${crownRival}`, `Открыть подготовку на корте: ${crownRival}`)
                : entry.id === 1 && firstWinNextRival ? t(`Prepare vs ${firstWinNextRival}`, `Подготовка: ${firstWinNextRival}`)
                  : namedOrdinary ? t(`Open setup vs ${namedOrdinary}`, `Открыть подготовку: ${namedOrdinary}`)
                    : t('Open Matchday', 'Открыть «Матч»')}
            </button>}
        </div>
  );
  return (
    <section className="living-story" data-testid="living-story-journal">
      <button type="button" className="living-story-title" ref={trigger} aria-controls={expanded ? panelId : undefined}
        aria-expanded={expanded} onClick={() => { if (expanded) close(); else onToggle(true); }}>
        <BookOpen size={18} aria-hidden="true" />
        <span>{t('Journal', 'Дневник')}</span>
        <small>{chapters.length}/7{unread ? t(' · New', ' · Новое') : ''}</small>
        <ChevronRight size={14} aria-hidden="true" />
      </button>
      {expanded && <div className="living-story-body" id={panelId}>
        <article data-testid="living-story-chapter" data-earned-illustration={!illustrated && careerNotes && restoredCanon && entry.id === 3 ? "lucas" :
          !illustrated && careerNotes && restoredCanon && entry.id === 4 ? "marco" : undefined} aria-live="polite">
          <p className="living-story-tag">{entry.milestone}</p>
          <h3 tabIndex={-1} ref={heading}>{entry.title}</h3>
          {illustrated ? <JournalChapterIllustration state={state} chapter={entry.id} ru={ru}/>
            : careerNotes && restoredCanon && <UnfinishedFinalVenueArt chapter={entry.id} />}
          {careerNotes && restoredCanon && <JournalFinalSlip chapter={entry.id} ru={ru}/>}
          <p>{entry.text}</p>
          {sofiaPayoff && <div className="living-story-partnership" data-testid="journal-sofia-payoff">
            <img src={resolvePartnerPortrait('partner_sofia')} alt="" width={44} height={44}/>
            <div>
              <strong>{t('Your record with Sofia', 'Ваша история с Софией')}</strong>
              <p>{sofiaPayoff}</p>
              {sofiaScore && <p data-testid="journal-sofia-played-record">{sofiaScore}</p>}
              {reviewSofia && <button type="button" className="x2-btn is-small is-quiet" data-testid="journal-review-sofia"
                onClick={event => { close(); reviewSofia(event.detail === 0); }}>
                {state.athlete.selectedPartnerId === 'partner_sofia'
                  ? t('Review your pair with Sofia', 'Посмотреть вашу пару с Софией')
                  : t('Review Sofia in Partners', 'Открыть Софию в разделе «Пара»')}
              </button>}
            </div>
          </div>}
        </article>
        {illustrated && nextAction}
        {careerNotes && restoredCanon && entry.id === latest.id && <JournalClubAlbum state={state} ru={ru} />}
        {onOpenSchool && entry.id >= 2 && entry.id === latest.id && !state.draft && !state.tour?.active &&
          <button type="button" className="x2-btn is-small is-quiet" data-testid="journal-open-school"
            onClick={() => { close(); onOpenSchool.run(); }}>
            {t(`Continue at ${onOpenSchool.name}`, `Продолжить в школе «${onOpenSchool.name}»`)}
          </button>}
        {chapters.length > 1 && <details className="living-story-history">
          <summary>{t('Chapters', 'Главы')} · {chapters.length}/7</summary>
          {[...chapters].reverse().map(chapter => <button type="button" key={chapter.id}
            aria-pressed={chapter.id === entry.id}
            onClick={() => { setSelected(chapter.id); requestAnimationFrame(() => heading.current?.focus()); }}>
            {chapter.id + 1}. {chapter.title}
          </button>)}
        </details>}
        {sofia && <div className="living-story-next" data-testid="journal-sofia-status" data-status={sofia}>
          <strong>{t('Sofia’s trial','Пробный сет с Софией')}</strong>
          <p>{sofiaText[sofia]}</p>
          <button type="button" className="x2-btn is-small is-quiet" data-testid="journal-open-sofia"
            onClick={event => { close(); onOpenSofia?.(event.detail === 0); }}>{t('Open Sofia in Partners','Открыть Софию в разделе «Пара»')}</button>
        </div>}
        {!illustrated && nextAction}
        <button type="button" className="x2-btn is-small is-quiet" onClick={close}>{t('Close journal', 'Закрыть дневник')}</button>
      </div>}
    </section>
  );
}

/** Home keeps its own place. Reuse the earned chapters and session acknowledgement. */
export function HomeStorySheet({ onDismiss, premiumStory, ...props }: JournalProps & {
  onSeen: (count: number) => void;
  onDismiss: () => void;
  premiumStory?: boolean;
}) {
  const sheet = useRef<HTMLDialogElement>(null);
  const [opening, setOpening] = useState(false);
  const entry = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    const node = sheet.current!;
    node.showModal();
    return () => node.close();
  }, []);
  useLayoutEffect(() => { if (sheet.current) sheet.current.scrollTop = 0; }, [opening]);
  return (
    <dialog ref={sheet} className="living-home-sheet" aria-label={props.ru ? 'Дневник карьеры' : 'Career journal'}
      onCancel={event => { event.preventDefault(); onDismiss(); }}
      onClick={event => { if (event.target === event.currentTarget) onDismiss(); }}>
      {premiumStory && opening ? <StoryOpening ru={props.ru} onClose={() => {
        setOpening(false);
        requestAnimationFrame(() => entry.current?.focus());
      }} /> : <>
        {premiumStory && <button ref={entry} type="button" className="story-opening-entry" data-testid="story-opening" onClick={() => setOpening(true)}>
          <BookOpen size={18} aria-hidden="true" /> {props.ru ? 'Смотреть вступление' : 'Watch the opening'}
        </button>}
        <LivingStoryJournal {...props} expanded onToggle={open => { if (!open) onDismiss(); }} />
      </>}
    </dialog>
  );
}
