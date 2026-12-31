import { lastMeeting, recordedSets } from '../livingWorld7/worldModel';
import type { DeltaState } from '../w19/deltaEngine';
import type { SetFact, SetScore, WorldBlock } from './model';
import type { LiveMatchRecord } from '../liveSettlement/record';
import { isGeneratedRivalId, rivalKey, worldIdOf } from './rivalIdentity';
import { rivalVariants } from './rivalVoiceVariants';
import { voiceSlot } from './voiceRotation';

type PairSpeech = readonly [speaker: 0 | 1, line: string];
type RivalIdentity = {
  accent: string;
  opening: PairSpeech;
  rematch: PairSpeech;
  playerWon: PairSpeech;
  playerLost: PairSpeech;
  close: PairSpeech;
  firstWin?: PairSpeech;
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
  'Marcos & Elena': {
    accent: '#a6d9c0',
    opening: [1, 'Marcos, less talk. More padel.'],
    rematch: [0, 'Elena, no speeches.'],
    playerWon: [0, 'Fair enough. That was good padel.'],
    playerLost: [1, 'Marcos, save the victory speech.'],
    close: [0, 'Now can we talk?'],
    firstWin: [1, 'No excuses, Marcos. They got us.'],
  },
  'Nadia & Victor': {
    accent: '#a5c9f2',
    opening: [0, 'Hello! Victor, your turn to smile.'],
    rematch: [1, 'Back through the glass.'],
    playerWon: [1, 'Well played. We owe you a handshake.'],
    playerLost: [0, 'Victor, now you can smile.'],
    close: [1, 'A minute to catch my breath, please.'],
    firstWin: [0, 'Smile, Victor. They earned that one.'],
  },
  'Valeria & Tomas': {
    accent: '#efadb9',
    opening: [0, 'Tomas, let the score do the talking.'],
    rematch: [1, 'Back. No predictions.'],
    playerWon: [0, 'And that’s your set. Nice one.'],
    playerLost: [1, 'That’s it. No commentary needed.'],
    close: [0, 'Can we take a short break now?'],
    firstWin: [1, 'That’s a score worth talking about.'],
    title: { won: [0, 'New champion. That says it all.'], lost: [1, 'Title stays here. Good set.'] },
  },
  'Bruno & Alba': {
    accent: '#f0bb9b',
    opening: [0, 'Alba, ready? I can’t stand still.'],
    rematch: [1, 'Bruno, let’s play.'],
    playerWon: [0, 'All right! You had the better set.'],
    playerLost: [1, 'Good set. Still got some energy?'],
    close: [0, 'Okay, now I can stand still.'],
    firstWin: [1, 'That’s more like it! Well played.'],
  },
  'Santi & Clara': {
    accent: '#bfc4fc',
    opening: [0, 'Clara, one point at a time.'],
    rematch: [1, 'One point at a time.'],
    playerWon: [1, 'Well done. We have work to do.'],
    playerLost: [0, 'Good set. Nothing more to say.'],
    close: [1, 'There wasn’t much in that.'],
    firstWin: [0, 'You took it point by point. Well done.'],
  },
  'Helena & Marco': {
    accent: '#e8c28e',
    opening: [0, 'Marco, rackets? Balls? Right. Ready.'],
    rematch: [1, 'Skip the checklist.'],
    playerWon: [0, 'I’ll put that down as a good set.'],
    playerLost: [1, 'Good set. Now we can pack up.'],
    close: [0, 'Well, that wasn’t a tidy ending.'],
    firstWin: [1, 'Put that one on the list, Helena.'],
    title: { won: [0, 'Your name belongs on that trophy.'], lost: [0, 'Marco, leave room for the trophy.'] },
  },
  'Gala & Ivo': {
    accent: '#f4bd8c',
    opening: [0, 'Ivo, ready? Let’s not keep them.'],
    rematch: [1, 'Back for more? Come on.'],
    playerWon: [0, 'You got us. Good stuff!'],
    playerLost: [1, 'That was fun. See you at the net.'],
    close: [1, 'I could do with a chair.'],
    firstWin: [0, 'There it is! That’s your set.'],
  },
  'Eva & Pablo': {
    accent: '#c5dda4',
    opening: [0, 'Pablo, say hello. We’ve got time.'],
    rematch: [1, 'Hello again. Shall we?'],
    playerWon: [1, 'Nicely done. Thanks for the set.'],
    playerLost: [0, 'Good set. Water, Pablo?'],
    close: [0, 'My water can wait. Handshake first.'],
    firstWin: [1, 'You earned that. Enjoy it.'],
  },
  'Lara & Teo': {
    accent: '#f8aaaa',
    opening: [1, 'Lara, I’m ready if you are.'],
    rematch: [0, 'Court’s calling, Teo.'],
    playerWon: [0, 'All yours today. Good fight.'],
    playerLost: [1, 'Nice set. That deserves a fist bump.'],
    close: [0, 'My heart’s still on court.'],
    firstWin: [1, 'You made it count this time. Respect.'],
  },
  'Irene & Omar': {
    accent: '#9bded4',
    opening: [1, 'Irene, you say hello. I’ll stretch.'],
    rematch: [0, 'Same glass. Fresh balls.'],
    playerWon: [1, 'You got through us. Well played.'],
    playerLost: [0, 'Good set. Still friends, Omar?'],
    close: [1, 'Irene, remind me to stretch again.'],
    firstWin: [0, 'That one’s yours. No getting it back.'],
  },
};

