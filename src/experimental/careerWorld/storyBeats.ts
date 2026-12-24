import type { Pair } from './lessons';

/**
 * The seven approved chapters of “Unfinished Final”, cut into one line at a time. Every word is the approved chapter text;
 * storyBeats.test.ts joins the lines back together and compares them with it.
 */
export type Who = 'elena' | 'nora' | 'mia' | 'leo' | 'sofia' | 'lucas' | 'marco' | 'helena' | 'mateo';
/** An object the line is about: the noticeboard with the photo, its blank score, or the invitation as far as it is signed. */
export type Prop = 'board' | 'score' | 'invitation' | 'signed';
export type Beat = Readonly<{ who: readonly Who[]; prop?: Prop; text: Pair }>;
export const NAMES: Readonly<Record<Who, Pair>> = { elena: ['Elena', 'Елена'], nora: ['Nora', 'Нора'], mia: ['Mia', 'Миа'], leo: ['Leo', 'Лео'], sofia: ['Sofia', 'София'], lucas: ['Lucas', 'Лукас'], marco: ['Marco', 'Марко'], helena: ['Helena', 'Хелена'], mateo: ['Mateo', 'Матео'] };
/** Which club each chapter stands in, and who greets the player on its card. */
export const CHAPTER_CLUB = [0, 0, 1, 2, 3, 3, 3] as const;
export const CHAPTER_FACE: readonly Who[] = ['elena', 'nora', 'sofia', 'lucas', 'marco', 'elena', 'mateo'];

export const BEATS: readonly (readonly Beat[])[] = [
  [
    { who: ['elena'], prop: 'board', text: ['You want your own name on the board. Elena pins it beside an old doubles photo with a blank final score.', 'Ты хочешь увидеть своё имя на доске клуба. Елена прикрепляет его рядом со старым фото пары, где пустует клетка финального счёта.'] },
    { who: ['elena'], prop: 'score', text: ['“Not a printing error,” she says. “Let’s get you through a set first.”', '«Не опечатка, — говорит она. — Сначала сыграем сет».'] },
  ],
  [
    { who: ['mia', 'leo'], text: ['Your first win earns you a place at the club. Mia and Leo congratulate you, then argue about whose turn it is to sweep.', 'Первая победа даёт тебе место в клубе. Миа и Лео поздравляют тебя и спорят, чья очередь подметать корт.'] },
    { who: ['nora'], prop: 'board', text: ['Nora notices the photo. “Elena used to play with Marco. Ask why there’s only one signature.”', 'Нора замечает фото: «Елена играла с Марко. Спроси, почему подпись только одна».'] },
    { who: ['nora'], text: ['Inez and Dani still hold the club title.', 'Титул клуба всё ещё у Инес и Дани.'] },
  ],
  [
    { who: ['sofia'], text: ['The club title opens the regional circuit. Sofia offers a trial set: “I return everything except borrowed lunchboxes.”', 'Титул клуба открывает региональный этап. София предлагает пробный сет: «Возвращаю всё, кроме одолженных контейнеров с обедом».'] },
    { who: [], prop: 'invitation', text: ['An archivist recognizes the photo: Marco signed the invitation to the final. Elena didn’t.', 'Архивариус узнаёт снимок: Марко подписал приглашение на финал. Елена — нет.'] },
  ],
  [
    { who: ['lucas'], text: ['At the Coastal Masters, Lucas finds the old match notes. Elena hid a sore wrist; Marco called for attacks. Neither asked.', 'У Прибрежных мастеров Лукас находит старые записи. Елена скрывала боль в запястье. Марко звал в атаку. Никто не спросил другого.'] },
    { who: ['elena'], text: ['“A whole notebook of tactics,” Elena says, “and not one sensible conversation.”', '«Целая тетрадь тактики, — говорит Елена, — и ни одного нормального разговора».'] },
    { who: ['lucas'], text: ['The other Elena on the Coastal Masters roster is her namesake.', 'Другая Елена в составе Прибрежных мастеров — её тёзка.'] },
  ],
  [
    { who: ['marco', 'helena'], prop: 'invitation', text: ['Marco, now paired with Helena, sends a note. He withdrew because Elena couldn’t play safely.', 'Марко, теперь в паре с Хеленой, присылает записку. Он снялся, когда Елена не могла играть без риска.'] },
    { who: ['elena'], prop: 'score', text: ['That blank score was a final they never played, not a loss. “Play your final, not ours,” says Elena.', 'Пустой счёт — несостоявшийся финал, а не поражение. «Сыграй свой финал, не наш», — говорит Елена.'] },
  ],
  [
    { who: ['marco', 'helena'], text: ['You won the Arena title.', 'Ты завоевал титул Арены.'] },
    { who: ['elena', 'marco'], prop: 'signed', text: ['Marco and Helena congratulate your pair. At the board, Elena and Marco both sign the old invitation.', 'Марко и Хелена поздравляют вашу пару, а у доски Елена и Марко вместе подписывают старое приглашение.'] },
    { who: ['elena'], text: ['Your result goes on the new board. Three Arena cups await.', 'Твой результат — на новой доске. Впереди три кубка Арены.'] },
  ],
  [
    { who: ['elena'], text: ['All three cups are yours. Elena replaces the photo with a blank page for future matches.', 'Все три кубка твои. Елена меняет фото на чистую страницу для будущих матчей.'] },
    { who: ['mateo', 'sofia'], text: ['Mateo suggests a smash contest; Sofia says the winner buys tea.', 'Матео предлагает конкурс смэшей, София говорит: «Победитель покупает чай».'] },
    { who: ['sofia'], text: ['The next tour is yours to choose.', 'Какой тур сыграть дальше, решаешь ты.'] },
  ],
];
