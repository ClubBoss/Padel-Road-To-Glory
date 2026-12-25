import { faceArt } from '../careerWorld/careerArt';
import { deltaChapterCount, type DeltaState } from '../w19/deltaEngine';
import { completePortraitsEnabled, COMPLETE_NORA_PORTRAIT, elenaPortrait } from '../waveX2/completePortraits';
import { partnerPortrait } from '../waveX2/PlaytestKit';
import { getUniverseStory } from '../livingUniverse/universeStory';

/**
 * The clubhouse noticeboard of The Unfinished Final, read from earned Journal chapters only.
 * Every line below is lifted from the approved living-story chapter text (EN/RU); nothing here
 * adds canon, unlocks a chapter, or reads anything but the chapter count the Journal already shows.
 */
export type PinId = 'name' | 'photo' | 'nora' | 'invite' | 'sofia' | 'notes' | 'lucas' | 'letter' | 'result' | 'mateo';
export type PinKind = 'paper' | 'photo' | 'invite' | 'person';
export interface Face { name: string; src?: string }
export interface BoardPin {
  id: PinId;
  kind: PinKind;
  chapter: number;
  title: string;
  line: string;
  speaker?: string;
  faces: Face[];
  signed?: { marco: boolean; elena: boolean };
  blank?: 'score' | 'never-played' | 'page';
  latest: boolean;
}
export interface ClubBoardView { pins: BoardPin[]; chapters: number; next?: string }

const MARCO = faceArt('Marco', '/assets/grand-art/marco.webp');
const HELENA = faceArt('Helena', '/assets/grand-art/helena.webp');
// Same milestone names as the Journal (storyModel), for the chapter that comes next.
const NEXT = [
  ['First win', 'Первая победа'], ['Club title', 'Титул клуба'], ['Regional title', 'Региональный титул'],
  ['Masters title', 'Титул мастеров'], ['Arena title', 'Титул Арены'], ['Three Arena cups', 'Три кубка Арены'],
] as const;

