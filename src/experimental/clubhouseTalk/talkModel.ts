import { ordinaryRoster } from '../liveSettlement/threePairRoster';
import { PARTNERS_CATALOG } from '../../content/catalogs/gameCatalog';
import { getPartnerGrowth } from '../../core/progression/partnerGrowth';
import type { MatchPlan } from '../../core/match/rallyTrace';
import type { LiveMatchRecord } from '../liveSettlement/record';
import { clubMentor } from '../livingWorld7/boardModel';
import { careerChronicle } from '../livingWorld7/careerChronicle';
import { recordedSets, type SchoolId, type SetRecord } from '../livingWorld7/worldModel';
import { CLUBS } from '../v10d/career';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { DELTA_ARENA_EVENTS, deltaChapterCount, deltaFrontier, deltaTourUnlocked, type DeltaArenaEvent, type DeltaState } from '../w19/deltaEngine';
import { PARTNER_RANK_NAMES } from '../waveX2/careerLegacy';
import { PLAN_LABELS } from '../waveX2/LivingPlans';
import { opponentResponseCopy } from '../livePractice/sportingAgency';
import { russianCount } from '../w19/playerFeedback';
import type { SetExperience } from './setExperience';
import { partnerPortrait } from '../waveX2/PlaytestKit';
import { ARENA_NAMES, livingArenaAvailable, styleTail, venueName } from '../waveX2/waveX2Model';

/**
 * Clubhouse talk: short, voluntary conversations drawn only from facts the
 * career already saved (recorded head-to-heads, the latest committed set, pair
 * history, the reached club and its school). Nothing here grants, unlocks,
 * changes chemistry, records a match or decides eligibility. A reply can only
 * point at an existing, separately checked route (rematch preparation, a
 * Matchday plan, the partner roster or the school's own practice).
 */
export type TalkKind = 'rival' | 'teammate' | 'mentor' | 'challenger' | 'nemesis' | 'waiting' | 'legends';
export type TalkAction =
  | { kind: 'rematch'; rival: string }
  | { kind: 'plan'; plan: MatchPlan }
  | { kind: 'matchday' }
  | { kind: 'partners' }
  | { kind: 'school'; school: SchoolId }
  | { kind: 'cup'; event: DeltaArenaEvent }
  | { kind: 'tours' }
  | { kind: 'counter'; rival: string; plan: MatchPlan };
export interface TalkReply { id: 'a' | 'b'; label: string; answer: string; by: string; action?: TalkAction }
export interface TalkSpeaker { name: string; role: string; src?: string; pair: boolean }
export interface TalkMoment {
  /** Changes whenever the underlying facts change, so an answered talk never repeats. */
  id: string;
  kind: TalkKind;
  speaker: TalkSpeaker;
  situation: string;
  line: string;
  replies: readonly [TalkReply, TalkReply];
  /** A factual line from the verified latest Live set, when this talk is about it. */
  recorded?: string;
}

type Tr = (en: string, ru: string) => string;
const SCHOOLS: readonly SchoolId[] = ['tide', 'slipstream', 'kiln', 'bedrock'];
const PARTNER_IDS = ['partner_mateo', 'partner_sofia', 'partner_lucas'] as const;
type PartnerId = typeof PARTNER_IDS[number];

/** What a pair is known for, from its canonical style label. */
const STYLE_PHRASE: Record<string, readonly [string, string]> = {
  'Club Regulars': ['steady club rallies', 'ровных клубных розыгрышей'],
  'Glass Retrievers': ['balls back off the glass', 'мячей из-за стекла'],
  'Power Finishers': ['overheads', 'смэшей'],
  'Net Pressers': ['pressure at the net', 'давления у сетки'],
  'Lob Tacticians': ['lobs', 'свечей'],
  'Net Tacticians': ['net tactics', 'тактики у сетки'],
  'All-Court Tempo': ['tempo', 'темпа'],
  'Wall Specialists': ['wall play', 'игры от стенок'],
  'Counter-Punchers': ['counters', 'контратак'],
  'Arena Strikers': ['first strikes', 'первых ударов'],
  'Precision Veterans': ['precision', 'точности'],
  'Complete Masters': ['complete padel', 'полной игры'],
};

interface Pair { name: string; style: string; club: number; champion: boolean }
const PAIRS: readonly Pair[] = FRONTIERS.flatMap((club, index) => [
  ...ordinaryRoster(index, true).map(pair => ({ name: pair.name, style: pair.style, club: index, champion: false })),
  { name: club.champion.name, style: club.champion.style, club: index, champion: true },
]);
const pairOf = (name: string) => PAIRS.find(pair => pair.name === name);

function phrase(pair: Pair, ru: boolean) {
  const tail = pair.style.split('·').pop()!.trim();
  return STYLE_PHRASE[tail]?.[ru ? 1 : 0] ?? (styleTail(pair.style, ru) ?? '').toLowerCase();
}

function rivalSpeaker(pair: Pair, ru: boolean): TalkSpeaker {
  return { name: pair.name, role: `${venueName(FRONTIERS[pair.club]!.name, ru)} · ${styleTail(pair.style, ru) ?? ''}`, pair: true };
}

