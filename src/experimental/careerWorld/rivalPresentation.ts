import { lastMeeting, recordedSets } from '../livingWorld7/worldModel';
import type { DeltaState } from '../w19/deltaEngine';
import type { SetScore } from './model';

type PairSpeech = readonly [speaker: 0 | 1, line: string];
type RivalIdentity = {
  accent: string;
  opening: PairSpeech;
  rematch: PairSpeech;
  playerWon: PairSpeech;
  playerLost: PairSpeech;
  close: PairSpeech;
  title?: { won: PairSpeech; lost: PairSpeech };
};

// These voices describe the moment. Sporting tendencies and match history have
// their own recorded sources and never come from this cast list.
const identities: Readonly<Record<string, RivalIdentity>> = {
  'Mia & Leo': {
    accent: '#ffc09b',
    opening: [0, 'Hi! Ready when you are.'],
    rematch: [1, 'Same court. Fresh score.'],
    playerWon: [0, 'Okay, that one’s yours. Nice set.'],
    playerLost: [1, 'Good set. I’m up for another.'],
    close: [0, 'My hands are still shaking.'],
  },
  'Nora & Sam': {
    accent: '#b7d6a5',
    opening: [0, 'Sam, did you bring the balls?'],
    rematch: [1, 'New tin, Nora. We’re all set.'],
    playerWon: [1, 'Well played. Need a minute, Nora?'],
    playerLost: [0, 'Sam. Water first, victory speech later.'],
    close: [1, 'I think I forgot to breathe.'],
  },
  'Inez & Dani': {
    accent: '#f5ca84',
    opening: [0, 'Dani, leave the trophy talk for later.'],
    rematch: [1, 'No speeches, Inez. We’re up.'],
    playerWon: [0, 'Well played. You earned it.'],
    playerLost: [0, 'Come shake hands. Good set.'],
    close: [1, 'That was a bit too close for me.'],
    title: { won: [0, 'Your title now. Go on, pick it up.'], lost: [1, 'Inez, we can breathe now.'] },
  },
  'Lina & Hugo': {
    accent: '#a5d6f7',
    opening: [0, 'Hugo, you can stop pacing now.'],
    rematch: [0, 'Good. I wanted another set.'],
    playerWon: [1, 'Yep. That’s yours. Well played.'],
    playerLost: [0, 'Good set. Shake hands, Hugo.'],
    close: [1, 'Can we sit down for a second?'],
  },
  'Rafa & Bea': {
    accent: '#e6b7ee',
    opening: [1, 'Rafa, save the grin for after.'],
    rematch: [0, 'Bea, they came back for us.'],
    playerWon: [0, 'Fine. You can have the grin.'],
    playerLost: [1, 'You can grin now, Rafa.'],
    close: [0, 'Still grinning. Mostly relief.'],
  },
  'Camila & Diego': {
    accent: '#cec0ff',
    opening: [0, 'Diego, look up. Say hello.'],
    rematch: [1, 'All right. Let’s go again.'],
    playerWon: [1, 'Well played. That’s all I’ve got.'],
    playerLost: [0, 'Good set. Come shake hands.'],
    close: [1, 'Give me a second. That was tight.'],
    title: { won: [0, 'Congratulations. The title’s yours.'], lost: [0, 'That’s ours. Thank you for the set.'] },
  },
};

export function rivalIdentity(name: string): RivalIdentity | undefined {
  return Object.hasOwn(identities, name) ? identities[name] : undefined;
}

export function rivalEncounter(state: DeltaState, name: string, savedLast?: SetScore) {
  const record = recordedSets(state, name);
  const current = lastMeeting(state, name);
  // The notebook history can predate the latest overall set. Treat it as the
  // previous meeting only when the same pair played the current career receipt.
  const latest = current ?? (savedLast && savedLast[0] === state.matchSeq && savedLast[0] > 0
    ? { won: savedLast[1] === 1, score: `${savedLast[2]}–${savedLast[3]}` } : undefined);
  const prior = record && latest && (latest.won ? record.won : record.lost) > 0 ? latest : undefined;
  const identity = rivalIdentity(name);
  const tally = record && (record.won === record.lost ? `Level at ${record.won}–${record.lost}`
    : record.won > record.lost ? `You lead ${record.won}–${record.lost}` : `They lead ${record.lost}–${record.won}`);
  // The last set joins the head-to-head instead of replacing it.
  const history = prior ? [tally, `last set ${prior.won ? 'won' : 'lost'} ${prior.score}`].filter(Boolean).join(' · ')
    : tally ? `Rematch · ${tally}`
    : state.matchSeq === 0 ? 'First meeting' : undefined;
  return { history, speech: record ? identity?.rematch : identity?.opening };
}

export function rivalSetReaction(name: string, facts: {
  won: boolean;
  games: readonly [number, number];
  titleDecided: boolean;
  tieBreak: boolean;
  firstRecordedWin: boolean;
}): PairSpeech {
  const identity = rivalIdentity(name);
  const [near, far] = facts.games;
  const close = facts.tieBreak || (Math.min(near, far) >= 1 && Math.abs(near - far) === 1);
  if (facts.titleDecided) return (facts.won ? identity?.title?.won : identity?.title?.lost)
    ?? (facts.won ? [0, 'Congratulations. You earned the title.'] : [0, 'Good set. Thanks for playing.']);
  if (facts.firstRecordedWin) return [0, 'Well played. You got us this time.'];
  if (close) return identity?.close ?? [1, 'That was close. Good set.'];
  return (facts.won ? identity?.playerWon : identity?.playerLost) ?? [0, 'Good set. Thanks for playing.'];
}

export type { PairSpeech };
