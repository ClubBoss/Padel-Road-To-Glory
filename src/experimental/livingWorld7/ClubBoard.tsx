import { useState } from 'react';
import { Check, Lock, Minus, Sparkles } from 'lucide-react';
import type { DeltaState } from '../w19/deltaEngine';
import { CareerArtImg } from '../duetVisualExcellence/CareerArtImg';
import { StoryLink } from '../livingCareerV05/LivingCareerExtras';
import type { T } from '../waveX2/waveX2Model';
import { chapterVoice, clubBoard, clubMentor, type BoardPin, type Face } from './boardModel';
import './clubBoard.css';

type OpenChapter = (chapter: number, opener: HTMLButtonElement) => void;

function FaceImg({ face, size }: { face: Face; size: number }) {
  const initial = <span className="lw-face-initial" style={{ width: size, height: size }}>{face.name.slice(0, 1)}</span>;
  return face.src
    ? <CareerArtImg src={face.src} alt="" width={size} height={size} className="lw-face" loading="lazy" decoding="async" fallback={initial} />
    : initial;
}

function PinFront({ pin, t }: { pin: BoardPin; t: T }) {
  if (pin.kind === 'invite') return (
    <span className="lw-sign" aria-hidden="true">
      <span data-on>{t('Marco', 'Марко')} <Check size={11} /></span>
      <span data-on={pin.signed?.elena || undefined}>{t('Elena', 'Елена')} {pin.signed?.elena ? <Check size={11} /> : <Minus size={11} />}</span>
    </span>
  );
  if (pin.blank === 'page') return <span className="lw-page" aria-hidden="true" />;
  if (pin.kind === 'photo') return (
    <span className="lw-photo" aria-hidden="true">
      {pin.faces.length ? pin.faces.map(f => <FaceImg key={f.name} face={f} size={34} />)
        : <><span className="lw-silhouette" /><span className="lw-silhouette" /></>}
      <span className="lw-score" data-kind={pin.blank}>– : –</span>
    </span>
  );
  return <span className="lw-pin-faces" aria-hidden="true">{pin.faces.slice(0, 2).map(f => <FaceImg key={f.name} face={f} size={34} />)}</span>;
}

/** The Forgotten Champion as a place: the clubhouse board changes as the career earns each Journal chapter. */
export function ClubBoard({ state, ru, t, onOpenChapter, entryHook = false }: {
  state: DeltaState; ru: boolean; t: T; onOpenChapter?: OpenChapter; entryHook?: boolean;
}) {
  const board = clubBoard(state, ru);
  const [open, setOpen] = useState(false);
  const [chosen, setChosen] = useState<string>();
  const pin = board.pins.find(p => p.id === chosen);
  const entryNora = entryHook ? board.pins.find(p => p.id === 'nora') : undefined;
  const entryFace = entryNora?.faces[0];
  return (
    <section className="x2-card lw-board" data-testid="lw-board" aria-label={t('Clubhouse board', 'Доска клуба')}>
      <header className="lw-board-head">
        {open && <p className="x2-eyebrow">{t('The Unfinished Final', 'Несостоявшийся финал')}</p>}
        <h3 className="x2-h3">{t('Clubhouse board', 'Доска клуба')}</h3>
        {entryHook && <div className="lw-board-entry" data-testid="lw-board-entry">
          {entryFace && <span aria-hidden="true"><FaceImg face={entryFace} size={44} /></span>}
          <div>
            <p>{entryNora
              ? <><strong>{entryNora.title}</strong> · {t('Why is there only one signature?', 'Почему подпись только одна?')}</>
              : t('The final score box is blank.', 'Клетка финального счёта пустует.')}</p>
            <StoryLink state={state} ru={ru} chapter={entryNora?.chapter ?? 0}
              onOpen={onOpenChapter} testId="lw-board-entry-journal" />
          </div>
        </div>}
        <button type="button" className="living5-link" aria-expanded={open} data-testid="lw-board-open"
          onClick={() => { setChosen(undefined); setOpen(!open); }}>
          <span>{open ? t('Close board', 'Закрыть доску') : t('Explore board', 'Посмотреть доску')}</span>
        </button>
      </header>
      {open && <><ul className="lw-board-grid">
        {board.pins.map(p => (
          <li key={p.id} data-kind={p.kind} data-pin={p.id} data-latest={p.latest || undefined}>
            <button type="button" className="lw-pin" aria-pressed={chosen === p.id} data-testid={`lw-pin-${p.id}`}
              onClick={() => setChosen(chosen === p.id ? undefined : p.id)}>
              <PinFront pin={p} t={t} />
              <span className="lw-pin-title">{p.title}</span>
              {p.latest && <span className="lw-pin-new"><Sparkles size={10} aria-hidden="true" /> {t('New', 'Новое')}</span>}
            </button>
          </li>
        ))}
        {board.next && <li data-kind="next" data-testid="lw-pin-next">
          <div className="lw-pin lw-pin-next">
            <Lock size={16} aria-hidden="true" />
            <span className="lw-pin-title">{t('Next pin', 'Следующая запись')}</span>
            <small>{board.next}</small>
          </div>
        </li>}
      </ul>
      {pin && <div className="lw-board-detail" data-testid="lw-board-detail" aria-live="polite">
        {pin.faces.length > 0 && <span className="lw-detail-faces" aria-hidden="true">{pin.faces.map(f => <FaceImg key={f.name} face={f} size={52} />)}</span>}
        <div className="lw-detail-copy">
          <strong>{pin.title}</strong>
          <p>{pin.line}</p>
          {pin.speaker && <small>{pin.speaker}</small>}
          {pin.chapter > 0 && <StoryLink state={state} ru={ru} chapter={pin.chapter} onOpen={onOpenChapter} testId="lw-board-story" />}
        </div>
      </div>}</>}
    </section>
  );
}

/** One canon voice for an earned title chapter, shown inside the title moment. */
export function ChapterVoice({ state, chapter, ru }: { state: DeltaState; chapter?: number; ru: boolean }) {
  const [open, setOpen] = useState(false);
  const voice = chapterVoice(state, chapter, ru);
  if (!voice) return null;
  return (
    <div>
      <button type="button" className="living5-link" aria-expanded={open} data-testid="lw-moment-voice-open" onClick={() => setOpen(!open)}>
        <span>{open ? (ru ? 'Скрыть реплику' : 'Hide story note') : (ru ? 'Показать реплику' : 'Read story note')}</span>
      </button>
      {open && <div className="lw-voice" data-testid="lw-moment-voice">
      <span className="lw-detail-faces" aria-hidden="true">{voice.faces.slice(0, 2).map(f => <FaceImg key={f.name} face={f} size={48} />)}</span>
      <p><strong>{voice.title}</strong><span>{voice.line}</span></p>
      </div>}
    </div>
  );
}

/** The school mentor who sets the tone at a club the player has reached. */
export function ClubMentor({ index, ru }: { index: number; ru: boolean }) {
  const mentor = clubMentor(index, ru);
  if (!mentor) return null;
  return (
    <div className="lw-mentor" data-testid={`lw-mentor-${index}`}>
      <FaceImg face={mentor.face} size={44} />
      <p>
        <small>{ru ? `Наставник школы ${mentor.school}` : `${mentor.school} school mentor`}</small>
        <strong>{mentor.face.name}</strong>
        <span>{mentor.creed}</span>
      </p>
    </div>
  );
}
