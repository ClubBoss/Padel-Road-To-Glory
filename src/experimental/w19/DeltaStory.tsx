import type { ReactNode } from 'react';
import { V6WorldArt } from './visual/V6WorldArt';
import { MasterclassAthlete } from './visual/MasterclassAthlete';

type Chapter = Readonly<{
  title: string; ruTitle: string; text: string; ruText: string; next: string; ruNext: string;
}>;

// Original chapter illustration on a shared 320 x 112 grid. No external art.
function ChapterScene({ index }: { index: number }) {
  const arena = index >= 4;
  return <svg data-testid="delta-chapter-scene" aria-hidden="true" viewBox="0 0 320 112" className="block w-full h-auto rounded-sm" shapeRendering="crispEdges">
    <rect width="320" height="112" fill="#202d39"/>
    <rect width="320" height="74" fill={arena ? '#33485a' : '#52625f'}/>
    <path d="M0 0h320v7H0zM0 72h320v5H0zM4 7h6v65H4zM310 7h6v65h-6z" fill="#26333c"/>
    <path d="M14 8h114v61H14zM136 8h170v61H136z" fill="#263f50"/>
    <path d="M18 12h106v53H18zM140 12h162v53H140z" fill={arena ? '#668797' : '#7e9290'}/>
    <path d="M18 42h106v23H18zM140 42h162v23H140z" fill="#456768"/>
    <path d="M18 58l24-25 22 12 25-20 35 30v10H18zM140 57l36-17 20 7 35-23 29 15 42-14v40H140z" fill="#36525b"/>
    <path d="M67 12h3v53h-3zM218 12h3v53h-3zM18 38h106v2H18zM140 38h162v2H140z" fill="#c2b497" opacity=".65"/>
    <path d="M0 78h320v34H0z" fill="#6d5446"/>
    <path d="M0 88h320v2H0zM0 102h320v2H0zM32 78h2v10h-2zM214 90h2v12h-2z" fill="#3e3b3c"/>
    <path d="M144 78h118l30 34H108z" fill="#d6ae73" opacity=".23"/>
    <path d="M21 76h94v7H21zM26 83h5v22h-5zM104 83h5v22h-5z" fill="#332b33"/>
    <path d="M18 70h100v8H18zM23 72h90v2H23z" fill="#b88c64"/>
    {index === 0 ? <g transform="translate(39 59)">
      <path d="M0 9h27v6H0zM5 5h17v4H5zM9 2h9v3H9z" fill="#334951"/>
      <path d="M12 12l19-18 3 3-19 18z" fill="#c5a37d"/>
      <ellipse cx="37" cy="-8" rx="8" ry="11" transform="rotate(34 37 -8)" fill="#cfad75" stroke="#28333a" strokeWidth="2"/>
      <path d="M33 -13l7 8m-9-4l8 8m-3-16l-3 14" stroke="#536e72" strokeWidth="1.2"/>
    </g> : <g transform="translate(42 44)">
      <rect width="39" height="28" fill="#312e36"/><rect x="3" y="3" width="33" height="22" fill="#d1ad7c"/>
      <rect x="6" y="6" width="27" height="16" fill="#536f72"/>
      <path d="M9 19v-7h4V8h5v4h3v7zm14 0v-7h3V9h4v10z" fill="#dbb58a"/>
    </g>}
    {index >= 3 && <g transform="translate(269 65)">
      <rect x="-8" width="40" height="7" fill="#b88c64"/>
      {[0,1,2].map(i=><g key={i} transform={'translate('+i*11+' -15)'} fill="#d8bc7a"><path d="M0 0h8v5h2v4H6v3H4V9H-2V5h2zM1 12h6v3H1z"/></g>)}
    </g>}
    <ellipse cx="150" cy="103" rx="24" ry="4" fill="#282d33" opacity=".65"/>
    <ellipse cx="231" cy="103" rx="24" ry="4" fill="#282d33" opacity=".65"/>
    <g transform="translate(150 101) scale(1.65)"><MasterclassAthlete athlete="elena" pose="wave"/></g>
    <g transform="translate(231 101) scale(1.65)"><MasterclassAthlete athlete="hero" pose="idle"/></g>
    <path d="M0 110h320v2H0z" fill="#c69a65"/>
  </svg>;
}