const firstName = (id: string) => PARTNERS_CATALOG[id]?.name.split(' ')[0] ?? id;
const firstNameRu: Record<PartnerId, string> = { partner_mateo: 'Матео', partner_sofia: 'София', partner_lucas: 'Лукас' };
const partnerName = (id: PartnerId, ru: boolean) => ru ? firstNameRu[id] : firstName(id);
const isPartner = (id: string): id is PartnerId => (PARTNER_IDS as readonly string[]).includes(id);

function rivalryStage(rec: SetRecord, won: boolean) {
  if (rec.played === 1) return won ? 'first-win' : 'first-loss';
  if (won && rec.won === 1) return 'breakthrough';
  if (rec.won === rec.lost) return 'level';
  if (won) return rec.won - rec.lost >= 2 ? 'edge' : 'ahead';
  if (rec.won > rec.lost) return 'slip';
  return rec.lost - rec.won >= 3 ? 'grudge' : 'trail';
}

type Noun = readonly [string, string, string, string, string];
const NOUNS = {
  lobs: ['lob', 'lobs', 'свеча', 'свечи', 'свечей'],
  glassReturns: ['ball off the glass', 'balls off the glass', 'мяч от стекла', 'мяча от стекла', 'мячей от стекла'],
  smashes: ['smash', 'smashes', 'смэш', 'смэша', 'смэшей'],
  frontCorners: ['short corner', 'short corners', 'короткий угол', 'коротких угла', 'коротких углов'],
  winners: ['winner', 'winners', 'виннер', 'виннера', 'виннеров'],
} as const satisfies Record<string, Noun>;
type Signature = keyof typeof NOUNS;
const SIGNATURE: Record<string, Signature> = {
  'Club Regulars': 'winners', 'Glass Retrievers': 'glassReturns', 'Power Finishers': 'smashes', 'Net Pressers': 'frontCorners',
  'Lob Tacticians': 'lobs', 'Net Tacticians': 'frontCorners', 'All-Court Tempo': 'winners', 'Wall Specialists': 'glassReturns',
  'Counter-Punchers': 'glassReturns', 'Arena Strikers': 'smashes', 'Precision Veterans': 'lobs', 'Complete Masters': 'winners',
};
const count = (n: number, noun: Noun, ru: boolean) => ru ? `${n} ${russianCount(n, noun[2], noun[3], noun[4])}` : `${n} ${n === 1 ? noun[0] : noun[1]}`;

/** What this pair actually did most in the verified set: its own style first, else its busiest habit. */
function signature(pair: Pair, exp: SetExperience, ru: boolean) {
  const far = exp.readout.far;
  const own = SIGNATURE[pair.style.split('·').pop()!.trim()] ?? 'winners';
  const key = far[own] >= 2 ? own : (Object.keys(NOUNS) as Signature[]).reduce((a, b) => far[b] > far[a] ? b : a, own);
  return { key, n: far[key], text: count(far[key], NOUNS[key], ru) };
}

