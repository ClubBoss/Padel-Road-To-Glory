import { useId, useLayoutEffect, useRef, useState } from 'react';
import { BookOpen, ChevronRight } from 'lucide-react';
import { careerPartnerEligible } from '../v10d/career';
import { canPlayChampion, type DeltaState } from '../w19/deltaEngine';
import { livingDestination } from '../waveX2/livingCareerProgress';
import { sportingGoal } from '../waveX2/waveX2Model';
import { isStoryResult, livingStory, type LivingStoryResult } from './storyModel';
import { StoryOpening } from './StoryOpening';
import './livingStory.css';

type StoryProps = { state: DeltaState; ru: boolean; seen?: number };
type JournalProps = StoryProps & { preciseRead?: boolean; honestGoal?: boolean; restoredCanon?: boolean };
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
export function LivingStoryJournal({ state, ru, seen = 0, onSeen, expanded, onToggle, onCloseFocus, onOpenSofia, initialChapter, preciseRead = false, honestGoal = false, restoredCanon = false }: JournalProps & {
  onSeen?: (count: number) => void;
  initialChapter?: number;
  expanded: boolean;
  onToggle: (open: boolean) => void;
  onCloseFocus?: () => boolean;
  onOpenSofia?: (keyboard: boolean) => void;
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
  const t = (en: string, russian: string) => ru ? russian : en;
  const sofia = restoredCanon && onOpenSofia && entry.id === 2 && state.cleared === 1 && !state.draft &&
    !state.tour?.active && careerPartnerEligible(state, 'partner_sofia')
    ? state.athlete.selectedPartnerId === 'partner_sofia' ? 'paired'
      : state.athlete.story.pairHistory?.partner_sofia?.played ? 'played'
      : state.trialPartner === 'partner_sofia' ? 'queued' : 'available'
    : undefined;
  const sofiaText = {
    available: t('The club title opened a trial with Sofia. In Partners, choose her for a regular set.',
      'После титула доступен пробный сет с Софией. Выберите её в разделе «Пара» для обычного сета.'),
    queued: t('Sofia is queued for your next regular set. Title sets keep your usual partner.',
      'София ждёт следующего обычного сета. В титульном сете сыграет ваш постоянный напарник.'),
    played: t('You’ve played a trial set with Sofia. You can now choose her as your regular partner.',
      'Пробный сет с Софией сыгран. Теперь её можно выбрать постоянной напарницей.'),
    paired: t('Sofia is your current partner. Take the partnership into your next regular set.',
      'София сейчас в вашей паре. Сыграйте вместе следующий обычный сет.'),
  };
  const next = sportingGoal(state, ru, t);
  const gate = honestGoal && !state.draft && !canPlayChampion(state) ? livingDestination(state, ru, t, undefined) : undefined;
  const nextGoal = gate && !gate.club ? `${gate.titleTrack} · ${gate.count}/${gate.goal}` : next.goal;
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
        <article data-testid="living-story-chapter" aria-live="polite">
          <p className="living-story-tag">{entry.milestone}</p>
          <h3 tabIndex={-1} ref={heading}>{entry.title}</h3>
          <p>{entry.text}</p>
        </article>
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
        <div className="living-story-next">
          <span>{t('On court next', 'Дальше на корте')}</span><strong>{nextGoal}</strong>
        </div>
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