export function rivalIdentity(name: string): RivalIdentity | undefined {
  return Object.hasOwn(identities, name) ? identities[name] : undefined;
}

export function rivalEncounter(state: DeltaState, name: string, savedLast?: SetScore, generated = false) {
  const record = recordedSets(state, name);
  const current = lastMeeting(state, name);
  // The notebook history can predate the latest overall set. Treat it as the
  // previous meeting only when the same pair played the current career receipt.
  const latest = current ?? (savedLast && savedLast[0] === state.matchSeq && savedLast[0] > 0
    ? { won: savedLast[1] === 1, score: `${savedLast[2]}–${savedLast[3]}` } : undefined);
  const prior = record && latest && (latest.won ? record.won : record.lost) > 0 ? latest : undefined;
  const identity = generated ? undefined : rivalIdentity(name);
  const tally = record && (record.won === record.lost ? `Level at ${record.won}–${record.lost}`
    : record.won > record.lost ? `You lead ${record.won}–${record.lost}` : `They lead ${record.lost}–${record.won}`);
  // The last set joins the head-to-head instead of replacing it.
  const history = prior ? [tally, `last set ${prior.won ? 'won' : 'lost'} ${prior.score}`].filter(Boolean).join(' · ')
    : tally ? `Rematch · ${tally}`
    : state.matchSeq === 0 ? 'First meeting' : undefined;
  const variants = generated ? undefined : rivalVariants(name);
  const rematch: readonly PairSpeech[] = identity && variants ? [identity.rematch,...variants.R]
    : [[0,'Ready for another set?'],[1,'Fresh score. Good luck.'],[0,'See you on court.']];
  const unboundNamesake = generated && rivalIdentity(name) && state.rivalIdentityV1!==1;
  return { history, speech: unboundNamesake ? undefined : record ? voiceSlot(rematch,record.played) : identity?.opening };
}

/** Bind the encounter ordinal to the same credited current Live result.
 * Missing imported history stays silent rather than using the global set
 * number, which would repeat lines when the player alternates opponents. */
export function creditedRivalOrdinal(state: DeltaState, rival: string, record: LiveMatchRecord | undefined, credit: string | undefined): number | undefined {
  const slot = `${state.athlete.createdAtMs}:delta:${state.matchSeq}`;
  if (!record || !credit || record.matchId !== credit || state.draft || record.setup.seq !== state.matchSeq ||
      record.slot !== slot || record.setup.seed !== slot || record.setup.rivalName !== rival) return;
  const worldId=worldIdOf(record.setup);
  if (isGeneratedRivalId(worldId) && rivalIdentity(rival) && state.rivalIdentityV1!==1) return;
  const known = recordedSets(state,rivalKey(state,rival,worldId));
  if (!known || known.played > state.matchSeq || (record.outcome.winner === 'near' ? known.won : known.lost) < 1) return;
  return known.played;
}