/** The latest committed ordinary set against a pair, told by that pair. */
function rivalMoment(state: DeltaState, career: string, latest: { rival: string; won: boolean; score: string }, t: Tr, ru: boolean, exp?: SetExperience): TalkMoment | undefined {
  const pair = pairOf(latest.rival);
  const rec = recordedSets(state, latest.rival);
  if (!pair || pair.champion || !rec) return;
  const s = phrase(pair, ru);
  const { won: w, lost: l } = rec;
  const stage = rivalryStage(rec, latest.won);
  const result = latest.won ? t(`You won ${latest.score}`, `Победа ${latest.score}`) : t(`You lost ${latest.score}`, `Поражение ${latest.score}`);
  const record = t(`recorded sets ${w}–${l}`, `учтённые сеты ${w}–${l}`);
  const by = pair.name;
  const rematch: TalkAction = { kind: 'rematch', rival: pair.name };
  const lines: Record<ReturnType<typeof rivalryStage>, { situation: string; line: string; a: [string, string]; b: [string, string] }> = {
    'first-win': { situation: t(`First set against ${pair.name}. ${result}.`, `Первый сет против ${pair.name}. ${result}.`),
      line: t(`“One set to you. Next time we bring more ${s}.”`, `«Сет ваш. В следующий раз будет больше ${s}».`),
      a: [t('Bring it', 'Жду'), t('“Then we’ll see who adjusts first.”', '«Тогда посмотрим, кто перестроится первым».')],
      b: [t('Good set, both of you', 'Хороший сет, вы оба'), t('“Good set. Enjoy it while it lasts.”', '«Хороший сет. Наслаждайся, пока можешь».')] },
    'first-loss': { situation: t(`First set against ${pair.name}. ${result}.`, `Первый сет против ${pair.name}. ${result}.`),
      line: t(`“Welcome to ${venueName(FRONTIERS[pair.club]!.name, false)}. You’ll see a lot more ${s}.”`,
        `«Добро пожаловать. Здесь будет ещё много ${s}».`),
      a: [t('I’ll be ready next time', 'В следующий раз буду готов'), t('“Everyone says that after their first set with us.”', '«Все так говорят после первого сета с нами».')],
      b: [t('You played well', 'Вы хорошо сыграли'), t('“We did. You’ll get your chances.”', '«Да. Твои шансы ещё будут».')] },
    breakthrough: { situation: t(`Your first recorded win over ${pair.name}, after ${l} lost. ${result}.`, `Первая учтённая победа над ${pair.name} после ${l} поражений. ${result}.`),
      line: t(`“Fine. One. We still lead ${l}–${w}.”`, `«Ладно, одна. Мы всё ещё ведём ${l}–${w}».`),
      a: [t('That’s the first of many', 'Это только первая'), t('“We’ll see. Come back and prove it.”', '«Посмотрим. Возвращайся и докажи».')],
      b: [t('Took me long enough', 'Долго же я шёл к этому'), t('“It did. We noticed.”', '«Долго. Мы заметили».')] },
    level: { situation: t(`${result}. All square with ${pair.name}: ${record}.`, `${result}. С ${pair.name} поровну: ${record}.`),
      line: t(`“${w}–${l}. The next one decides who does the talking.”`, `«${w}–${l}. Следующий сет решит, кому говорить».`),
      a: [t('Then let’s play it', 'Тогда сыграем'), t('“Name the court.”', '«Выбирай корт».')],
      b: [t('Let’s enjoy the rivalry', 'Хорошее соперничество'), t('“It is. Don’t get comfortable.”', '«Хорошее. Только не расслабляйся».')] },
    ahead: { situation: t(`${result}. You lead ${pair.name}: ${record}.`, `${result}. Вы ведёте против ${pair.name}: ${record}.`),
      line: t(`“Ahead by one. That’s not a lead, that’s a rumour.”`, `«Плюс один. Это не преимущество, а слух».`),
      a: [t('Then I’ll make it two', 'Тогда будет плюс два'), t('“Try.”', '«Попробуй».')],
      b: [t('It was close', 'Было близко'), t('“It was. Next time it goes our way.”', '«Было. В следующий раз — наш».')] },
    edge: { situation: t(`${result}. You lead ${pair.name}: ${record}.`, `${result}. Вы ведёте против ${pair.name}: ${record}.`),
      line: t(`“${w}–${l}. You’ve figured out our ${s}. We’re working on it.”`, `«${w}–${l}. Ты разобрался в нашей игре. Мы работаем над этим».`),
      a: [t('Keep working', 'Работайте'), t('“We will. You won’t recognise us.”', '«Будем. Ты нас не узнаешь».')],
      b: [t('You made me work for it', 'Мне пришлось потрудиться'), t('“Good. That’s the point.”', '«Хорошо. В этом и смысл».')] },
    slip: { situation: t(`${result}. ${pair.name} took one back; you still lead: ${record}.`, `${result}. ${pair.name} отыгрались, но вы ведёте: ${record}.`),
      line: t(`“One back. You still lead ${w}–${l}, for now.”`, `«Один отыграли. Ты всё ещё ведёшь ${w}–${l}. Пока».`),
      a: [t('I’ll answer that', 'Отвечу на это'), t('“We’re counting on it.”', '«Рассчитываем».')],
      b: [t('You earned it', 'Заслужили'), t('“We did. Took us long enough.”', '«Заслужили. Долго же мы шли».')] },
    trail: { situation: t(`${result}. ${pair.name} lead: ${record}.`, `${result}. ${pair.name} ведут: ${record}.`),
      line: t(`“Close, but we still lead ${l}–${w}.”`, `«Близко, но мы ведём ${l}–${w}».`),
      a: [t('Not for long', 'Ненадолго'), t('“Then change something. We already know your plan.”', '«Тогда что-то поменяй. Твой план мы уже знаем».')],
      b: [t('Good set', 'Хороший сет'), t('“Good set. Same time next week?”', '«Хороший сет. Через неделю в то же время?»')] },
    grudge: { situation: t(`${result}. ${pair.name} lead: ${record}.`, `${result}. ${pair.name} ведут: ${record}.`),
      line: t(`“${l}–${w}. You keep coming back. We respect that.”`, `«${l}–${w}. Ты всё время возвращаешься. Это мы уважаем».`),
      a: [t('I’ll find the answer', 'Я найду ответ'), t(`“Bring something new. More of the same just feeds our ${s}.”`, '«Приходи с чем-то новым. С тем же планом ты играешь нам на руку».')],
      b: [t('Not today', 'Не сегодня'), t('“Rest. We’ll be here.”', '«Отдыхай. Мы будем здесь».')] },
  };
  const view = lines[stage];
  const lived = exp?.rival === pair.name ? exp : undefined;
  const sig = lived && signature(pair, lived, ru);
  // The pair's own words lead with what they actually did in the verified set.
  const first = stage === 'first-win' || stage === 'first-loss';
  const line = !sig || sig.n < 2 ? view.line
    : first ? (lived!.won ? t(`“${sig.text}, and you still won. We’ll need something new.”`, `«${sig.text} — и сет всё равно ваш. Придётся придумать что-то новое».`)
      : t(`“${sig.text}. That was the plan, and it worked.”`, `«${sig.text}. Так и задумывали — и сработало».`))
      : (lived!.won ? t(`“${sig.text}, and you still won. `, `«${sig.text} — и сет всё равно ваш. `)
        : t(`“${sig.text}. That was the plan. `, `«${sig.text}. Так и задумывали. `)) + view.line.slice(1);
  const plan = lived?.counter && PLAN_LABELS[ru ? 'ru' : 'en'][lived.counter];
  const counter = lived?.counter && plan ? {
    id: 'a' as const, label: t(`Answer with ${plan}`, `Ответить: ${plan}`), by,
    answer: t(`“${plan} against our ${NOUNS[COUNTER_NOUN[lived.counterKind ?? 'lobs']][1]}? Come and show us.”`,
      `«${plan} против наших ${NOUNS[COUNTER_NOUN[lived.counterKind ?? 'lobs']][4]}? Приходи, покажи».`),
    action: { kind: 'counter', rival: pair.name, plan: lived.counter } as TalkAction,
  } : undefined;
  return {
    id: `${career}:rival:${pair.name}:${rec.played}:${rec.won}`,
    kind: 'rival', speaker: rivalSpeaker(pair, ru), situation: view.situation, line,
    ...(lived ? { recorded: recordedLine(lived, pair.name, t, ru) } : {}),
    replies: [counter ?? { id: 'a', label: view.a[0], answer: view.a[1], by, action: rematch },
      { id: 'b', label: view.b[0], answer: view.b[1], by }],
  };
}

