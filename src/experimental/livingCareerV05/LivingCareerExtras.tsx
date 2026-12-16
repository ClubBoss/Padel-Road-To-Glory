import { BookOpen, Medal, Trophy } from 'lucide-react';
import { livingStory } from '../livingStory/storyModel';
import { ARENA_NAMES, venueName, type T } from '../waveX2/waveX2Model';
import type { DeltaState } from '../w19/deltaEngine';
import { arenaEpilogueChapter, earnedHonors, titleChapter } from './livingV05';
import './livingV05.css';

export function StoryLink({ state, ru, chapter, onOpen, testId }: {
  state: DeltaState;
  ru: boolean;
  chapter?: number;
  onOpen?: (chapter: number, opener: HTMLButtonElement) => void;
  testId: string;
}) {
  if (state.draft || chapter === undefined || !onOpen) return null;
  const entry = livingStory(state, ru, true)[chapter];
  if (!entry) return null;
  return <button type="button" className="living5-link" data-testid={testId} onClick={event => onOpen(chapter, event.currentTarget)}>
    <BookOpen size={16} aria-hidden="true" /> <span>{entry.title}</span>
  </button>;
}

export function HonorShelf({ state, ru, t, onOpen, arenaJournal }: {
  state: DeltaState;
  ru: boolean;
  t: T;
  onOpen?: (chapter: number, opener: HTMLButtonElement) => void;
  arenaJournal?: boolean;
}) {
  const honors = earnedHonors(state);
  if (!honors.length) return null;
  return <section className="x2-card living5-shelf" aria-label={t('Earned honors', 'Заслуженные награды')} data-testid="living5-honors">
    <h3 className="x2-h3">{t('Earned honors', 'Заслуженные награды')}</h3>
    <ul>{honors.map(honor => {
      if (honor.kind === 'arena') {
        return <li key={honor.event} data-testid={`living5-honor-arena-${honor.event}`}>
          <Medal size={18} aria-hidden="true" />
          <div><strong>{ARENA_NAMES[ru ? 'ru' : 'en'][honor.event]}</strong><small>{t('Arena medal', 'Медаль Арены')}</small></div>
        </li>;
      }
      return <li key={honor.name} data-testid={`living5-honor-club-${honor.index}`}>
        <Trophy size={18} aria-hidden="true" />
        <div><strong>{venueName(honor.name, ru)}</strong><small>{t('Club title', 'Титул клуба')}</small>
          <StoryLink state={state} ru={ru} chapter={titleChapter(state, honor.index)} onOpen={onOpen}
            testId={`living5-story-title-${honor.index}`} />
        </div>
      </li>;
    })}</ul>
    {arenaJournal && <StoryLink state={state} ru={ru} chapter={arenaEpilogueChapter(state)} onOpen={onOpen}
      testId="living5-story-arena-epilogue" />}
  </section>;
}