/** A saved rivalry milestone belongs only to the same, verified ordinary Live receipt.
 * Older runs, mixed events and mismatched scores cannot embellish current dialogue. */
export function rivalBreakthrough(world: Pick<WorldBlock,'seq'|'rivals'> | undefined, fact: SetFact | undefined): number | undefined {
  if (!world || !fact || world.seq !== fact.seq || !fact.live || !fact.won || fact.champion || fact.event || fact.ranked || fact.veteran) return;
  const known = fact.key ?? fact.rival, memory = Object.hasOwn(world.rivals,known) ? world.rivals[known] : undefined;
  const run=memory?.broke, last=memory?.last;
  if(run?.[0]===fact.seq && Number.isSafeInteger(run[1]) && run[1]>=2 && last?.[0]===fact.seq && last[1]===1
    && last[2]===fact.gamesFor && last[3]===fact.gamesAgainst) return run[1];
}
export function rivalSetReaction(name: string, facts: {
  won: boolean;
  games: readonly [number, number];
  titleDecided: boolean;
  tieBreak: boolean;
  firstRecordedWin: boolean;
  brokenLossRun?: number;
  encounterOrdinal?: number;
  generated?: boolean;
}): PairSpeech | undefined {
  const identity = facts.generated ? undefined : rivalIdentity(name);
  const [near, far] = facts.games;
  const close = facts.tieBreak || (Math.min(near, far) >= 1 && Math.abs(near - far) === 1);
  const variant = facts.generated ? undefined : rivalVariants(name), ordinal = facts.encounterOrdinal;
  // Congratulate actual one-time title / first-win milestones without rate
  // limiting them; repeated failed finals obey the encounter window.
  if (facts.titleDecided) return facts.won
    ? identity?.title?.won ?? [0,'Congratulations. You earned the title.']
    : voiceSlot(identity?.title?.lost ? [identity.title.lost] : [[0,'Thanks for the final.']],ordinal);
  if (facts.won && Number.isSafeInteger(facts.brokenLossRun) && facts.brokenLossRun!>=2) {
    const count=facts.brokenLossRun===2?'two':String(facts.brokenLossRun);
    const side=identity?.firstWin?.[0] ?? identity?.playerWon[0] ?? 0;
    return voiceSlot<PairSpeech>([
      [side,`We won ${count} straight. ${far===0?'You swept us.':'Not today.'}`],
      [side,`Our run of ${count} ends here.`],
      [side,`${count[0]!.toUpperCase()+count.slice(1)} straight, then you stopped us.`],
      [side,`You ended our ${count}-set run. Nice set.`],
      [side,`${count[0]!.toUpperCase()+count.slice(1)} wins for us. This one's yours.`],
      [side,`You broke our run of ${count}. Well played.`],
    ],ordinal);
  }
  if (facts.firstRecordedWin && facts.won) return identity?.firstWin ?? [0, 'Well played. You got us this time.'];
  if (close) return voiceSlot<PairSpeech>(identity && variant ? [identity.close,variant.C]
    : [[1,'That was close. Good set.'],[0,'Not much between us.'],[1,'A narrow finish.']],ordinal);
  return voiceSlot<PairSpeech>(identity && variant
    ? facts.won ? [identity.playerWon,variant.W] : [identity.playerLost,variant.L]
    : facts.won ? [[0,'Well played. That set is yours.'],[1,'Nice set. Congratulations.'],[0,'Fair win. Thanks for playing.']]
      : [[0,'Good set. Thanks for playing.'],[1,'Handshake. Good set.'],[0,'Thanks for the game.']],ordinal);
}

export type { PairSpeech };