const COUNTER_NOUN = { mixed: 'lobs', lobs: 'lobs', short: 'frontCorners', glass: 'glassReturns' } as const satisfies Record<string, Signature>;

/** The partner's own part of the verified set. */
function partnerRecorded(exp: SetExperience, name: string, t: Tr) {
  const m = exp.mate;
  return t(`Verified set ${exp.score}: ${name} ${m.contacts} contacts · ${count(m.smashes, NOUNS.smashes, false)} · ${m.glass} off the glass · ${count(m.winners, NOUNS.winners, false)}`,
    `Проверенный сет ${exp.score}: ${name} — ударов ${m.contacts} · ${count(m.smashes, NOUNS.smashes, true)} · от стекла ${m.glass} · ${count(m.winners, NOUNS.winners, true)}`);
}

function recordedLine(exp: SetExperience, rival: string, t: Tr, ru: boolean) {
  const far = exp.readout.far;
  const mate = isPartner(exp.partnerId) ? partnerName(exp.partnerId, ru) : t('Partner', 'Напарник');
  const theirs = (['lobs', 'frontCorners', 'glassReturns', 'smashes'] as const).filter(k => far[k] > 0)
    .map(k => count(far[k], NOUNS[k], ru)).join(', ');
  return t(`Verified set ${exp.score}: ${rival} ${theirs || 'no lobs or smashes'} · you ${exp.hero.contacts} contacts, ${count(exp.hero.winners, NOUNS.winners, false)} · ${mate} ${exp.mate.contacts} contacts, ${count(exp.mate.winners, NOUNS.winners, false)}`,
    `Проверенный сет ${exp.score}: ${rival} — ${theirs || 'без свечей и смэшей'} · вы — ударов ${exp.hero.contacts}, виннеров ${exp.hero.winners} · ${mate} — ударов ${exp.mate.contacts}, виннеров ${exp.mate.winners}`);
}

/** Each partner notices their own part of the verified set: Mateo his overheads, Sofia her glass, Lucas his lobs. */
function partnerTake(id: PartnerId, exp: SetExperience, t: Tr) {
  const m = exp.mate, won = exp.won;
  if (id === 'partner_mateo') return m.smashes
    ? t(`“${m.smashes === 1 ? 'One smash' : `${m.smashes} smashes`}${m.winners ? `, ${m.winners} ${m.winners === 1 ? 'winner' : 'winners'}` : ''}. ${won ? 'That’s my job.' : 'Not enough to finish it.'}”`,
      `«Смэшей: ${m.smashes}${m.winners ? `, виннеров: ${m.winners}` : ''}. ${won ? 'Это моя работа.' : 'Добить не хватило.'}»`)
    : t('“Not one smash all set. Get me a high ball next time.”', '«Ни одного смэша за сет. В следующий раз дай мне высокий мяч».');
  if (id === 'partner_sofia') return m.glass
    ? t(`“${m.glass === 1 ? 'One ball' : `${m.glass} balls`} back off the glass. ${won ? 'They ran out of ideas.' : 'Still not enough to turn it.'}”`,
      `«От стекла вернула: ${m.glass}. ${won ? 'У них кончились идеи.' : 'Но переломить не хватило.'}»`)
    : t('“They never made me use the glass. Strange set.”', '«Ни разу не пришлось играть от стекла. Странный сет».');
  return m.lobs + m.bandejas
    ? t(`“${m.lobs} ${m.lobs === 1 ? 'lob' : 'lobs'}, ${m.bandejas} ${m.bandejas === 1 ? 'bandeja' : 'bandejas'}. ${won ? 'Calm and deep.' : 'Deep enough, not patient enough.'}”`,
      `«Свечей: ${m.lobs}, бандех: ${m.bandejas}. ${won ? 'Спокойно и глубоко.' : 'Глубоко, но без терпения.'}»`)
    : t('“Hardly a lob from me. Next set I slow it down.”', '«Почти без свечей с моей стороны. В следующем сете замедлю игру».');
}

