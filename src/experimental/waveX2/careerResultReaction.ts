import type { T } from './waveX2Model';

export interface CareerResultReaction {
  readonly kind: 'title' | 'title-unlocked' | 'first-win' | 'rival';
  readonly text: string;
}

const RIVAL_REACTIONS: Readonly<Record<string, {
  readonly win: readonly [string, string];
  readonly loss: readonly [string, string];
}>> = {
  'Mia & Leo': {
    win: [
      'Mia nods across the net: "Clean pace — you held your side well."',
      'Мия кивает у сетки: «Хороший темп — уверенно держали свою сторону».',
    ],
    loss: [
      'Leo taps his racket: "Stay closer to the net next time — we’ll be here."',
      'Лео стучит ракеткой: «В следующий раз держитесь ближе к сетке — ждём реванш».',
    ],
  },
  'Nora & Sam': {
    win: [
      'Sam raises his racket: "Clean answers off the glass — rematch anytime."',
      'Сэм поднимает ракетку: «Чистые ответы от стекла — сыграем ещё».',
    ],
    loss: [
      'Nora taps the back glass: "We’ll keep sending it deep until you take the net."',
      'Нора касается стекла: «Будем давить в глубину, пока вы не заберёте сетку».',
    ],
  },
  'Rafa & Bea': {
    win: [
      'Rafa grins from the service line: "You broke our net rhythm — well played."',
      'Рафа улыбается у линии подачи: «Сбили наш ритм у сетки — отличная игра».',
    ],
    loss: [
      'Bea points to the lob zone: "Give us an easy volley and we won’t miss it."',
      'Беа показывает на сетку: «Дадите удобный мяч с лёта — мы не промахнёмся».',
    ],
  },
  'Lina & Hugo': {
    win: [
      'Lina smiles at the handshake: "You read our cross-court angles today."',
      'Лина улыбается на рукопожатии: «Сегодня вы отлично читали наши кроссы».',
    ],
    loss: [
      'Hugo shrugs: "Tight margins decide Regional sets — adjust and come back."',
      'Уго пожимает плечами: «В Региональном решают мелочи — подстройтесь и возвращайтесь».',
    ],
  },
  'Tomas & Valeria': {
    win: [
      'Valeria nods: "Good composure in the long exchanges — earned set."',
      'Валерия кивает: «Отличная выдержка в затяжных розыгрышах — заслуженный сет».',
    ],
    loss: [
      'Tomas checks his grip: "Masters pace punishes rushed shots — try again."',
      'Томас поправляет обмотку: «Темп Мастерса не прощает спешки — пробуйте снова».',
    ],
  },
  'Helena & Marco': {
    win: [
      'Marco clasps your hand: "That looked like a true doubles pair out there."',
      'Марко жмёт руку: «На корте вы играли как настоящая пара».',
    ],
    loss: [
      'Helena nods firmly: "Watch how we cover the middle — you’re getting closer."',
      'Елена уверенно кивает: «Смотрите, как мы закрываем центр — вы уже близко».',
    ],
  },
  'Bruno & Alba': {
    win: [
      'Alba salutes from the baseline: "Heavy rallies — you earned that one."',
      'Альба салютует с задней линии: «Плотные розыгрыши — достойная победа».',
    ],
    loss: [
      'Bruno nods: "Bring a sharper plan next set — we’ll be ready."',
      'Бруно кивает: «Приходите с более точным планом — мы будем готовы».',
    ],
  },
  'Santi & Clara': {
    win: [
      'Clara smiles: "Sharp angles — that was a proper club battle."',
      'Клара улыбается: «Острые углы — настоящий клубный бой».',
    ],
    loss: [
      'Santi taps the glass: "Keep patience in the long points and try again."',
      'Санти стучит по стеклу: «Больше терпения в долгих очках — и на реванш».',
    ],
  },
};

/**
 * Authoritative one-line rival or earned-milestone reaction for the Result scorecard.
 * Uses only exact committed career/match facts — never fabricates unplayed history or guarantees.
 */
export function careerResultReaction(input: {
  won: boolean;
  rival: string;
  firstCareerWin?: boolean;
  titleClubName?: string;
  titleUnlockedNextRival?: string;
  t: T;
}): CareerResultReaction | undefined {
  const { won, rival, firstCareerWin, titleClubName, titleUnlockedNextRival, t } = input;
  if (won && titleClubName) {
    return {
      kind: 'title',
      text: t(
        `${titleClubName} title earned — your pair goes on the club board.`,
        `Титул клуба «${titleClubName}» взят — ваша пара на доске клуба.`,
      ),
    };
  }
  if (won && titleUnlockedNextRival) {
    return {
      kind: 'title-unlocked',
      text: t(
        `Title set unlocked — ${titleUnlockedNextRival} are waiting on center court.`,
        `Титульный сет открыт — ${titleUnlockedNextRival} ждут на главном корте.`,
      ),
    };
  }
  if (won && firstCareerWin) {
    return {
      kind: 'first-win',
      text: t(
        `First career win — ${rival} acknowledge your pair at the net.`,
        `Первая победа в карьере — ${rival} поздравляют вашу пару у сетки.`,
      ),
    };
  }
  const rivalCopy = Object.hasOwn(RIVAL_REACTIONS, rival) ? RIVAL_REACTIONS[rival] : undefined;
  if (!rivalCopy) return undefined;
  const pair = won ? rivalCopy.win : rivalCopy.loss;
  return { kind: 'rival', text: t(pair[0], pair[1]) };
}
