import { PARTNERS_CATALOG } from '../../content/catalogs/gameCatalog';
import type { DeltaState } from '../w19/deltaEngine';
import { partnerPortrait } from '../waveX2/PlaytestKit';
import type { WorldBlock } from './model';
import { titleName } from './view';

/**
 * The first words after hours away. The partner picks up exactly where the career stopped: the closest set still open with the
 * next pair, a title just won, a run. Read from saved facts, shown once with the summary of the absence, never settled. Nobody
 * names a plan or claims something the game did not do. English only for now.
 */
export const HOURS_FOR_A_WORD = 4;
const HOUR = 3_600_000;
export type MorningId = 'keys' | 'days' | 'title' | 'near' | 'closer' | 'debt' | 'run' | 'lost' | 'won';
export type Morning = Readonly<{ id: MorningId; who: string; n: number; score: string; /** The first score of a losing run, when the last one is better. */ first?: string; /** The exact won title and teammate, when known. */ titleLabel?: string; titlePartner?: string }>;
type Line = (m: Morning) => string;
type Mate = 'partner_mateo' | 'partner_sofia' | 'partner_lucas';

export const MORNING: Readonly<Record<MorningId, Readonly<Record<Mate, readonly Line[]>>>> = {
  // The bank finished paying for the next home in these hours; `who` is the home.
  keys: {
    partner_mateo: [m => `The bank did it while you were out: ${m.who} is paid for. Go and see!`, m => `${m.who} is yours if you want it. I already picked my chair.`],
    partner_sofia: [m => `You rested, the bank worked. ${m.who} is paid for.`, m => `The money for ${m.who} is there. Pack.`],
    partner_lucas: [m => `I did the sums twice. There is enough for ${m.who}.`, m => `Enough money for ${m.who}. I have boxes, and tape, naturally.`] },
  days: {
    partner_mateo: [m => `${m.n} days! I kept your place on the bench. ${m.who} are waiting.`, m => `${m.n} days without padel. How did you survive? Come, ${m.who} are free.`],
    partner_sofia: [m => `${m.n} days. ${m.who} did not get any easier while you rested.`, m => `There you are. ${m.n} days is enough holiday for anyone.`],
    partner_lucas: [m => `${m.n} days. I counted, there was nothing else to do.`, m => `Good to see you. ${m.who} are still on the board, right where you left them.`] },
  title: {
    partner_mateo: [() => 'That title looks good on your shelf. Time for another?', m => `Your cup is still there. Next: ${m.who}.`],
    partner_sofia: [() => 'Enjoy your cup. There are more of them.', m => `Your title is earned. ${m.who} are up next.`],
    partner_lucas: [() => 'A new title on your record. I like that page.', m => `One cup higher on your shelf. ${m.who} are next.`] },
  near: {
    partner_mateo: [m => `${m.score}. One game short! Want another go?`, m => `That ${m.score} was close. ${m.who} got away with one.`],
    partner_sofia: [m => `${m.score}. Close enough to try again. Get your racket.`, m => `${m.who} think ${m.score} was the end of it. It was not.`],
    partner_lucas: [m => `${m.score}. One bounce, maybe two. Let us go and collect them.`, m => `I looked at ${m.score} again, this time with coffee. It is not a big number.`] },
  closer: {
    partner_mateo: [m => `${m.first} the first time, ${m.score} the last. They can hear us coming.`, m => `${m.n} losses, but look: ${m.first}, then ${m.score}. I like where this goes.`],
    partner_sofia: [m => `${m.first}, then ${m.score}. ${m.who} have noticed it too.`, m => `First ${m.first}. Now ${m.score}. They have to work for it these days.`],
    partner_lucas: [m => `${m.first} at the start, ${m.score} now. I wrote it on the wall.`, m => `From ${m.first} to ${m.score}. Slow, but in the right direction.`] },
  debt: {
    partner_mateo: [m => `${m.who} have had ${m.n} in a row. That is a debt, and I hate debts.`, m => `${m.n} in a row to ${m.who}. New day, new balls.`],
    partner_sofia: [m => `${m.n} losses to ${m.who}. I slept badly. Good.`, m => `${m.who} again. I want them to stop smiling.`],
    partner_lucas: [m => `${m.who} won ${m.n} in a row. Nobody wins them all.`, m => `${m.n} in a row. Statistically, they are getting nervous.`] },
  run: {
    partner_mateo: [m => `${m.n} wins in a row. I am wearing the same socks. Do not ask.`, m => `${m.n} in a row! ${m.who} must have heard by now.`],
    partner_sofia: [m => `${m.n} in a row. Let us not be the ones who stop it.`, m => `${m.n} wins. ${m.who} want to be the end of the story. No.`],
    partner_lucas: [m => `${m.n} in a row. I am trying not to mention it.`, m => `Still ${m.n} in a row. It did not go away while you were gone.`] },
  lost: {
    partner_mateo: [m => `The last score is old news. ${m.who} today?`, () => 'I am here, you are here, the court is free. What else do we need?'],
    partner_sofia: [() => 'I do not want to end on a loss. Do you?', m => `The last one was theirs. ${m.who} get us awake this time.`],
    partner_lucas: [() => 'The last one is played. The next one is not.', m => `I have forgotten the last set. Mostly. ${m.who}?`] },
  won: {
    partner_mateo: [m => `You left as a winner. ${m.who} are next, and I feel good.`, () => 'A win on the board. That is a good way to come back.'],
    partner_sofia: [m => `Good win last time. ${m.who} are next.`, () => 'My arms are fresh. Are yours?'],
    partner_lucas: [m => `A win, a rest. ${m.who} now?`, () => 'Good, you are back. I was running out of things to tape.'] },
};