const TEAMMATE: Record<PartnerId, { won: [string, string][]; lost: [string, string][]; same: [string, string]; change: [string, string]; plan: MatchPlan }> = {
  partner_mateo: {
    won: [['“That last overhead? Built it like a roof beam. Again?”', '«Тот смэш? Собрал, как стропило. Ещё раз?»'],
      ['“Good set. My arm wants another one.”', '«Хороший сет. Рука просит ещё».']],
    lost: [['“They kept the ball low. Get me one high ball and I’ll finish it.”', '«Они держали мяч низко. Дай мне один высокий, и я добью».'],
      ['“We hesitated at the net. Next time I go first.”', '«Мы медлили у сетки. В следующий раз иду первым».']],
    same: ['“Same plan. Louder.”', '«Тот же план. Только громче».'],
    change: ['“Push forward with me. Net pressure, and leave the high balls to me.”', '«Идём вперёд вместе. Давление у сетки, высокие мячи оставь мне».'],
    plan: 'net_pressure',
  },
  partner_sofia: {
    won: [['“I returned everything. Well, almost everything.”', '«Я вернула всё. Ну, почти всё».'],
      ['“Long rallies suit us. Let’s keep making them run.”', '«Длинные розыгрыши нам идут. Пусть и дальше бегают».']],
    lost: [['“They hit past us, not through us. I’ll start deeper.”', '«Они обводили нас, а не пробивали. Встану глубже».'],
      ['“I chased a lot of glass today. Let’s make them play one more ball.”', '«Сегодня я много бегала за стеклом. Пусть сыграют ещё один мяч».']],
    same: ['“Same plan. I’ll keep returning.”', '«Тот же план. Я продолжаю возвращать».'],
    change: ['“Let me defend from the back. We wait for their mistake.”', '«Дай мне защищаться сзади. Ждём их ошибку».'],
    plan: 'patient_defense',
  },
  partner_lucas: {
    won: [['“Patient set. They rushed, we didn’t.”', '«Терпеливый сет. Они спешили, мы — нет».'],
      ['“A few more chiquitas at their feet and it’s even calmer.”', '«Ещё пара чикит им под ноги — и будет совсем спокойно».']],
    lost: [['“Too many quick decisions. Let’s slow the next one down.”', '«Слишком много поспешных решений. Давай замедлим следующий».'],
      ['“They set the tempo. Next time, we set it.”', '«Темп задавали они. В следующий раз — мы».']],
    same: ['“Same plan, then. Small adjustments only.”', '«Значит, тот же план. Только мелкие правки».'],
    change: ['“Balanced. Mix depth and pace, and pick the moment.”', '«Баланс. Меняем глубину и темп и выбираем момент».'],
    plan: 'balanced',
  },
};

function pairLine(state: DeltaState, id: PartnerId, t: Tr, ru: boolean) {
  const growth = getPartnerGrowth(state.athlete, id);
  const history = state.athlete.story.pairHistory?.[id];
  const rank = PARTNER_RANK_NAMES[growth.rank]?.[ru ? 1 : 0] ?? growth.rankLabel;
  return { growth, history, rank, text: history?.played
    ? t(`${rank} · sets together ${history.played} · wins ${history.wins}`, `${rank} · сетов вместе ${history.played} · побед ${history.wins}`)
    : rank };
}

/** The current partner reflects on the set you actually played together. */
function teammateMoment(state: DeltaState, career: string, latest: { rival: string; won: boolean; score: string } | undefined, latestPartner: string | undefined, t: Tr, ru: boolean, exp?: SetExperience): TalkMoment | undefined {
  const id = state.athlete.selectedPartnerId;
  if (!isPartner(id) || !latest || latestPartner !== id) return;
  const voice = TEAMMATE[id];
  const { history, text } = pairLine(state, id, t, ru);
  if (!history?.played) return;
  const pick = (lines: [string, string][]) => lines[history.played % lines.length]!;
  const lived = exp && exp.partnerId === id && exp.rival === latest.rival ? exp : undefined;
  const line = lived ? partnerTake(id, lived, t) : (latest.won ? pick(voice.won) : pick(voice.lost))[ru ? 1 : 0];
  const name = partnerName(id, ru);
  const lunchbox = id === 'partner_sofia' && deltaChapterCount(state) > 2;
  return {
    id: `${career}:teammate:${id}:${state.matchSeq}`,
    kind: 'teammate',
    speaker: { name, role: t('Your partner', 'Ваш напарник') + ' · ' + text, src: partnerPortrait(id, true), pair: false },
    situation: latest.won ? t(`After your ${latest.score} win together.`, `После вашей общей победы ${latest.score}.`)
      : t(`After your ${latest.score} loss together.`, `После вашего общего поражения ${latest.score}.`),
    line,
    ...(lived ? { recorded: partnerRecorded(lived, name, t) } : {}),
    replies: [
      { id: 'a', label: t('Same plan next set', 'Тот же план'), by: name, action: { kind: 'matchday' },
        answer: lunchbox ? t('“Same plan. And this time I’m bringing my own lunchbox.”', '«Тот же план. И на этот раз я беру свой контейнер с обедом».') : voice.same[ru ? 1 : 0] },
      { id: 'b', label: t('What would you change?', id === 'partner_sofia' ? 'Что бы ты поменяла?' : 'Что бы ты поменял?'), by: name, action: { kind: 'plan', plan: voice.plan },
        answer: voice.change[ru ? 1 : 0] },
    ],
  };
}

const WAITING: Record<PartnerId, [string, string]> = {
  partner_mateo: ['“Hammer’s free on Tuesdays. Say the word.”', '«Молот свободен по вторникам. Только скажи».'],
  partner_sofia: ['“Mateo keeps telling everyone about his smashes. When do I get a set?”', '«Матео всем рассказывает про свои смэши. Когда мой сет?»'],
  partner_lucas: ['“I’ve been watching your sets. I have notes, if you want them.”', '«Я смотрел твои сеты. Есть заметки, если хочешь».'],
};