export function DeltaStory({ chapters, seen, russian, active, onRead, openingAction, requested = false, compact = false }: {
  chapters: readonly Chapter[];
  seen: number;
  russian: boolean;
  active: boolean;
  onRead: () => void;
  openingAction?: ReactNode;
  compact?: boolean;
  requested?: boolean;
}) {
  const index = chapters.length - 1;
  const chapter = chapters[index];
  if (!chapter) return null;
  const unread = seen < chapters.length;
  const expanded = unread || requested;
  const t = (en: string, ru: string) => russian ? ru : en;
  const narrative = t(chapter.text, chapter.ruText);
  const quoteStart = narrative.search(/[“«"]/);
  const narration = quoteStart >= 0 ? narrative.slice(0, quoteStart).trim() : narrative;
  const dialogue = quoteStart >= 0 ? narrative.slice(quoteStart) : '';
  if (compact) return (
    <section data-testid="delta-story" className="masterclass-story rounded-lg p-2" aria-label={t('Career story','История карьеры')}>
      {expanded && <details open={requested || undefined}>
        <summary className="min-h-[44px] cursor-pointer py-2 text-sm font-bold text-[#f4c87a]">
          {t(chapter.title,chapter.ruTitle)}
        </summary>
        <p className="mb-2 text-sm leading-relaxed text-[#fff0d8]">{narrative}</p>
        <button type="button" data-testid="delta-story-read" className="min-h-[44px] rounded-lg padel-control px-3 text-sm font-bold"
          disabled={!active} onClick={onRead}>{t('Continue / skip','Продолжить или пропустить')}</button>
      </details>}
      {chapters.length > Number(expanded) && <details>
        <summary className="min-h-[44px] cursor-pointer py-2 text-sm font-bold">{t('Career journal','Дневник карьеры')}</summary>
        {chapters.slice(0,chapters.length-Number(expanded)).map(entry=><details key={entry.title} className="px-2">
          <summary className="min-h-[44px] cursor-pointer py-2 text-sm text-[#f4c87a]">{t(entry.title,entry.ruTitle)}</summary>
          <p className="pb-2 text-sm leading-relaxed">{t(entry.text,entry.ruText)}</p>
        </details>)}
      </details>}
    </section>
  );
  return (
    <section data-testid="delta-story" aria-label={t('Career story', 'История карьеры')}
      className="masterclass-story rounded-lg p-2 flex flex-col gap-2">
      {expanded && (index === 0 ? <V6WorldArt kind="opening" data-testid="delta-chapter-scene" className="block w-full aspect-[16/9] rounded-sm" /> : <ChapterScene index={index}/>)}
      <div className="flex items-start gap-3">
        <div role="img" aria-label={t('Coach Elena', 'Тренер Елена')} className="masterclass-story-portrait h-14 w-14 shrink-0 overflow-hidden">
          <V6WorldArt kind="elena" className="h-full w-full" />
        </div>
        <div className="min-w-0">
          <p className="text-xs font-semibold text-[#f4c87a]">{t('Coach Elena', 'Тренер Елена')} · {t('Chapter', 'Глава')} {index + 1}</p>
          <h3 className="font-bold leading-tight text-[#fff0d8]">{t(chapter.title, chapter.ruTitle)}</h3>
          {expanded && <p className="mt-1 text-sm leading-relaxed text-[#f5e9d7]">{narration}</p>}
        </div>
      </div>
      {expanded && dialogue && <p className="masterclass-story-dialogue px-3 py-3 text-sm leading-relaxed text-[#fff0d8]" data-testid="delta-story-dialogue">{dialogue}</p>}
      {openingAction && <div className="flex flex-col gap-1" data-testid="delta-opening-action">{openingAction}</div>}
      {expanded && <button type="button" data-testid="delta-story-read" disabled={!active}
        className={'min-h-[44px] rounded-md px-3 text-sm font-bold disabled:opacity-45 ' + (openingAction ? 'border border-[#e2bd80]/50 text-[#f4c87a]' : 'bg-[#e2bd80] text-[#1d2a33]')}
        onClick={onRead}>{t('Continue / skip', 'Продолжить или пропустить')}</button>}
      {chapters.length > Number(expanded) && <details className="border-t border-[#e8a449]/25 pt-1">
        <summary className="min-h-[44px] flex items-center cursor-pointer text-sm font-semibold text-[#fff0d8]">{t('Career journal', 'Дневник карьеры')}</summary>
        <ol className="flex flex-col gap-3 pb-1">
          {chapters.slice(0, chapters.length - Number(expanded)).map((entry, i) => (
            <li key={entry.title} className="text-sm leading-relaxed text-[#f5e9d7]">
              <strong className="block text-[#f4c87a]">{i + 1}. {t(entry.title, entry.ruTitle)}</strong>
              {t(entry.text, entry.ruText)}
            </li>
          ))}
        </ol>
      </details>}
    </section>
  );
}
