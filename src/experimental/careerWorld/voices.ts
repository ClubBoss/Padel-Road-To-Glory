import type { RivalMemory, SetFact, WorldBlock } from './model';

/**
 * Somebody says one thing about the set that was just played: the pair across the net, the partner or the club's mentor.
 * Only a fact worth a word is spoken of (a long run, a revenge, a comeback, a slump), with its own number. Most sets
 * pass in silence. Nobody ever names a plan to play: finding it stays the player's own work. English only for now.
 */
export type VoiceId = 'revenge' | 'comeback' | 'relief' | 'perfect' | 'streak' | 'again' | 'edge' | 'meet' | 'stopped' | 'slump' | 'hold' | 'tease' | 'slipped' | 'zero' | 'inches' | 'crown' | 'round';
export type Said = readonly [seq: number, id: VoiceId, count: number, variant: number];
export type Speaker = 'rival' | 'partner' | 'mentor';
type Line = (n: number) => string;
const PARTNER = ['partner_mateo', 'partner_sofia', 'partner_lucas'] as const;
type Lines = readonly Line[] | Readonly<Record<(typeof PARTNER)[number], readonly Line[]>>;
export const VOICES: Readonly<Record<VoiceId, Readonly<{ by: Speaker; lines: Lines }>>> = {
  crown: { by: 'partner', lines: {
    partner_mateo: [() => 'A title! I hugged the umpire. Was that wrong?', () => 'We did it, you and me. I am calling my mother.', () => 'Put my name small on that trophy. But put it.'],
    partner_sofia: [() => 'I said nothing before, so I say it now: I knew.', () => 'Ours. Hold it for a minute before anyone takes a photo.', () => 'I am not crying. It is the lights.'],
    partner_lucas: [() => 'I wrote one word today: us.', () => 'I left this page empty for a long time.', () => 'I have the score, the date and no more words.'] } },
  round: { by: 'partner', lines: {
    partner_mateo: [n => `${n} sets together. I would do every one again. Even the bad ones.`, n => `That was number ${n} for the two of us. Who brings the cake?`],
    partner_sofia: [n => `${n} sets together. You may keep me.`, n => `Number ${n} together. I stopped looking at other partners.`],
    partner_lucas: [n => `${n} sets together. My longest list.`, n => `Number ${n} together. I had to buy a new notebook.`] } },
  revenge: { by: 'rival', lines: [n => `We beat you ${n} times in a row. You came back anyway.`, n => `${n} in a row were ours. This one is all yours.`, () => 'We were already used to winning this. Annoying. Well played.', n => `It took ${n} defeats to teach you that? Worth it.`] },
  comeback: { by: 'partner', lines: {
    partner_mateo: [n => `${n} games down and nobody left early. Good people here.`, () => 'I had my speech for losing ready. Now I need another one.'],
    partner_sofia: [n => `Down by ${n}. I stopped counting and started running.`, () => 'I like it when they start celebrating too soon.'],
    partner_lucas: [n => `From ${n} down. I checked the board twice.`, () => 'They slowed down. We did not. That is all it was.'] } },
  relief: { by: 'partner', lines: {
    partner_mateo: [n => `${n} losses, and then this. I am buying the coffee.`, () => 'See? The door was only heavy, not locked.'],
    partner_sofia: [n => `After ${n} of those I needed this one. You too, I think.`, () => 'Finally. Now I can admit I was worried.'],
    partner_lucas: [n => `${n} lost, one won. I will take the one.`, () => 'Good. We can stop being polite in the car.'] } },
  perfect: { by: 'rival', lines: [() => 'Not one game. We should pay you for the lesson.', () => 'We came, we saw, we picked up balls.', () => 'Zero. Please do not tell the club.', () => 'Were we on the same court? It felt like no.'] },
  streak: { by: 'mentor', lines: [n => `${n} wins in a row. Now everybody prepares for you.`, n => `${n} running. Enjoy it, and do not trust it.`, n => `People wrote ${n} on the club board without being asked.`] },
  again: { by: 'rival', lines: [n => `${n} in a row to you. We have started booking you as a hobby.`, n => `You again. That makes ${n}. We are not counting, honestly.`, n => `${n} straight. My mother asks about you now.`] },
  edge: { by: 'rival', lines: [() => 'One game. One! We will think about it all week.', () => 'That could have gone either way. It went yours.', () => 'Closer than you would like. Closer than we would like, too.'] },
  meet: { by: 'rival', lines: [n => `Set number ${n} between us. We should have a table here.`, n => `${n} sets together. Some friendships see less of each other.`] },
  stopped: { by: 'rival', lines: [n => `${n} wins, and we are the ones who stopped it. Nice evening.`, n => `So that was the famous run of ${n}. It was a good one.`] },
  slump: { by: 'partner', lines: {
    partner_mateo: [n => `${n} in a row. I have had worse months. I am still here.`, () => 'We lost a set, not each other. Tomorrow, same court.'],
    partner_sofia: [n => `${n} now. I am angry too. Good, we can use that.`, () => 'I do not want a break. I want the next one.'],
    partner_lucas: [n => `${n} losses. Every one was shorter to explain than the last.`, () => 'Nothing is broken. It only feels like it.'] } },
  hold: { by: 'mentor', lines: [n => `${n} losses in a row. Every name on that wall has a page like this.`, () => 'Come early tomorrow. We will hit some balls and say nothing.', n => `${n}. It is a number, not a verdict.`] },
  tease: { by: 'rival', lines: [n => `That is ${n} in a row for us. Same time next week?`, n => `${n} straight. We are starting to look forward to you.`, n => `${n}! Leave us your racket, it will save time.`, () => 'You keep coming back. Honestly, we respect it.'] },
  slipped: { by: 'partner', lines: {
    partner_mateo: [n => `We were ${n} games up. I will be thinking about that one.`, () => 'We had it in our hands. Next time we close them.'],
    partner_sofia: [n => `${n} up and we let them breathe. Never again.`, () => 'That was ours. I do not like giving things away.'],
    partner_lucas: [n => `Ahead by ${n}, and then we were not. I saw it happen slowly.`, () => 'We started protecting it. That is when it left.'] } },
  zero: { by: 'mentor', lines: [() => 'Nothing on the board. So nothing to protect next time. Go and play.', () => 'I lost like that once. I remember it better than my titles.', () => 'A clean zero. At least it is easy to improve.'] },
  inches: { by: 'partner', lines: {
    partner_mateo: [() => 'One game. That is a ball on the tape, no more.', n => n ? 'They win too often, but never by much. That can change.' : 'If we play them ten times, that is five each. I am sure.'],
    partner_sofia: [() => 'One game short. I want them again.', () => 'That close? I will not sleep. Good.'],
    partner_lucas: [() => 'One game apart. They know it as well.', () => 'We lost that by the width of a line.'] } },
};
export const voiceIds = Object.keys(VOICES) as VoiceId[];
const linesOf = (id: VoiceId, partner: string | undefined): readonly Line[] => {
  const lines = VOICES[id].lines;
  return Array.isArray(lines) ? lines as readonly Line[] : (lines as Record<string, readonly Line[]>)[partner && Object.hasOwn(lines, partner) ? partner : 'partner_mateo']!;
};
export const speak = ([, id, count, variant]: Said, partner: string | undefined): string => { const lines = linesOf(id, partner); return lines[variant % lines.length]!(count); };