/** A partner you have already played with, not your current pick, who still has room to grow together. */
function waitingMoment(state: DeltaState, career: string, t: Tr, ru: boolean): TalkMoment | undefined {
  const id = PARTNER_IDS
    .filter(p => p !== state.athlete.selectedPartnerId && (state.athlete.story.pairHistory?.[p]?.played ?? 0) > 0)
    .map(p => ({ p, ...pairLine(state, p, t, ru) }))
    .filter(row => row.growth.rank < 4)
    .sort((a, b) => b.history!.played - a.history!.played)[0];
  if (!id) return;
  const name = partnerName(id.p, ru);
  return {
    id: `${career}:waiting:${id.p}:${id.history!.played}:${state.athlete.selectedPartnerId}`,
    kind: 'waiting',
    speaker: { name, role: t('Partner', 'Напарник') + ' · ' + id.text, src: partnerPortrait(id.p, true), pair: false },
    situation: t(`${name} has played ${id.history!.played} recorded sets with you, but you have been playing with ${partnerName(state.athlete.selectedPartnerId as PartnerId, false)}.`,
      `${name} ${id.p === 'partner_sofia' ? 'сыграла' : 'сыграл'} с вами ${id.history!.played} учтённых сетов, но сейчас вы играете с ${partnerName(state.athlete.selectedPartnerId as PartnerId, true)}.`),
    line: WAITING[id.p][ru ? 1 : 0],
    replies: [
      { id: 'a', label: t('Next set together?', 'Следующий сет вместе?'), by: name, action: { kind: 'partners' },
        answer: t('“Pick me on the partner list and I’ll be there.”', '«Выбери меня в списке напарников — и я приду».') },
      { id: 'b', label: t('Not yet', 'Пока нет'), by: name, answer: t('“Fair. I’ll be around.”', '«Понятно. Я рядом».') },
    ],
  };
}

/** The reached club's school mentor, about the opponent you are actually heading to. */
function mentorMoment(state: DeltaState, career: string, rival: string | undefined, t: Tr, ru: boolean, exp?: SetExperience): TalkMoment | undefined {
  const index = Math.min(state.cleared, FRONTIERS.length - 1);
  const mentor = clubMentor(index, ru);
  const school = SCHOOLS[index];
  const pair = rival ? pairOf(rival) : undefined;
  if (!mentor || !school || !pair || pair.champion || pair.club !== deltaFrontier(state).index) return;
  const rec = recordedSets(state, pair.name);
  const [focus, rest] = mentor.creed.split(':').map(part => part.trim());
  const record = !rec ? t('You have no recorded sets against them yet.', 'Учтённых сетов против них пока нет.')
    : rec.won > rec.lost ? t(`You lead ${rec.won}–${rec.lost}.`, `Вы ведёте ${rec.won}–${rec.lost}.`)
      : rec.won < rec.lost ? t(`They lead ${rec.lost}–${rec.won}.`, `Они ведут ${rec.lost}–${rec.won}.`)
        : t(`It is ${rec.won}–${rec.lost}.`, `Пока ${rec.won}–${rec.lost}.`);
  const by = mentor.face.name;
  // Continuity: when the next opponent is the pair you just played, the mentor read that verified set too.
  const lived = exp?.rival === pair.name ? exp : undefined;
  const lastSet = lived && (opponentResponseCopy(lived.readout, lived.played, t)
    ?? t(`Last set they played ${signature(pair, lived, false).text}.`, `В прошлом сете у них было ${signature(pair, lived, true).text}.`));
  return {
    id: `${career}:mentor:${index}:${pair.name}:${rec?.played ?? 0}`,
    kind: 'mentor',
    speaker: { name: by, role: t(`${mentor.school} school mentor`, `Наставник школы «${mentor.school}»`), src: mentor.face.src, pair: false },
    situation: t(`Your next club set is against ${pair.name}.`, `Ваш следующий клубный сет — против ${pair.name}.`),
    line: t(`“${pair.name}? I’ve watched them. Want to talk it through?”`, `«${pair.name}? Я ${index < 2 ? 'видела' : 'видел'} их игру. Обсудим?»`),
    replies: [
      { id: 'a', label: t(`How do we beat ${pair.name}?`, `Как обыграть ${pair.name}?`), by, action: { kind: 'school', school },
        answer: t(`“They live on ${phrase(pair, ru)}. ${focus}: ${rest} ${record}`, `«Они живут за счёт ${phrase(pair, ru)}. ${focus}: ${rest} ${record}`) +
          (lastSet ? ` ${lastSet}` : '') + (ru ? '»' : '”') },
      { id: 'b', label: t(`What does ${mentor.school} teach?`, `Чему учит «${mentor.school}»?`), by,
        answer: `“${mentor.creed}”` },
    ],
  };
}

