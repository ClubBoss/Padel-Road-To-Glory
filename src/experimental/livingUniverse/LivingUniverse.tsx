import { useId, useLayoutEffect, useRef, useState, type MouseEvent } from 'react';
import { BookOpen, ChevronDown } from 'lucide-react';
import { SchoolLandmarkCard, UniverseArt } from './UniverseArt';
import { getUniverseStory } from './universeStory';
import { getUniverseSport } from './universeSport';
import type { deriveUniverseContext } from './universeContext';
import './livingUniverse.css';

type UniverseContext = ReturnType<typeof deriveUniverseContext>;
type Prepare = { label: string; rivalName?: string; run: (keyboard: boolean) => void };

export function livingUniverseEnabled(path: string, query: URLSearchParams, available: boolean) {
  return available && path === '/playtest' && query.getAll('universe4').length === 1 && query.get('universe4') === '1';
}

export function LivingUniverse({ ru, context, onJournal, prepare, clubhouse = false, initialMode = 'school', journalSchoolRequest = 0 }: {
  clubhouse?: boolean;
  journalSchoolRequest?: number;
  initialMode?: 'school' | 'story';
  ru: boolean;
  context: UniverseContext;
  onJournal?: (chapterId: number, opener: HTMLButtonElement) => void;
  prepare?: (schoolId: string) => Prepare | undefined;
}) {
  const t = (en: string, localized: string) => ru ? localized : en;
  const language = ru ? 'ru' : 'en';
  const story = getUniverseStory(language);
  const [mode, setMode] = useState<'school' | 'story'>(initialMode);
  const [schoolId, setSchool] = useState<string>();
  const [sceneId, setScene] = useState<string>();
  const [comparisonId, setComparison] = useState<string>();
  const [witnessId, setWitness] = useState<string>();
  const school = story.schools.find(item => item.id === (schoolId ?? context.schoolId)) ?? story.schools[0]!;
  const scene = story.scenes.find(item => item.id === (sceneId ?? context.sceneId)) ?? story.scenes[0]!;
  const witness = story.schools.find(item => item.id === (witnessId ?? school.id)) ?? school;
  const sport = getUniverseSport(school.id, language);
  const progress = context.schoolProgress.find(item => item.id === school.id);
  const status = {
    current: t('Current school', 'Текущая школа'),
    completed: t('Completed school', 'Школа пройдена'),
    preview: t('School preview', 'Превью школы'),
  };
  const statusForLabel = {
    current: t('current', 'текущая'),
    completed: t('completed', 'пройдена'),
    preview: t('preview', 'превью'),
  };
  const prep = mode === 'school' && (!clubhouse || (progress && progress.status !== 'preview')) ? prepare?.(school.id) : undefined;
  const fieldNote = clubhouse && progress?.status === 'current' && prep;
  const currentSchool = context.schoolProgress.find(item => item.id === context.schoolId && item.status === 'current');
  const currentSchoolName = story.schools.find(item => item.id === currentSchool?.id)?.name;
  const comparisonHome = story.schools.find(item => item.id === context.schoolId);
  const alternatives = story.schools.filter(item => item.id !== context.schoolId);
  const comparisonOther = alternatives.find(item => item.id === comparisonId) ?? alternatives[0];
  const comparison = comparisonHome && comparisonOther ? [comparisonHome, comparisonOther] : [];
  const alternativeStage = context.schoolProgress.find(item => item.id === comparisonOther?.id);
  // A comparison can lead to the alternate school's existing activity only
  // when that school is already reached and it isn't the open field note above.
  const alternatePreparation = clubhouse && mode === 'school' && currentSchool && comparisonOther && alternativeStage?.status === 'completed' &&
    comparisonOther.id !== school.id ? prepare?.(comparisonOther.id) : undefined;
  const schoolDisclosure = useRef<HTMLDetailsElement>(null);
  const summary = useRef<HTMLElement>(null);
  const handledJournalRequest = useRef(0);
  const schoolHeading = useRef<HTMLHeadingElement>(null);
  const handoffFocus = useRef(false);
  useLayoutEffect(() => {
    if (mode !== 'school' || !handoffFocus.current) return;
    handoffFocus.current = false;
    schoolHeading.current?.focus();
  }, [mode]);
  useLayoutEffect(() => {
    if (!journalSchoolRequest) { handledJournalRequest.current = 0; return; }
    if (handledJournalRequest.current === journalSchoolRequest || !currentSchool) return;
    handledJournalRequest.current = journalSchoolRequest;
    setMode('school');
    setSchool(currentSchool.id);
    if (schoolDisclosure.current) schoolDisclosure.current.open = true;
    const frame = requestAnimationFrame(() => schoolHeading.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [journalSchoolRequest, currentSchool?.id]);
  const sceneTitle = useId();
  const sceneArt = <div data-testid="universe-art"><UniverseArt schoolId={scene.schoolId} sceneId={scene.id} /></div>;
  const chapter = context.journal;
  const open = (event: MouseEvent<HTMLButtonElement>) => {
    if (chapter.canOpen) onJournal?.(chapter.chapterId, event.currentTarget);
  };
  return (
    <details ref={schoolDisclosure} className="universe" data-testid="living-universe">
      <summary ref={summary} data-testid="universe-toggle">
        <BookOpen size={21} aria-hidden="true" />
        <span><strong>{t('Four Legacies', 'Четыре наследия')}</strong><small>{story.title}</small></span>
        <ChevronDown className="universe-chevron" size={18} aria-hidden="true" />
      </summary>
      <div className="universe-body">
        <div className="universe-modes" role="group" aria-label={t('Four Legacies sections', 'Разделы «Четырёх наследий»')}>
          <button type="button" data-testid="universe-mode-school" aria-pressed={mode === 'school'} onClick={() => setMode('school')}>{t('Schools', 'Школы')}</button>
          <button type="button" data-testid="universe-mode-story" aria-pressed={mode === 'story'} onClick={() => setMode('story')}>{t('Story', 'История')}</button>
        </div>
        {mode === 'school' && <section className="universe-school universe-mode-panel" data-school={school.id} aria-label={t('Explore the four schools', 'Четыре школы')}>
          <div className={'universe-choices' + (clubhouse ? ' universe-place-choices' : '')} role="group"
            data-testid={clubhouse ? 'universe-places' : undefined} aria-label={t('School illustrations', 'Иллюстрации школ')}>
            {story.schools.map(item => {
              const stage = clubhouse ? context.schoolProgress.find(progressItem => progressItem.id === item.id)?.status : undefined;
              return <button key={item.id} type="button" aria-pressed={school.id === item.id}
                aria-label={stage ? item.name + ', ' + statusForLabel[stage] : undefined}
                data-testid={'universe-school-' + item.id} onClick={() => setSchool(item.id)}>
                  {clubhouse && <SchoolLandmarkCard school={item.id} />}
                  {clubhouse ? <span>{item.name}</span> : item.name}
                  {stage && <small>{stage === 'completed' ? t('Completed', 'Пройдена')
                    : stage === 'current' ? t('Here now', 'Вы здесь') : t('Preview', 'Превью')}</small>}
                </button>;
            })}
          </div>
          <div data-testid="universe-school-art">
            <UniverseArt schoolId={school.id} />
            {clubhouse && <p className="universe-place-caption" data-testid="universe-place-caption">{school.artDirection}</p>}
          </div>
          <div className="universe-copy" aria-live="polite">
            {clubhouse && progress ? <small className="universe-note" data-testid="universe-school-status">{status[progress.status]}</small>
              : school.id === context.schoolId && <small className="universe-note">{t('Suggested for this stage of your career', 'Предложение для текущего этапа карьеры')}</small>}
            <p className="universe-kicker">{sport.heading}</p>
            <h3 ref={schoolHeading} tabIndex={-1}>{school.name}</h3>
            <p>{school.philosophy}</p>
            {clubhouse && progress?.status === 'preview' && progress.prerequisite &&
              <p data-testid="universe-school-prerequisite">{t(
                `Earn the ${progress.prerequisite} title to reach this school.`,
                `Чтобы дойти до этой школы, нужен титул: ${progress.prerequisite}.`,
              )}</p>}
            <p>{sport.tip}</p>
            {fieldNote ? <aside className="universe-practice universe-field-note" aria-label={t('School field note', 'Запись школы')} data-testid="universe-field-note">
              <div>
                <small>{t('School field note', 'Запись школы')}</small>
                <strong>{fieldNote.rivalName
                  ? t(`Before facing ${fieldNote.rivalName}`, `Перед матчем: ${fieldNote.rivalName}`)
                  : t('Prepare your technique', 'Подготовка приёма')}</strong>
              </div>
              {context.sceneId === 'testimony' && <blockquote>{school.witness}</blockquote>}
              <span>{sport.supportedChoice}</span>
              <span>{sport.courtCue}</span>
              <button type="button" data-testid="universe-prepare" onClick={event => fieldNote.run(event.detail === 0)}>{fieldNote.label}</button>
            </aside> : <div className="universe-practice">
              <strong>{clubhouse && !prep ? t('Court note · no Live setup here', 'Заметка о корте · нет подготовки к Live')
                : t('Before the next set', 'Перед следующим сетом')}</strong>
              {(!clubhouse || prep) && <span>{sport.supportedChoice}</span>}
              <span>{sport.courtCue}</span>
              {prep && <button type="button" data-testid="universe-prepare" onClick={event => prep.run(event.detail === 0)}>{prep.label}</button>}
            </div>}
          </div>
          {clubhouse && comparison.length === 2 && <details className="universe-school-comparison" data-testid="universe-school-comparison">
            <summary>{t('How would another school play it?', 'Как сыграла бы другая школа?')}</summary>
            <p>{t('A deep return keeps your pair back. You have time to reset. What do you look for next?',
              'Глубокий приём оставил вашу пару сзади. Есть время восстановить позицию. На что обратить внимание дальше?')}</p>
            <div className="universe-choices" role="group" aria-label={t('Compare with another school', 'Сравнить с другой школой')}>
              {alternatives.map(alternative => <button key={alternative.id} type="button"
                aria-pressed={comparisonOther?.id === alternative.id}
                onClick={() => setComparison(alternative.id)}>{alternative.name}</button>)}
            </div>
            <div className="universe-school-pair" aria-live="polite">
              {comparison.map(item => {
                const stage = context.schoolProgress.find(entry => entry.id === item.id)?.status ?? 'preview';
                const observation = getUniverseSport(item.id, language);
                return <figure key={item.id} data-school={item.id}>
                  <UniverseArt schoolId={item.id} />
                  <figcaption>
                    <small>{status[stage]}</small>
                    <strong>{item.name}</strong>
                    <span>{item.philosophy}</span>
                    {context.sceneId === 'testimony' && <blockquote>{item.witness}</blockquote>}
                    <span>{observation.courtCue}</span>
                  </figcaption>
                </figure>;
              })}
            </div>
            {alternatePreparation && comparisonOther && <div className="universe-practice">
              <strong>{t('A different approach for this stage', 'Другой подход на этом этапе')} · {comparisonOther.name}</strong>
              <span>{getUniverseSport(comparisonOther.id, language).supportedChoice}</span>
              <button type="button" data-testid="universe-comparison-prepare"
                onClick={event => alternatePreparation.run(event.detail === 0)}>{alternatePreparation.label}</button>
            </div>}
            <p>{t('These are ways to read a rally, not bonuses or new unlocks.',
              'Это разные взгляды на розыгрыш, а не бонусы или новые возможности.')}</p>
          </details>}
          {clubhouse && onJournal && chapter.canOpen && <div className="universe-current universe-current-brief">
            <button type="button" data-testid="universe-school-earned" onClick={open}>
              {t('Journal', 'Дневник')} · {chapter.title}
            </button>
          </div>}
        </section>}
        {mode === 'story' && <div className="universe-mode-panel">
        <section className="universe-scenes" aria-label={t('Illustrated story prototype', 'Иллюстрированный прототип истории')}>
          <header><p className="universe-kicker">{context.preview.label}</p><h3>{story.title}</h3><p>{story.subtitle}</p></header>
          <div className="universe-choices universe-scene-choices" role="group" aria-label={t('Illustrated scenes', 'Иллюстрированные сцены')}>
            {story.scenes.map((item, step) => <button key={item.id} type="button" aria-pressed={scene.id === item.id}
              data-testid={'universe-scene-' + item.id} onClick={() => setScene(item.id)}>
              {step + 1}. {item.previewOnly ? t('Later concept', 'Поздний концепт') : item.title}
            </button>)}
          </div>
          {clubhouse && sceneArt}
          <article data-testid="universe-scene" data-preview-only={scene.previewOnly} aria-labelledby={sceneTitle}>
            {!clubhouse && sceneArt}
            <div className="universe-copy" aria-live="polite">
              {scene.previewOnly && <p className="universe-label">{t('Concept only · no milestone earned', 'Только концепт · не достижение')}</p>}
              {scene.previewOnly && <p>{context.preview.explanation}</p>}
              <h4 id={sceneTitle}>{scene.title}</h4>
              <p>{scene.caption}</p>
              {scene.id === 'testimony' && <div className="universe-witness">
                <strong>{t('Compare possible recollections', 'Сравните версии')}</strong>
                <div className="universe-choices" role="group" aria-label={t('School recollections', 'Версии школ')}>
                  {story.schools.map(item => <button key={item.id} type="button" aria-pressed={witness.id === item.id}
                    data-testid={'universe-witness-' + item.id} onClick={() => setWitness(item.id)}>{item.name}</button>)}
                </div>
                <p data-testid="universe-witness-copy">{witness.name}: {witness.witness}</p>
              </div>}
            </div>
          </article>
        </section>
        <section className="universe-current universe-current-brief" aria-label={t('Actual career', 'Текущая карьера')}>
          <p className="universe-kicker">{t('Your actual Journal', 'Ваш игровой дневник')}</p>
          <strong>{chapter.title}</strong>
          <p>{chapter.explanation}</p>
          {onJournal && chapter.canOpen && <button type="button" data-testid="universe-earned" onClick={open}>
            {t('Open available chapter', 'Открыть доступную главу')}
          </button>}
          {clubhouse && onJournal && chapter.canOpen && currentSchool && currentSchoolName &&
            <button type="button" data-testid="universe-current-school" onClick={() => {
              handoffFocus.current = true;
              setSchool(currentSchool.id);
              setMode('school');
            }}>{t(`Explore current school · ${currentSchoolName}`, `К текущей школе · ${currentSchoolName}`)}</button>}
        </section>
        </div>}
        {clubhouse && <button type="button" data-testid="universe-close-exploration" onClick={() => {
          // Declining the preparation route leaves the selected school/scene
          // intact for this visit. It never spends or starts anything.
          if (schoolDisclosure.current) schoolDisclosure.current.open = false;
          summary.current?.focus();
        }}>{t('Close exploration', 'Закрыть обзор')}</button>}
      </div>
    </details>
  );
}
