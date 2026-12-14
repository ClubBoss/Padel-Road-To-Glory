import { useState } from 'react';
import { BookOpen, ChevronRight } from 'lucide-react';

/** An optional adaptation of the first Journal chapter. No story state is written. */
export function StoryOpening({ ru }: { ru: boolean }) {
  const [beat, setBeat] = useState<number>();
  const t = (en: string, russian: string) => ru ? russian : en;
  if (beat === undefined) return (
    <button type="button" className="story-opening-entry" data-testid="story-opening" onClick={() => setBeat(0)}>
      <BookOpen size={18} aria-hidden="true"/> {t('Watch the opening', 'Смотреть вступление')}
    </button>
  );
  return (
    <section className="story-opening" aria-label={t('Opening', 'Вступление')}>
      <div className="story-opening-frame">
        <svg viewBox="0 0 280 124" aria-hidden="true">
          <path fill="#584033" d="M0 0H280V124H0Z"/>
          <path fill="#9d7651" d="M8 8H272V116H8Z"/>
          <g transform="translate(32 13) rotate(-5 48 48)">
            <path fill="#f4dfad" d="M0 0H96V96H0Z"/>
            <path fill="#42696b" d="M7 7H89V75H7Z"/>
            <path fill="#778a76" d="M7 57H89V75H7Z"/>
            <path stroke="#bed1ae" fill="none" d="M21 51H71L84 74H10ZM14 66H79M46 51V75"/>
            <circle cx="36" cy="31" r="8" fill="#be906b"/>
            <circle cx="61" cy="31" r="8" fill="#b2886b"/>
            <path fill="#203b47" d="M24 58V51Q36 33 48 51V58ZM50 58V51Q61 33 73 51V58Z"/>
            <circle cx="47" cy="4" r="3" fill="#a04d37"/>
          </g>
          <g transform="translate(145 26) rotate(3 50 36)">
            <path fill="#ebcb96" d="M0 0H97V72H0Z"/>
            <path stroke="#775d43" fill="none" d="M10 13H86M10 21H66M10 34H86V57H10ZM66 34V57"/>
            {beat === 1 && <path stroke="#fbe296" strokeWidth="3" fill="none" d="M65 33H87V58H65Z"/>}
            <circle cx="49" cy="3" r="3" fill="#9f5342"/>
          </g>
        </svg>
      </div>
      <div aria-live="polite" className="story-opening-line">
        <small>{t('Club noticeboard', 'Доска клуба')} · {beat + 1}/2</small>
        <strong>{beat === 0 ? t('Elena pins your name beside an old doubles photo.', 'Елена прикрепляет твоё имя рядом со старым фото пары.') : t('“Not a printing error,” says Elena. “Let’s get you through a set first.”', '«Не опечатка, — говорит Елена. — Сначала сыграем сет».')}</strong>
      </div>
      <div className="story-opening-actions">
        {beat === 0 && <button type="button" onClick={() => setBeat(1)}>{t('Next', 'Дальше')} <ChevronRight size={14} aria-hidden="true"/></button>}
        <button type="button" onClick={() => setBeat(undefined)}>{beat === 0 ? t('Skip', 'Пропустить') : t('Back to journal', 'В дневник')}</button>
      </div>
    </section>
  );
}
