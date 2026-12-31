import type { PracticeEvent } from '../livePractice/simulation';
import { partnerPortrait } from '../waveX2/PlaytestKit';
import type { WorldBlock } from './model';
import { rivalKey, worldIdOf } from './rivalIdentity';
import { voiceSlot } from './voiceRotation';

/**
 * The partner talks during a set: after the first point about what the two of you know of this pair, later about what has just
 * happened. Three remarks a set at most, never two close together, each kind once a set, and only beside the result of a point.
 * Reading only: the rally, its record and its reward do not know about it. Nobody names a plan to play. English only for now.
 */
export type MateId = 'partner_mateo' | 'partner_sofia' | 'partner_lucas';
export type CourtMates = Readonly<{
  world: Pick<WorldBlock, 'rivals' | 'pairs' | 'titles' | 'mates'>;
  /** Stable rival identity TEST career. */ rivalIdentityV1?: 1;
  /** Sets played with each partner. */ together: Readonly<Record<string, number>>;
}>;
let mates: CourtMates | undefined;
export const bringMates = (now: CourtMates | undefined) => { mates = now; };
export const courtMates = () => mates;

export type MemoryId = 'first' | 'round' | 'title' | 'start' | 'close' | 'lost' | 'ahead' | 'fresh';
export type MomentId = 'mine' | 'boast' | 'yours' | 'shake' | 'long' | 'down' | 'level';
export type MateLine = Readonly<{ mate: MateId; id: MemoryId | MomentId; text: string }>;
type Line = (x: string | number) => string;
type Words = Readonly<Record<MemoryId | MomentId, readonly Line[]>>;
export const MATE_WORDS: Readonly<Record<MateId, Words>> = {
  // Mateo hits hard, laughs at himself first and says what he feels.
  partner_mateo: {
    first: [() => 'Our first set together. If I shout, it is joy.'],
    round: [n => `Set number ${n} together. We deserve cake.`, n => `${n} sets, you and me. Quite a team!`],
    title: [() => 'We took a title against these two. I like that.', () => 'One trophy against this pair. Now a fresh score.', () => 'A title in our story with them. Another set to play!'],
    start: [() => 'This pair is where our story together began.', () => 'Our first page together, these two. Ready for more?'],
    close: [s => `We beat them ${s} once. Good memory!`, s => `${s} against these two. That was close!`, s => `Our narrow ${s} win over them. New score now.`],
    lost: [s => `They took your last set, ${s}. New ball!`, s => `Last time ${s} for them. Fresh start, eh?`, s => `Their last set with you was ${s}. This one starts at zero.`],
    ahead: [n => `You have beaten them ${n} times in a row. I counted twice.`, n => `${n} wins in a row over them. Try not to smile yet.`, n => `${n} straight against these two. One more set to play!`],
    fresh: [() => 'A fresh page for these two. Hello!', () => 'New page for these two. Ready when you are.'],
    mine: [() => 'Mine. Sorry about that one.', () => 'That one is on me. So is the coffee.', () => 'My mistake. Next ball, please.', () => 'Mine! Let me take that one on the chin.', () => 'No excuse for that one. My ball.'],
    boast: [() => 'Did you see that? Please say you saw that.', () => 'That one I will tell at home.', () => 'My arm says thank you.', () => 'One for me! I like those.', () => 'Can I smile for one second?'],
    yours: [() => 'That was you! Do it again!', () => 'Your winner. I will take the applause with you.', () => 'Beautiful. I would have hit the fence.', () => 'I felt that one from here!', () => 'Point to you. That deserves a grin.'],
    shake: [() => 'Forget it. Next ball together.', () => 'No need to carry that point around.', () => 'Leave that miss here. Come on!', () => 'Smile. The next one is ours to play.', () => 'It is one point. Our feet are still on court.'],
    long: [n => `${n} shots! My legs want a word with you.`, n => `${n} shots, and we won it. I need a chair.`, n => `${n} shots! That point was worth the wait.`],
    down: [() => 'Two games behind. We have the next ball.', () => 'Two down. Come on, partner!', () => 'Two games to make up. One point at a time.'],
    level: [() => 'Level again! Now it is a party.', () => 'Back level. Fresh start!', () => 'From behind to level. That deserves a smile.'],
  },
  // Sofia gets everything back, hates losing and hides kindness behind dry words.
  partner_sofia: {
    first: [() => 'First set together. I get everything back. You will see.'],
    round: [n => `Set number ${n} together. I do not say this often: good choice.`, n => `Set ${n}. I suppose we make a decent pair.`],
    title: [() => 'We earned a title against them. Start at zero.', () => 'We have a trophy against them. No head start.', () => 'Our title against these two is real. So is this new set.'],
    start: [() => 'This pair is where our story starts.', () => 'First page together: these two. Let us play this one.'],
    close: [s => `We beat them ${s} once. A single game.`, s => `${s} against this pair. A close win, not a free point.`, s => `Our ${s} win was narrow. No advantage today.`],
    lost: [s => `They won ${s} against you last time. I want this one.`, s => `Their last set with you: ${s}. A fresh score now.`, s => `${s} to them last time. We start level.`],
    ahead: [n => `${n} wins in a row over them. Do not get comfortable.`, n => `They have lost ${n} straight to you. We still start at zero.`, n => `You have ${n} straight wins. One new set now.`],
    fresh: [() => 'No score on this page yet. Good.', () => 'A fresh pair on the page. Ready.'],
    mine: [() => 'My ball. Next one.', () => 'I missed that. I know.', () => 'My mistake. No speech needed.', () => 'Mine. I am already over it. Almost.', () => 'That was on me. Play on.'],
    boast: [() => 'I do hit winners. Occasionally.', () => 'Do not look so surprised.', () => 'A winner from me. Good.', () => 'One for me. Write it down.', () => 'That was my point to finish.'],
    yours: [() => 'Clean. I like clean.', () => 'Fine. That was very good.', () => 'Your winner. Keep that feeling.', () => 'More of that, please.', () => 'A very welcome point. Well done.'],
    shake: [() => 'Gone. Next ball.', () => 'I am here. Breathe.', () => 'Leave that point alone.', () => 'It is one point. We have more.', () => 'Nothing to fix about a point that is over.'],
    long: [n => `${n} shots. I could do another ${n}.`, n => `${n} shots, and the point is ours.`, n => `${n} shots. Worth finishing.`],
    down: [() => 'Two games down. I am not leaving like this.', () => 'Two behind. No need to talk about it.', () => 'A two-game gap. The next point is available.'],
    level: [() => 'Level. I told you I do not like losing.', () => 'We are back. Next ball.', () => 'Even again. Keep the score there or better.'],
  },
  // Lucas writes everything down, speaks precisely and is funny without meaning to be.
  partner_lucas: {
    first: [() => 'Our first set together. I opened a new notebook for it.'],
    round: [n => `This is set number ${n} together. Yes, I keep a list.`, n => `Set ${n}. Another page for the two of us.`],
    title: [() => 'Our title against them is in the notebook.', () => 'A shared title against these two. Underlined.', () => 'Title on the previous page. This page begins at zero.'],
    start: [() => 'Our first page together was against this pair.', () => 'This pair begins our page together. I kept the entry.'],
    close: [s => `We beat them ${s}. I drew a small star beside it.`, s => `${s} against this pair. A narrow win in the book.`, s => `Our ${s} win over them. One game on that page.`],
    lost: [s => `They won ${s} against you last time. Next page.`, s => `Last meeting with you: ${s} for them. I left room below it.`, s => `Their last win over you, ${s}. No score on today's page yet.`],
    ahead: [n => `${n} wins in a row over this pair. I checked it twice.`, n => `You lead them by ${n} straight wins. I will not say it out loud again.`, n => `${n} straight in your record with them. Next entry is blank.`],
    fresh: [() => 'A blank page for these two. I like blank pages.', () => 'No score with these two in the book yet.'],
    mine: [() => 'My mistake. I know which one.', () => 'I missed. There is no footnote.', () => 'Mine. I will write it down small.', () => 'One miss from me. No further analysis.', () => 'That one belongs in my margin.'],
    boast: [() => 'That worked on paper too.', () => 'One point for my side of the page.', () => 'Exactly as drawn. Almost.', () => 'I may underline that one.', () => 'A winner. I can use a short sentence for that.'],
    yours: [() => 'I have no notes on that. It was just good.', () => 'I am drawing a star beside that one.', () => 'That goes into the book.', () => 'Your winner. No diagram required.', () => 'That is a good entry for today.'],
    shake: [() => 'I did not write that one down.', () => 'One ball. It means nothing yet.', () => 'The point is over. Next line.', () => 'No need for a whole page about that.', () => 'Turn the page. We are still playing.'],
    long: [n => `${n} shots. I lost count once and started again.`, n => `${n} shots. That rally needs its own page.`, n => `${n} shots. One point in the margin.`],
    down: [() => 'Two games behind. The page is not full yet.', () => 'Two down. Next line.', () => 'A two-game gap, not the end of the notebook.'],
    level: [() => 'Level. I had left room for that.', () => 'Even again. New page.', () => 'Back level. A clean line for the next point.'],
  },
};
const isMate = (id: string | undefined): id is MateId => id !== undefined && Object.hasOwn(MATE_WORDS, id);
const ROUND = new Set([10, 25, 50, 75, 100, 150, 200, 300]);

