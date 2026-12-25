import { useId, useLayoutEffect, useRef, useState } from 'react';
import { ChevronRight } from 'lucide-react';

/** The noticeboard with the old photo; `1` moves the blank score to the front, `score` writes it in. */
export function OpeningBoard({ beat, score }: { beat: number; score?: string }) {
  const token = useId();
  return (
    <svg viewBox="0 0 320 162" aria-hidden="true">
      <defs>
        <linearGradient id={token + '-board'} x2="1" y2="1">
          <stop stopColor="#b6854d"/><stop offset=".62" stopColor="#735039"/><stop offset="1" stopColor="#3f2b2d"/>
        </linearGradient>
        <linearGradient id={token + '-photo'} x2=".7" y2="1">
          <stop stopColor="#edf1b7"/><stop offset="1" stopColor="#557671"/>
        </linearGradient>
      </defs>
      <path fill="#372831" d="M0 0H320V162H0Z"/>
      <path fill={'url(#' + token + '-board)'} d="M8 8H312V154H8Z"/>
      <path stroke="#dbab75" strokeOpacity=".21" d="M10 26h298M12 43h293M12 71h293M12 94h293M12 127h293M12 144h293"/>
      <path fill="#e5bc82" fillOpacity=".18" d="M8 8H248L143 154H8Z"/>
      {beat === 1 && <path fill="#201f25" fillOpacity=".42" d="M8 8H312V154H8Z"/>}
      <g transform={beat === 0 ? 'translate(36 21) rotate(-7 64 60)' : 'translate(23 28) rotate(-9 64 60)'}>
        <path fill="#392822" opacity=".62" d="M4 6H126V120H4Z"/>
        <path fill="#ead4a8" d="M0 0H122V114H0Z"/>
        <path fill={'url(#' + token + '-photo)'} d="M7 8H115V95H7Z"/>
        <path fill="#4b7773" d="M7 58H115V95H7Z"/>
        <path stroke="#cde0b9" fill="none" d="M20 51H101L112 91H9ZM13 76H107M60 51V93M7 60H115"/>
        <path stroke="#4e6964" fill="none" d="M16 60V40L107 33V60M27 42V61M97 35V61M17 47L106 43"/>
        <path fill="#e6dbab" opacity=".48" d="M8 8h107v4H8zM14 13h42l-27 30H14z"/>
        <path fill="#344751" opacity=".4" d="M11 89l20-17 15 3 9 14zm61 0 8-15 16-2 16 17z"/>
        <path fill="#dbbb89" d="M39 34a7 7 0 1 1 14 0 7 7 0 1 1-14 0M66 32a7 7 0 1 1 14 0 7 7 0 1 1-14 0"/>
        <path fill="#244552" d="M34 69l3-16 8-10 8 2 7 12 1 12z"/>
        <path fill="#835844" d="M60 68l4-17 9-10 9 3 9 15 1 9z"/>
        <path stroke="#283e46" strokeWidth="2" d="M37 55L27 63M87 57l10 5"/>
        <path stroke="#e6c997" strokeWidth="2" d="M46 31l4 1m23-3 4 1"/>
        <path stroke="#bbc4a6" strokeWidth="1.6" d="M44 48l5 5 6-2m16-3 5 5 7-2"/>
        <path fill="#b2936f" d="M9 101h43v2H9zm0 4h28v2H9zm85 0h18v2H94z"/>
        <ellipse fill="none" stroke="#d6cb9d" strokeWidth="2" cx="99" cy="57" rx="4" ry="6"/>
        <circle cx="58" cy="4" r="4" fill="#9c473e"/><circle cx="57" cy="3" r="1" fill="#ffd2ad"/>
      </g>
      <g transform={beat === 0 ? 'translate(183 42) rotate(6 50 38)' : 'translate(155 29) scale(1.28) rotate(3 50 38)'}>
        <path fill="#35252a" opacity=".6" d="M3 5H107V83H3Z"/>
        <path fill="#e7c390" d="M0 0H105V80H0Z"/>
        <path fill="#b38c66" d="M0 77l105-2v5H0Z"/>
        <path stroke="#8b694b" strokeWidth="2" fill="none" d="M11 17H86M11 24H68"/>
        <path stroke="#8b694b" fill="none" d="M11 35H89V62H11ZM66 35V62"/>
        <path stroke="#9c7253" opacity=".59" strokeWidth="1.5" d="M15 43h12m-12 8h21m-21 6h18m8-14h12m-12 8h15m-15 6h9"/>
        {beat === 1 && <g data-testid="floors-opening-clue" aria-hidden="true">
          <path fill="#fff0a9" opacity=".53" d="M67 36h21v25H67z"/>
          <path stroke="#fff1b4" strokeWidth="2" fill="none" d="M66 35H89V62H66Z"/>
          {score ? <text x="77.5" y="53" textAnchor="middle" fontSize="13" fontWeight="800" fill="#3a2418" transform="rotate(-6 77 50)">{score}</text>
            : <path stroke="#ad8254" strokeWidth=".75" strokeDasharray="1.2 1.6" fill="none" d="M70 56h14"/>}
          <path stroke="#d6a15d" strokeWidth="2" fill="none" d="M91 36h4v6m-4 20h4v-6"/>
        </g>}
        <circle cx="49" cy="4" r="4" fill="#9f5342"/><circle cx="48" cy="3" r="1" fill="#ffd2ad"/>
      </g>
    </svg>
  );
}

/** An optional adaptation of the first Journal chapter. No story state is written. */
export function StoryOpening({ ru, onClose }: { ru: boolean; onClose: () => void }) {
  const [beat, setBeat] = useState(0);
  const heading = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => { heading.current?.focus(); }, [beat]);
  const t = (en: string, russian: string) => ru ? russian : en;
  return (
    <section className="story-opening" aria-label={t('Opening', 'Вступление')}>
      <div className="story-opening-frame">
        <OpeningBoard beat={beat} />
      </div>
      <div ref={heading} tabIndex={-1} className="story-opening-line">
        <small>{t('Club noticeboard', 'Доска клуба')} · {beat + 1}/2</small>
        <strong>{beat === 0 ? t('Elena pins your name beside an old doubles photo.', 'Елена прикрепляет твоё имя рядом со старым фото пары.') : t('“Not a printing error,” says Elena. “Let’s get you through a set first.”', '«Не опечатка, — говорит Елена. — Сначала сыграем сет».')}</strong>
      </div>
      <div className="story-opening-actions">
        {beat === 0 && <button type="button" onClick={() => setBeat(1)}>{t('Next', 'Дальше')} <ChevronRight size={14} aria-hidden="true"/></button>}
        <button type="button" onClick={onClose}>{beat === 0 ? t('Skip', 'Пропустить') : t('Back to journal', 'В дневник')}</button>
      </div>
    </section>
  );
}
