import { MasterclassAthlete } from './visual/MasterclassAthlete';

type Chapter = Readonly<{
  title: string; ruTitle: string; text: string; ruText: string; next: string; ruNext: string;
}>;

export function DeltaStory({ chapters, seen, russian, active, onRead }: {
  chapters: readonly Chapter[];
  seen: number;
  russian: boolean;
  active: boolean;
  onRead: () => void;
}) {
  const chapter = chapters[Math.min(seen, chapters.length - 1)];
  if (!chapter) return null;
  const unread = seen < chapters.length;
  const t = (en: string, ru: string) => russian ? ru : en;
  const narrative = t(chapter.text, chapter.ruText);
  const quoteStart = narrative.search(/[“«]/);
  const narration = quoteStart >= 0 ? narrative.slice(0, quoteStart).trim() : narrative;
  const dialogue = quoteStart >= 0 ? narrative.slice(quoteStart) : '';
  return (
    <section data-testid="delta-story" aria-label={t('Career story', 'История карьеры')}
      className="masterclass-story rounded-lg p-3 flex flex-col gap-3">
      <div className="flex items-start gap-3">
        <svg role="img" aria-label={t('Coach Elena', 'Тренер Елена')} viewBox="-16 -49 32 33" className="masterclass-story-portrait h-20 w-20 shrink-0">
          <path d="M-16 -49h32v33h-32z" fill="#405d63"/>
          <path d="M-15 -46h30v2h-30zM-13 -41h1v17h-1zM12 -41h1v17h-1z" fill="#90a499" opacity=".65"/>
          <MasterclassAthlete athlete="elena" pose="wave"/>
        </svg>
        <div className="min-w-0">
          <p className="text-xs font-semibold text-[#f4c87a]">{t('Coach Elena', 'Тренер Елена')} · {t('Chapter', 'Глава')} {Math.min(seen + 1, chapters.length)}</p>
          <h3 className="font-bold leading-tight text-[#fff0d8]">{t(chapter.title, chapter.ruTitle)}</h3>
          {unread && <p className="mt-1 text-sm leading-relaxed text-[#f5e9d7]">{narration}</p>}
        </div>
      </div>
      {unread && dialogue && <p className="masterclass-story-dialogue px-3 py-3 text-sm leading-relaxed text-[#fff0d8]" data-testid="delta-story-dialogue">{dialogue}</p>}
      <div aria-hidden="true" className="flex gap-1">
        {chapters.map((entry, i) => <span key={entry.title} className="masterclass-story-beat h-1 flex-1" style={{ background: i < seen ? '#80b9a2' : i === seen ? '#e5be7b' : '#52606a' }}/>)}
      </div>
      {unread && chapters.length - seen > 1 && <p className="text-xs text-[#f4c87a]">{chapters.length-seen} {t('unread chapters','непрочитанных глав')}</p>}
      {unread && <button type="button" data-testid="delta-story-read" disabled={!active}
        className="min-h-[44px] rounded-md bg-[#e2bd80] px-3 text-sm font-bold text-[#1d2a33] disabled:opacity-45"
        onClick={onRead}>{t('Continue / skip', 'Продолжить / пропустить')}</button>}
      <p className="text-xs text-[#f4c87a]"><strong>{t('Current chapter goal','Цель текущего этапа')}: </strong>{t(chapters[chapters.length - 1]!.next, chapters[chapters.length - 1]!.ruNext)}</p>
      <details className="border-t border-[#e8a449]/25 pt-1">
        <summary className="min-h-[44px] flex items-center cursor-pointer text-sm font-semibold text-[#fff0d8]">{t('Career journal', 'Дневник карьеры')} · {chapters.length}</summary>
        <ol className="flex flex-col gap-3 pb-1">
          {chapters.slice(0, Math.min(seen, chapters.length)).map((entry, i) => (
            <li key={entry.title} className="text-sm leading-relaxed text-[#f5e9d7]">
              <strong className="block text-[#f4c87a]">{i + 1}. {t(entry.title, entry.ruTitle)}</strong>
              {t(entry.text, entry.ruText)}
            </li>
          ))}
        </ol>
      </details>
    </section>
  );
}