export function clubBoard(state: DeltaState, ru: boolean): ClubBoardView {
  const count = deltaChapterCount(state);
  const t = (en: string, russian: string) => ru ? russian : en;
  const has = (chapter: number) => chapter < count;
  const elena: Face = { name: t('Elena', 'Елена'), src: elenaPortrait() };
  const marco: Face = { name: t('Marco', 'Марко'), src: MARCO };
  const helena: Face = { name: t('Helena', 'Хелена'), src: HELENA };
  const pins: Omit<BoardPin, 'latest'>[] = [];

  pins.push({ id: 'name', kind: 'paper', chapter: 0, faces: [elena], speaker: elena.name,
    title: t('Your name on the board', 'Твоё имя на доске'),
    line: t('“Not a printing error. Let’s get you through a set first.”', '«Не опечатка. Сначала сыграем сет».') });

  if (has(6)) pins.push({ id: 'photo', kind: 'paper', chapter: 6, faces: [], blank: 'page', speaker: elena.name,
    title: t('A blank page', 'Чистая страница'),
    line: t('Elena replaces the photo with a blank page for future matches.', 'Елена меняет фото на чистую страницу для будущих матчей.') });
  else if (has(4)) pins.push({ id: 'photo', kind: 'photo', chapter: 4, faces: [elena, marco], blank: 'never-played',
    title: t('The old doubles photo', 'Старое фото пары'),
    line: t('That blank score was a final they never played, not a loss.', 'Пустой счёт — несостоявшийся финал, а не поражение.') });
  else if (has(1)) pins.push({ id: 'photo', kind: 'photo', chapter: 1, faces: [elena, marco], blank: 'score',
    title: t('The old doubles photo', 'Старое фото пары'),
    line: t('Elena used to play with Marco. The final score is still blank.', 'Елена играла с Марко. Клетка финального счёта всё ещё пустует.') });
  else pins.push({ id: 'photo', kind: 'photo', chapter: 0, faces: [], blank: 'score',
    title: t('An old doubles photo', 'Старое фото пары'),
    line: t('The final score box is blank.', 'Клетка финального счёта пустует.') });

  if (has(1)) pins.push({ id: 'nora', kind: 'person', chapter: 1, speaker: t('Nora', 'Нора'),
    faces: [{ name: t('Nora', 'Нора'), ...(completePortraitsEnabled() ? { src: COMPLETE_NORA_PORTRAIT } : {}) }],
    title: t('Nora', 'Нора'),
    line: t('“Elena used to play with Marco. Ask why there’s only one signature.”', '«Елена играла с Марко. Спроси, почему подпись только одна».') });

  if (has(2)) {
    const both = has(5);
    pins.push({ id: 'invite', kind: 'invite', chapter: both ? 5 : 2, faces: [], signed: { marco: true, elena: both },
      title: t('Invitation to the final', 'Приглашение на финал'),
      line: both ? t('At the board, Elena and Marco both sign the old invitation.', 'У доски Елена и Марко вместе подписывают старое приглашение.')
        : t('Marco signed the invitation to the final. Elena didn’t.', 'Марко подписал приглашение на финал. Елена — нет.') });
    pins.push({ id: 'sofia', kind: 'person', chapter: 2, faces: [{ name: t('Sofia', 'София'), src: partnerPortrait('partner_sofia', true) }],
      speaker: t('Sofia', 'София'), title: t('Sofia’s trial set', 'Пробный сет Софии'),
      line: t('“I return everything except borrowed lunchboxes.”', '«Возвращаю всё, кроме одолженных контейнеров с обедом».') });
  }
  if (has(3)) {
    pins.push({ id: 'notes', kind: 'paper', chapter: 3, faces: [elena], speaker: elena.name,
      title: t('The old match notes', 'Старые записи матча'),
      line: t('“A whole notebook of tactics, and not one sensible conversation.”', '«Целая тетрадь тактики и ни одного нормального разговора».') });
    pins.push({ id: 'lucas', kind: 'person', chapter: 3, faces: [{ name: t('Lucas', 'Лукас'), src: partnerPortrait('partner_lucas', true) }],
      title: t('Lucas finds the notes', 'Лукас находит записи'),
      line: t('Elena hid a sore wrist; Marco called for attacks. Neither asked.', 'Елена скрывала боль в запястье. Марко звал в атаку. Никто не спросил другого.') });
  }
  if (has(4)) pins.push({ id: 'letter', kind: 'paper', chapter: 4, faces: [marco, helena], speaker: elena.name,
    title: t('A note from Marco', 'Записка от Марко'),
    line: t('He withdrew because Elena couldn’t play safely. “Play your final, not ours.”', 'Он снялся, когда Елена не могла играть без риска. «Сыграй свой финал, не наш».') });
  if (has(5)) pins.push({ id: 'result', kind: 'paper', chapter: 5, faces: [marco, helena],
    title: t('Your result on the new board', 'Твой результат на новой доске'),
    line: t('Marco and Helena congratulate your pair.', 'Марко и Хелена поздравляют вашу пару.') });
  if (has(6)) pins.push({ id: 'mateo', kind: 'person', chapter: 6, faces: [{ name: t('Mateo', 'Матео'), src: partnerPortrait('partner_mateo', true) }],
    title: t('Mateo', 'Матео'),
    line: t('Mateo suggests a smash contest; Sofia says the winner buys tea.', 'Матео предлагает конкурс смэшей, София говорит: «Победитель покупает чай».') });

  const top = Math.max(...pins.map(p => p.chapter));
  return {
    chapters: count,
    pins: pins.map(p => ({ ...p, latest: count > 1 && p.chapter === top })),
    next: NEXT[count - 1]?.[ru ? 1 : 0],
  };
}

/** The board voice that belongs to an earned title chapter, for the title moment. */
export function chapterVoice(state: DeltaState, chapter: number | undefined, ru: boolean): BoardPin | undefined {
  if (chapter === undefined) return undefined;
  const pins = clubBoard(state, ru).pins;
  const order: PinId[] = ['sofia', 'lucas', 'letter', 'result', 'mateo', 'invite', 'notes'];
  return order.map(id => pins.find(p => p.id === id && p.chapter === chapter)).find(Boolean);
}

// Same school mentors the school practice panel already shows (Elena at Tide, then Sofia, Lucas, Marco).
const MENTORS = [
  { en: 'Elena', ru: 'Елена', src: () => elenaPortrait() },
  { en: 'Sofia', ru: 'София', src: () => partnerPortrait('partner_sofia', true) },
  { en: 'Lucas', ru: 'Лукас', src: () => partnerPortrait('partner_lucas', true) },
  { en: 'Marco', ru: 'Марко', src: () => MARCO },
] as const;
const SCHOOLS = ['tide', 'slipstream', 'kiln', 'bedrock'] as const;

/** The mentor of a club's school with that school's approved philosophy line. */
export function clubMentor(index: number, ru: boolean): { face: Face; school: string; creed: string } | undefined {
  const mentor = MENTORS[index];
  const school = getUniverseStory(ru ? 'ru' : 'en').schools.find(s => s.id === SCHOOLS[index]);
  if (!mentor || !school) return undefined;
  return { face: { name: ru ? mentor.ru : mentor.en, src: mentor.src() }, school: school.name, creed: school.philosophy };
}
