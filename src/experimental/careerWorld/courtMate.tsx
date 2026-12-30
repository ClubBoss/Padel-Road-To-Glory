import type { PracticeEvent } from '../livePractice/simulation';
import { partnerPortrait } from '../waveX2/PlaytestKit';
import type { WorldBlock } from './model';
import { rivalKey, worldIdOf } from './rivalIdentity';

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
    round: [n => `Set number ${n} together. I baked a cake. I ate it.`, n => `${n} sets, you and me. My mother asks about you.`],
    title: [() => 'We won a title against these two. I still have the ball.', () => 'Last time we took a trophy from them. They look at me differently now.'],
    start: [() => 'Our very first set was against these two. I was so nervous.', () => 'We started with this pair, remember? I tripped over the bench.'],
    close: [s => `We beat them ${s} once. My hands still shake.`, s => `${s} against these two. I tell that story at every dinner.`],
    lost: [s => `They won the last one, ${s}. I slept badly.`, s => `Last time ${s} for them. I have been waiting for today.`],
    ahead: [n => `You have beaten them ${n} times in a row. I counted twice.`, n => `${n} wins in a row over them. Try not to smile yet.`],
    fresh: [() => 'I do not know these two. Good. They do not know me.', () => 'New faces! I hope they like loud people.'],
    mine: [() => 'Mine. My arm had its own idea.', () => 'Sorry! I got excited.', () => 'That one is on me. So is the coffee.', () => 'Mine! I got brave for a second.'],
    boast: [() => 'Did you see that? Please say you saw that.', () => 'That one I will tell at home.', () => 'My arm says thank you.', () => 'I have waited all week for that ball.'],
    yours: [() => 'That was you! Do it again!', () => 'I was coming to help. No need.', () => 'Beautiful. I would have hit the fence.', () => 'I felt that one from here!'],
    shake: [() => 'Forget it. I miss two of those a day.', () => 'Nobody saw it. Well, I did. It is fine.', () => 'Good idea. The ball did not understand it.', () => 'Smile. The next one is ours.'],
    long: [n => `${n} shots! My legs want a word with you.`, n => `${n} shots, and we won it. I need a chair.`],
    down: [() => 'Two games behind. I have played worse. Ask anyone.', () => 'They are ahead. They are also tired. Look at them.'],
    level: [() => 'Level again! Now it is a party.', () => 'See their faces? They had already booked dinner.'],
  },
  // Sofia gets everything back, hates losing and hides kindness behind dry words.
  partner_sofia: {
    first: [() => 'First set together. I get everything back. You will see.'],
    round: [n => `Set number ${n} together. I do not say this often: good choice.`, n => `${n} sets. I have not returned your towel yet.`],
    title: [() => 'We took a title from them. They want it back. No.', () => 'There is a trophy between us and these two. It is ours.'],
    start: [() => 'We played our first set against them. We were strangers.', () => 'These two saw us on day one. Let us show them today.'],
    close: [s => `${s} against these two. I still feel it in my legs.`, s => `We beat them ${s}. One game. I remember every ball.`],
    lost: [s => `${s} for them last time. I do not forget.`, s => `They won the last one, ${s}. I want it back.`],
    ahead: [n => `${n} wins in a row over them. Do not get comfortable.`, n => `They have lost ${n} times in a row to you. They are angry. Good.`],
    fresh: [() => 'Never played them. Everybody misses in the end.', () => 'New pair. Let us be bad news.'],
    mine: [() => 'My ball. It will not happen twice.', () => 'I had that. I hate that I had that.', () => 'Do not say anything.', () => 'Mine. I am already over it. Almost.'],
    boast: [() => 'I do hit winners. Only when nobody expects it.', () => 'Do not look so surprised.', () => 'They thought I would just return it.', () => 'One for me. Write it down.'],
    yours: [() => 'Clean. I like clean.', () => 'Fine. That was very good.', () => 'I did not have to run. Thank you.', () => 'More of that, please.'],
    shake: [() => 'Gone. Next ball.', () => 'I am here. Breathe.', () => 'I have missed easier ones. Do not ask when.', () => 'It is one point. We have more.'],
    long: [n => `${n} shots. I could do another ${n}.`, n => `${n} shots, and they broke first. They always do.`],
    down: [() => 'Two games down. I am not leaving like this.', () => 'Let them enjoy it. It is short.'],
    level: [() => 'Level. I told you I do not like losing.', () => 'We are back. Now they think too much.'],
  },
  // Lucas writes everything down, speaks precisely and is funny without meaning to be.
  partner_lucas: {
    first: [() => 'Our first set together. I opened a new notebook for it.'],
    round: [n => `This is set number ${n} together. Yes, I keep a list.`, n => `Set ${n}. You fill most of my third notebook.`],
    title: [() => 'We won a title against them. Page one, underlined.', () => 'I looked it up. A title match, and we won it.'],
    start: [() => 'Our first set was against this pair. My notes were very short.', () => 'This is where we started. I kept the page.'],
    close: [s => `We beat them ${s}. I drew a small star beside it.`, s => `${s} against this pair. My handwriting shakes on that page.`],
    lost: [s => `They won ${s} last time. I read the page again this morning.`, s => `Last time: ${s} for them. I left room below it.`],
    ahead: [n => `${n} wins in a row over this pair. I checked it twice.`, n => `You lead them by ${n} straight wins. I will not say it out loud again.`],
    fresh: [() => 'I have an empty page for this pair. I like empty pages.', () => 'No notes on these two. We will write the first ones.'],
    mine: [() => 'My mistake. I know which one.', () => 'I was thinking. That was the problem.', () => 'Mine. I will write it down small.', () => 'I saw it, and then I admired it.'],
    boast: [() => 'That worked on paper too.', () => 'I have waited three pages for that.', () => 'Exactly as drawn. Almost.', () => 'I may underline that one.'],
    yours: [() => 'I have no notes on that. It was just good.', () => 'I am drawing a star beside that one.', () => 'That goes into the book.', () => 'I would not change a thing.'],
    shake: [() => 'I did not write that one down.', () => 'One ball. It means nothing yet.', () => 'It was close. I would try it again.', () => 'You will laugh about it by Friday.'],
    long: [n => `${n} shots. I lost count once and started again.`, n => `${n} shots. That rally needs its own page.`],
    down: [() => 'Two games behind. The page is not full yet.', () => 'I have seen this score turn around. Twice.'],
    level: [() => 'Level. I had left room for that.', () => 'Even again. They have stopped talking to each other.'],
  },
};
const isMate = (id: string | undefined): id is MateId => id !== undefined && Object.hasOwn(MATE_WORDS, id);
const ROUND = new Set([10, 25, 50, 75, 100, 150, 200, 300]);

/** What this partner has to say about this pair, from saved sets only. Where several are true, sets take turns. */
export function memoryOf(from: CourtMates, mate: MateId, rival: string, seq: number): readonly [MemoryId, string | number] | undefined {
  const { world, together } = from, played = Object.hasOwn(together, mate) ? together[mate]! : 0, set = played + 1;
  if (!played) return ['first', 0];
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
  private say(id: MemoryId | MomentId, x: string | number = 0): MateLine {
    this.spoken++; this.last = this.points; this.told.add(id);
    const lines = MATE_WORDS[this.mate][id];
    return { mate: this.mate, id, text: lines[Math.floor(this.seq / 2) % lines.length]!(x) };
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