/** Where the career stopped, as one fact. `rival` is the pair of the next set. */
export function morningOf(world: Pick<WorldBlock, 'seq' | 'rivals' | 'titles' | 'streak' | 'mates'> | undefined, rival: string | undefined, awayMs: number, /** The home the bank finished paying for meanwhile. */ home?: string): Morning | undefined {
  if (!world || !world.seq || !rival || awayMs < HOURS_FOR_A_WORD * HOUR) return undefined;
  const say = (id: MorningId, n = 0, score = ''): Morning => ({ id, who: rival, n, score });
  const days = Math.floor(awayMs / (24 * HOUR)), met = world.rivals[rival], run = world.streak?.[0] ?? 0;
  if (home) return { ...say('keys'), who: home };
  if (days >= 3) return say('days', days);
  const title = world.titles.at(-1);
  if (title?.[1] === world.seq) return { ...say('title',0,`${title[3]}:${title[4]}`), titleLabel:titleName(title[0])[0].replace(': club title',' title'), titlePartner:world.mates?.[title[0]] };
  // A long losing run: whether it is getting closer comes first, and the closest set takes turns with the size of the debt.
  const [, , ours, theirs] = met?.last ?? [], opening = met?.first;
  if (met && met.run <= -3 && opening && !opening[1] && ours! > opening[2] && theirs! - ours! < opening[3] - opening[2] && world.seq % 2) return { ...say('closer', -met.run, `${ours}:${theirs}`), first: `${opening[2]}:${opening[3]}` };
  if (met && met.run <= -3 && world.seq % 4 === 2) return say('debt', -met.run);
  if (met && met.run < 0 && met.near && met.near[3] - met.near[2] === 1) return say('near', 0, `${met.near[2]}:${met.near[3]}`);
  if (met && met.run <= -2) return say('debt', -met.run);
  if (run >= 3) return say('run', run);
  const last = Object.values(world.rivals).find(r => r.last[0] === world.seq)?.last;
  return last && say(last[1] ? 'won' : 'lost');
}
const mateOf = (partner: string): Mate => Object.hasOwn(MORNING.won, partner) ? partner as Mate : 'partner_mateo';
/** The same words for the whole absence, other ones after the next set. */
export const morningWords = (m: Morning, partner: string, seq: number) => {
  if (m.id === 'title' && m.titleLabel) {
    const name = m.titlePartner && PARTNERS_CATALOG[m.titlePartner]?.name.split(' ')[0];
    const shared = m.titlePartner === partner && Boolean(name);
    const moment = shared ? `Our ${m.titleLabel}, ${m.score}.` : `Your ${m.titleLabel}, ${m.score}${name ? ' with '+name : ''}.`;
    // Historical ownership is known only from the saved title's teammate key.
    const tail = { partner_mateo: ' I like that score!', partner_sofia: ' On to the next one.', partner_lucas: ' A page worth keeping.' }[mateOf(partner)];
    return moment + tail;
  }
  const lines = MORNING[m.id][mateOf(partner)];
  return lines[(m.id === 'closer' ? seq >> 1 : seq) % lines.length]!(m);
};

export function MorningWord({ state, world, rival, awayMs, home }: { home?: string; state: DeltaState; world: WorldBlock | undefined; rival?: string; awayMs: number }) {
  const m = morningOf(world, rival, awayMs, home), partner = state.athlete.selectedPartnerId;
  if (!m) return null;
  return <figure className="cw-voice" data-testid="cw-morning" data-fact={m.id}><img className="cw-face" src={partnerPortrait(partner, true)} alt="" width={52} height={52} decoding="async" />
    <blockquote>{morningWords(m, partner, world!.seq)}</blockquote><figcaption>{PARTNERS_CATALOG[partner]?.name.split(' ')[0]}</figcaption></figure>;
}

export type DayLight = 'morning' | 'day' | 'evening' | 'night';
/** The light in the room by the clock of the phone. The rooms are painted in the evening. */
export const dayLight = (hour: number): DayLight => hour < 6 || hour >= 22 ? 'night' : hour < 10 ? 'morning' : hour < 17 ? 'day' : 'evening';