/** After the Crown the resident pairs keep the club alive: the one you have met least, or trail, steps up. */
function challengerMoment(state: DeltaState, career: string, latestRival: string | undefined, t: Tr, ru: boolean): TalkMoment | undefined {
  if (state.cleared !== FRONTIERS.length) return;
  const club = deltaFrontier(state);
  const pick = club.ordinaryRivals.map(p => ({ pair: pairOf(p.name)!, rec: recordedSets(state, p.name) }))
    .filter(row => row.pair.name !== latestRival)
    .sort((a, b) => (a.rec?.played ?? 0) - (b.rec?.played ?? 0) || ((b.rec?.lost ?? 0) - (b.rec?.won ?? 0)) - ((a.rec?.lost ?? 0) - (a.rec?.won ?? 0)))[0];
  if (!pick) return;
  const { pair, rec } = pick;
  const s = phrase(pair, ru);
  const record = rec ? t(`Recorded sets ${rec.won}–${rec.lost}.`, `Учтённые сеты ${rec.won}–${rec.lost}.`) : t('No recorded sets yet.', 'Учтённых сетов пока нет.');
  return {
    id: `${career}:challenger:${pair.name}:${rec?.played ?? 0}:${state.matchSeq}`,
    kind: 'challenger', speaker: rivalSpeaker(pair, ru),
    situation: t(`Crown champions still play the residents. ${record}`, `Чемпионы Короны всё равно играют с местными парами. ${record}`),
    line: rec && rec.lost > rec.won
      ? t(`“Crown on the board, ${rec.lost}–${rec.won} to us on court. Funny, that.”`, `«Корона на доске, а на корте ${rec.lost}–${rec.won} в нашу пользу. Забавно».`)
      : t(`“A Crown looks good on the board. Show us on court, and bring an answer to our ${s}.”`,
        `«Корона хорошо смотрится на доске. Покажи на корте — и придумай ответ на нашу игру».`),
    replies: [
      { id: 'a', label: t('Name the day', 'Назначайте день'), by: pair.name, action: { kind: 'rematch', rival: pair.name },
        answer: t('“Court two. We’ll be warming up.”', '«Второй корт. Мы уже разминаемся».') },
      { id: 'b', label: t('Another time', 'В другой раз'), by: pair.name,
        answer: t('“We’ll keep the court warm.”', '«Корт будет тёплым».') },
    ],
  };
}

/** The pair you trail most across the whole career, even from a club you have left behind. */
function nemesisMoment(state: DeltaState, career: string, latestRival: string | undefined, t: Tr, ru: boolean): TalkMoment | undefined {
  const pick = PAIRS.filter(pair => pair.name !== latestRival)
    .map(pair => ({ pair, rec: recordedSets(state, pair.name) }))
    .filter((row): row is { pair: Pair; rec: SetRecord } => Boolean(row.rec && row.rec.lost - row.rec.won >= 3))
    .sort((a, b) => (b.rec.lost - b.rec.won) - (a.rec.lost - a.rec.won))[0];
  if (!pick) return;
  const { pair, rec } = pick;
  const current = pair.club === deltaFrontier(state).index && !pair.champion;
  const venue = venueName(FRONTIERS[pair.club]!.name, ru);
  const creed = CLUBS[pair.club]?.philosophy[ru ? 1 : 0];
  const mentor = clubMentor(Math.min(state.cleared, FRONTIERS.length - 1), ru);
  const titleWon = pair.club < state.cleared;
  return {
    id: `${career}:nemesis:${pair.name}:${rec.played}`,
    kind: 'nemesis', speaker: rivalSpeaker(pair, ru),
    situation: t(`Your toughest rivalry: ${pair.name} lead your recorded sets ${rec.lost}–${rec.won}.`,
      `Самое трудное соперничество: ${pair.name} ведут по учтённым сетам ${rec.lost}–${rec.won}.`),
    line: current
      ? t(`“${rec.lost}–${rec.won}. You know where to find us.”`, `«${rec.lost}–${rec.won}. Ты знаешь, где нас найти».`)
      : titleWon
        ? t(`“The ${venue} title is yours. The record is ours.”`, `«Титул — твой. Счёт — наш».`)
        : t(`“They still talk about our sets at ${venue}.”`, `«В клубе до сих пор вспоминают наши сеты».`),
    replies: current ? [
      { id: 'a', label: t('Let’s settle it', 'Пора решить это'), by: pair.name, action: { kind: 'rematch', rival: pair.name },
        answer: t('“Finally. Bring a new plan.”', '«Наконец-то. Приходи с новым планом».') },
      { id: 'b', label: t('You’ve earned that record', 'Вы заслужили этот счёт'), by: pair.name,
        answer: t('“We have. Keep it interesting.”', '«Заслужили. Не давай нам скучать».') },
    ] : [
      { id: 'a', label: t('You taught me a lot', 'Вы многому меня научили'), by: pair.name,
        answer: t('“Good. Use it where you are now.”', '«Хорошо. Используй это там, где ты сейчас».') },
      { id: 'b', label: mentor ? t(`Ask ${mentor.face.name} about them`, `${mentor.face.name}, что скажешь о них?`) : t('Let it go', 'Отпустить'),
        by: mentor?.face.name ?? pair.name,
        answer: creed ? t(`“At ${venue} they say: ${creed.toLowerCase()} They taught you that the hard way.”`,
          `«В клубе «${venue}» говорят: ${creed.toLowerCase()} Они научили тебя этому на практике».`)
          : t('“Every pair teaches something.”', '«Каждая пара чему-то учит».') },
    ],
  };
}

