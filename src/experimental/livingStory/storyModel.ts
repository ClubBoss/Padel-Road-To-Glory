import { CHAPTERS } from '../v10f/story';
import { deltaChapterCount, postCrownOrdinaryLivePair, type DeltaArenaEvent, type DeltaState } from '../w19/deltaEngine';
import type { NextMatch } from '../waveX2/waveX2Model';
import { FRONTIERS } from '../w181/idleBattlerEngine';

export interface LivingStoryResult {
  won: boolean;
  champion?: boolean;
  arenaEvent?: DeltaArenaEvent;
  rival: string;
}

// V10.F's authored “Unfinished Final”, edited only for length and current venue
// names. The club alias in legacy text is not a second destination or an unlock.
const bodies = [
  [
    'You want your own name on the board. Elena pins it beside an old doubles photo with a blank final score. “Not a printing error,” she says. “Let’s get you through a set first.”',
    'Ты хочешь увидеть своё имя на доске клуба. Елена прикрепляет его рядом со старым фото пары, где пустует клетка финального счёта. «Не опечатка, — говорит она. — Сначала сыграем сет».',
  ],
  [
    'Your first win earns you a place at the club. Nora notices the photo. “Elena used to play with Marco. Ask why there’s only one signature.” Inez and Dani still hold the club title.',
    'Первая победа даёт тебе место в клубе. Нора замечает фото: «Елена играла с Марко. Спроси, почему подпись только одна». Титул клуба всё ещё у Инес и Дани.',
  ],
  [
    'The club title opens the regional circuit. Sofia offers a trial set: “I return everything except borrowed lunchboxes.” An archivist recognizes the photo: Marco signed the invitation to the final. Elena didn’t.',
    'Титул клуба открывает региональный этап. София предлагает пробный сет: «Возвращаю всё, кроме одолженных контейнеров с обедом». Архивариус узнаёт снимок: Марко подписал приглашение на финал. Елена — нет.',
  ],
  [
    'At the Coastal Masters, Lucas finds the old match notes. Elena hid a sore wrist; Marco called for attacks. Neither asked. “A whole notebook of tactics,” Elena says, “and not one sensible conversation.”',
    'У Прибрежных мастеров Лукас находит старые записи. Елена скрывала боль в запястье. Марко звал в атаку. Никто не спросил другого. «Целая тетрадь тактики, — говорит Елена, — и ни одного нормального разговора».',
  ],
  [
    'Marco, now paired with Helena, sends a note. He withdrew because Elena couldn’t play safely. That blank score was a final they never played, not a loss. “Play your final, not ours,” says Elena.',
    'Марко, теперь в паре с Хеленой, присылает записку. Он снялся, когда Елена не могла играть без риска. Пустой счёт — несостоявшийся финал, а не поражение. «Сыграй свой финал, не наш», — говорит Елена.',
  ],
  [
    'You won the Arena title. Marco and Helena congratulate your pair. At the board, Elena and Marco both sign the old invitation. Your result goes on the new board. Three Arena cups await.',
    'Ты завоевал титул Арены. Марко и Хелена поздравляют вашу пару, а у доски Елена и Марко вместе подписывают старое приглашение. Твой результат — на новой доске. Впереди три кубка Арены.',
  ],
  [
    'All three cups are yours. Elena replaces the photo with a blank page for future matches. Mateo suggests a smash contest; Sofia says the winner buys tea. The next tour is yours to choose.',
    'Все три кубка твои. Елена меняет фото на чистую страницу для будущих матчей. Матео предлагает конкурс смэшей, София говорит: «Победитель покупает чай». Какой тур сыграть дальше, решаешь ты.',
  ],
] as const;

export interface StoryEntry {
  id: number;
  title: string;
  text: string;
  milestone: string;
}
const milestones = [
  ['Club noticeboard', 'Доска клуба'],
  ['First win', 'Первая победа'],
  ['Club title', 'Титул клуба'],
  ['Regional title', 'Региональный титул'],
  ['Masters title', 'Титул мастеров'],
  ['Arena title', 'Титул Арены'],
  ['Three Arena cups', 'Три кубка Арены'],
] as const;
/**
 * INT-05 opt-in only: two sentences the length edit dropped from the approved V10.F
 * chapters, restored with current venue names. They characterize the first rivals the
 * player meets and resolve the second "Elena" on the Coastal Masters roster. No new canon.
 */
const restored: Readonly<Record<number, readonly [string, string]>> = {
  1: [
    'Your first win earns you a place at the club. Mia and Leo congratulate you, then argue about whose turn it is to sweep. Nora notices the photo. “Elena used to play with Marco. Ask why there’s only one signature.” Inez and Dani still hold the club title.',
    'Первая победа даёт тебе место в клубе. Миа и Лео поздравляют тебя и спорят, чья очередь подметать корт. Нора замечает фото: «Елена играла с Марко. Спроси, почему подпись только одна». Титул клуба всё ещё у Инес и Дани.',
  ],
  3: [
    'At the Coastal Masters, Lucas finds the old match notes. Elena hid a sore wrist; Marco called for attacks. Neither asked. “A whole notebook of tactics,” Elena says, “and not one sensible conversation.” The other Elena on the Coastal Masters roster is her namesake.',
    'У Прибрежных мастеров Лукас находит старые записи. Елена скрывала боль в запястье. Марко звал в атаку. Никто не спросил другого. «Целая тетрадь тактики, — говорит Елена, — и ни одного нормального разговора». Другая Елена в составе Прибрежных мастеров — её тёзка.',
  ],
};
export function livingStory(state: DeltaState, ru: boolean, restoredCanon = false): StoryEntry[] {
  const localized = ru ? 1 : 0;
  return CHAPTERS.slice(0, deltaChapterCount(state)).map((chapter, id) => ({
    id,
    title: ru ? chapter.ruTitle : chapter.title,
    text: (restoredCanon ? restored[id] ?? bodies[id] : bodies[id])![localized],
    milestone: milestones[id]![localized],
  }));
}

/** Matchday still offers Quick by default after Crown. Only its admitted
 * ordinary Live alternative can replace the Journal's otherwise gated goal. */
export function postCrownJournalRival(state: DeltaState, intent: NextMatch | null | undefined): string | undefined {
  if (state.draft || !intent?.postCrownOrdinaryLive || intent.live || intent.champion || intent.arenaEvent || intent.elite ||
      intent.ordinaryName !== intent.rivalName || !postCrownOrdinaryLivePair(state, intent.rivalName)) return;
  return intent.rivalName;
}

/** We can attribute a chapter to a settled first win or the champion just
 * cleared. Later Arena wins cannot prove when the third medal first arrived;
 * let the Journal and Home discover that update rather than overclaim. */
export function isStoryResult(state: DeltaState, result?: LivingStoryResult): boolean {
  if (!result?.won || state.draft || !state.matchSeq || result.arenaEvent) return false;
  if (result.champion) return state.cleared > 0 &&
    FRONTIERS[state.cleared - 1]?.champion.name === result.rival;
  return state.wins === 1 && state.cleared === 0;
}