/** The biggest lead in games on the way to a lost set. */
export function lostLead(path: string): number {
  let diff = 0, lead = 0;
  for (const game of path.split('/').filter(Boolean)) { diff += game.at(-1) === 'a' ? 1 : -1; lead = Math.max(lead, diff); }
  return lead;
}
export type Before = Readonly<{ rival: RivalMemory | undefined; /** Losses in a row before this set. */ slump: number; /** Wins in a row before this set. */ run: number; said?: Said }>;
/** Runs worth a word: the first ones, then only the ones people would write down. */
const round = (n: number) => [5, 10, 15, 25].includes(n) || n > 0 && n % 50 === 0;
/** What the set deserves to hear, strongest first. `gap` is the deficit that was closed, `lead` the lead that was lost. */
export function voiceFor(f: SetFact, before: Before, facts: Readonly<{ met: number; gap: number; lead: number; /** A new title. */ crown?: boolean; /** Sets with this partner, this one included. */ together?: number }>): readonly [VoiceId, number] | undefined {
  const run = before.rival?.run ?? 0, tight = Math.abs(f.gamesFor - f.gamesAgainst) === 1;
  // Mateo counts the meetings: far behind, a close defeat is not "five each".
  const [won, lost] = Object.values(before.rival?.plans ?? {}).reduce((n, [w, l]) => [n[0] + w, n[1] + l], [0, 1]), behind = lost - won > 2 && won / (won + lost) < .4;
  const pairSets = facts.together ?? 0, shared = (pairSets === 10 || pairSets > 0 && pairSets % 25 === 0);
  const all: readonly (readonly [boolean, VoiceId, number])[] = f.won ? [
    [Boolean(facts.crown), 'crown', 0], [shared, 'round', pairSets],
    [run <= -2, 'revenge', -run], [before.slump >= 3, 'relief', before.slump], [facts.gap >= 2, 'comeback', facts.gap],
    [round(before.run + 1), 'streak', before.run + 1], [f.gamesAgainst === 0 && before.rival?.best?.[3] !== 0, 'perfect', 0],
    [facts.met >= 10 && (facts.met === 10 || facts.met % 25 === 0), 'meet', facts.met], [[4, 8, 15, 30, 60].includes(run + 1), 'again', run + 1], [tight, 'edge', 0],
  ] : [
    [shared, 'round', pairSets],
    [before.run >= 5, 'stopped', before.run], [[3, 5].includes(before.slump + 1), 'slump', before.slump + 1], [[7, 10, 15].includes(before.slump + 1), 'hold', before.slump + 1],
    [run <= -2, 'tease', 1 - run], [facts.lead >= 2, 'slipped', facts.lead], [f.gamesFor === 0, 'zero', 0], [tight, 'inches', Number(behind)],
  ];
  // The same person never makes the same remark after two sets in a row, unless its number is the news.
  const hit = all.find(([ok, id, n]) => ok && !((n === 0 || id === 'inches') && before.said?.[0] === f.seq - 1 && before.said[1] === id));
  return hit && [hit[1], hit[2]];
}
export const remember = (seq: number, voice: readonly [VoiceId, number]): Said => [seq, voice[0], voice[1], seq % 12];
/** These two count games of one set, so the very first sets can have a number above their own. Every other number counts sets. */
const IN_GAMES: readonly VoiceId[] = ['slipped', 'comeback'];
export const validSaid = (x: unknown, seq: number): x is Said => Array.isArray(x) && x.length === 4 && Number.isSafeInteger(x[0]) && x[0] >= 1 && x[0] <= seq && voiceIds.includes(x[1]) &&
  Number.isSafeInteger(x[2]) && x[2] >= 0 && x[2] <= (IN_GAMES.includes(x[1]) ? 99 : seq) && Number.isSafeInteger(x[3]) && x[3] >= 0 && x[3] < 12;
/** Losses in a row over all pairs. */
export const slumpAfter = (world: Pick<WorldBlock, 'slump'>, won: boolean) => won ? 0 : (world.slump ?? 0) + 1;