/** After the Crown, the Arena legends talk about the cups and tours you have actually won or not yet won. */
function legendsMoment(state: DeltaState, career: string, t: Tr, ru: boolean): TalkMoment | undefined {
  if (state.cleared !== FRONTIERS.length || !livingArenaAvailable(state)) return;
  const legends = PAIRS.find(pair => pair.club === FRONTIERS.length - 1 && pair.champion)!;
  const names = ARENA_NAMES[ru ? 'ru' : 'en'];
  const won = DELTA_ARENA_EVENTS.filter(event => state.arenaMedals?.includes(event));
  const open = DELTA_ARENA_EVENTS.find(event => !won.includes(event));
  const by = legends.name;
  if (open) return {
    id: `${career}:legends:cup:${won.join(',')}`,
    kind: 'legends', speaker: rivalSpeaker(legends, ru),
    situation: t(`Arena cups won: ${won.length} of ${DELTA_ARENA_EVENTS.length}.`, `Взято кубков Арены: ${won.length} из ${DELTA_ARENA_EVENTS.length}.`),
    line: won.length
      ? t(`“${won.map(e => names[e]).join(' and ')} on your shelf. The ${names[open]} is still waiting.”`,
        `«${won.map(e => names[e]).join(' и ')} — у тебя на полке. ${names[open]} всё ещё ждёт».`)
      : t(`“Crown champion, and not one Arena cup yet. Start with the ${names[open]}.”`,
        `«Чемпион Короны, а ни одного кубка Арены. Начни с турнира «${names[open]}»».`),
    replies: [
      { id: 'a', label: t(`Enter the ${names[open]}`, `Сыграть: ${names[open]}`), by, action: { kind: 'cup', event: open },
        answer: t('“We’ll be watching from the stands.”', '«Мы будем смотреть с трибуны».') },
      { id: 'b', label: t('Not this week', 'Не на этой неделе'), by, answer: t('“The cups aren’t going anywhere. Neither are we.”', '«Кубки никуда не денутся. И мы тоже».') },
    ],
  };
  if (!deltaTourUnlocked(state)) return;
  const done = (state.tour?.completed?.styles ?? 0) + (state.tour?.completed?.mastery ?? 0);
  return {
    id: `${career}:legends:tours:${done}`,
    kind: 'legends', speaker: rivalSpeaker(legends, ru),
    situation: t(`All three Arena cups won · tours completed: ${done}.`, `Все три кубка Арены взяты · пройдено туров: ${done}.`),
    line: t('“Every cup is yours. The tours remember who keeps turning up.”', '«Все кубки твои. Туры помнят тех, кто продолжает приходить».'),
    replies: [
      { id: 'a', label: t('Open the tours', 'Открыть туры'), by, action: { kind: 'tours' },
        answer: t('“Pick one. We’ll see you on the last day.”', '«Выбирай. Увидимся в последний день».') },
      { id: 'b', label: t('Just enjoying the view', 'Просто любуюсь видом'), by, answer: t('“Earned it.”', '«Заслужил».') },
    ],
  };
}

export interface TalkFacts {
  /** The host's committed latest Live record, if any; never a replay being viewed. */
  live?: LiveMatchRecord;
  /** The opponent of the next prepared ordinary set, if the career has one. */
  nextRival?: string;
  /** The verified latest credited ordinary Live set (see setExperience). */
  experience?: SetExperience;
}

/** Every conversation the saved career supports right now, most immediate first. */
export function clubhouseTalk(state: DeltaState, ru: boolean, facts: TalkFacts = {}): TalkMoment[] {
  if (!state.world?.functional || state.draft || state.tour?.active || state.matchSeq < 1) return [];
  const t: Tr = (en, r) => ru ? r : en;
  const career = String(state.athlete.createdAtMs);
  const latest = careerChronicle(state, facts.live).latest;
  const ordinary = latest?.ordinary ? latest : undefined;
  const latestPartner = !latest ? undefined
    : state.last ? PARTNER_IDS.find(id => PARTNERS_CATALOG[id]?.name === state.last?.match.partnerName)
      : facts.live?.setup.partnerId;
  return [
    ordinary && rivalMoment(state, career, ordinary, t, ru, facts.experience),
    teammateMoment(state, career, latest, latestPartner, t, ru, facts.experience),
    challengerMoment(state, career, latest?.rival, t, ru),
    legendsMoment(state, career, t, ru),
    mentorMoment(state, career, facts.nextRival, t, ru, facts.experience),
    nemesisMoment(state, career, latest?.rival, t, ru),
    waitingMoment(state, career, t, ru),
  ].filter((moment): moment is TalkMoment => Boolean(moment));
}

/** Presentation memory only: which talks the player already answered, per career. */
export function readAnswered(namespace: string, career: string, storage?: Pick<Storage, 'getItem'>): string[] {
  try {
    const raw = JSON.parse((storage ?? localStorage).getItem(`${namespace}:clubhouse-talk-v1`) ?? 'null');
    if (!raw || raw.career !== career || !Array.isArray(raw.answered)) return [];
    return raw.answered.filter((id: unknown): id is string => typeof id === 'string').slice(-40);
  } catch { return []; }
}
export function writeAnswered(namespace: string, career: string, answered: readonly string[], storage?: Pick<Storage, 'setItem'>) {
  try {
    (storage ?? localStorage).setItem(`${namespace}:clubhouse-talk-v1`, JSON.stringify({ career, answered: answered.slice(-40) }));
  } catch { /* optional presentation memory */ }
}