/** The next set with THIS actual partner, not the global set number. A
 * missing imported pair history cannot promise a first shared set. */
function partnerOrdinal(from: CourtMates, mate: MateId, seq: number): number | undefined {
  const played = Object.hasOwn(from.together,mate) ? from.together[mate] : seq===1 ? 0 : undefined;
  return Number.isSafeInteger(played) && played! >= 0 ? played! + 1 : undefined;
}

/** What this partner has to say about this pair, from saved sets only. Where several are true, sets take turns. */
export function memoryOf(from: CourtMates, mate: MateId, rival: string, seq: number): readonly [MemoryId, string | number] | undefined {
  const { world } = from, set = partnerOrdinal(from,mate,seq);
  if (!set) return;
  if (set===1) return ['first', 0];
  if (ROUND.has(set)) return ['round', set];
  const pair = world.pairs && Object.hasOwn(world.pairs, mate) ? world.pairs[mate] : undefined, row = Object.hasOwn(world.rivals, rival) ? world.rivals[rival] : undefined, last = row?.last, true_: (readonly [MemoryId, string | number])[] = [];
  if (!row) return ['fresh', 0];
  if (last && !last[1]) true_.push(['lost', `${last[3]}:${last[2]}`]);
  if (world.titles.some(t => t[2] === rival && world.mates?.[t[0]] === mate)) true_.push(['title', 0]);
  if (pair?.first?.[1] === rival) true_.push(['start', 0]);
  if (pair?.close?.[1] === rival && pair.close[3] - pair.close[4] === 1) true_.push(['close', `${pair.close[3]}:${pair.close[4]}`]);
  if (row.run >= 3) true_.push(['ahead', row.run]);
  return true_.length ? true_[seq % true_.length] : undefined;
}

export type PointFacts = Readonly<{ won: boolean; shots: number; games: Readonly<{ near: number; far: number }>; /** A game or the set has just ended. */ game: boolean; over: boolean; /** The first point of the set. */ opening: boolean; /** At a quicker pace only the first word is said: the player asked to get through. */ fast?: boolean; /** A serve that will be repeated scores nothing. */ replay: boolean }>;
/** Time to read a remark once the ball has settled, at any pace: about two and a half seconds on the screen. */
export const MATE_READ_MS = 1400;
export const LONG_RALLY = 14, MOST = 3, REST = 3;
/** Everyday moments take turns from set to set, so two sets in a row do not sound the same. */
const EVERYDAY: readonly MomentId[] = ['mine', 'yours', 'shake', 'boast'];
export class MateWatch {
  private points = 0; private spoken = 0; private last = -REST; private worst = 0; private told = new Set<string>(); private misses = 0;
  constructor(readonly from: CourtMates, readonly mate: MateId, readonly rival: string, readonly seq: number) {}
  static for(from: CourtMates | undefined, setup: Readonly<{ partnerId: string; rivalName: string; seq: number; callV1?: Readonly<{ id: string }>; worldCourtV1?: Readonly<{ pairId: string }> }> | undefined) {
    return from && setup && isMate(setup.partnerId) ? new MateWatch(from, setup.partnerId, rivalKey(from, setup.rivalName, worldIdOf(setup)), setup.seq) : undefined;
  }
  private say(id: MemoryId | MomentId, x: string | number = 0): MateLine | undefined {
    const ordinal=partnerOrdinal(this.from,this.mate,this.seq), lines=MATE_WORDS[this.mate][id];
    // First/round markers have unique, actual one-time numbers. Everything
    // repeatable rotates across six real sets with this partner.
    const line=ordinal && (id==='first'||id==='round') ? lines[(ordinal-1)%lines.length] : voiceSlot(lines,ordinal);
    if (!line) return;
    this.spoken++; this.last = this.points; this.told.add(id);
    return { mate: this.mate, id, text: line(x) };
  }
  /** After a point: a remark, or undefined. `quiet` is a moment that already belongs to somebody else. */
  add(events: readonly PracticeEvent[], p: PointFacts, quiet = false): MateLine | undefined {
    if (p.replay) return undefined;
    this.points++;
    const behind = p.games.far - p.games.near, was = this.worst;
    this.worst = Math.max(this.worst, behind);
    const end = events.filter(e => e.kind === 'point').at(-1), terminal = end?.kind === 'point' ? end.terminal : undefined, own = terminal?.actor === 'alex', mate = terminal?.actor === 'mateo', winner = terminal?.kind === 'winner';
    if (own && !winner) this.misses++;
    if (p.over || quiet) return undefined;
    if (p.opening) { const known = memoryOf(this.from, this.mate, this.rival, this.seq); if (known) return this.say(...known); }
    if (p.fast || this.spoken >= MOST || this.points - this.last < REST) return undefined;
    if (p.game && was >= 2 && behind === 0 && !this.told.has('level')) return this.say('level');
    if (p.game && behind === 2 && !this.told.has('down')) return this.say('down');
    if (p.won && p.shots >= LONG_RALLY && !this.told.has('long')) return this.say('long', p.shots);
    const id: MomentId | undefined = mate ? (winner ? 'boast' : 'mine') : own ? (winner ? 'yours' : this.misses >= 2 ? 'shake' : undefined) : undefined;
    return id && !this.told.has(id) && (EVERYDAY.indexOf(id) + this.seq) % 2 === 0 ? this.say(id) : undefined;
  }
}

/** The partner's face and one line, in the place where a lesson note stands. */
const NAME: Readonly<Record<MateId, string>> = { partner_mateo: 'Mateo', partner_sofia: 'Sofia', partner_lucas: 'Lucas' };
export function MateNote({ line }: { line: MateLine }) {
  const name = NAME[line.mate], src = partnerPortrait(line.mate, true);
  return <div className="cw-court-lesson cw-court-mate" data-testid="live-mate" data-line={line.id}>{src && <img src={src} alt={name} width={34} height={34} />}<q>{line.text}</q></div>;
}
