import { paintedProp } from './paintedArt';

/**
 * The raffle racket: pink, with a duck on it. A keepsake of the story and never an item, so it has no slot, value or strength.
 * Under the sticker are the marks of the four schools; how much of them shows follows the chapters already watched.
 */
export type Peel = 0 | 1 | 2 | 3;
/** The home wall never runs ahead of the story: only watched chapters lift the sticker. */
export const peelAfter = (watched: number): Peel => watched >= 7 ? 3 : watched >= 4 ? 2 : watched >= 3 ? 1 : 0;
/** The chapter in which the sticker last moved, which is the one to see again from the wall. */
export const PEEL_CHAPTER: Readonly<Record<Peel, number>> = { 0: 0, 1: 2, 2: 3, 3: 6 };
/** After the last chapter the racket belongs to somebody else, and the only ticket of the raffle hangs in its place. */
export const GIVEN_AWAY = 12;

const HOLES = [28, 42, 56, 70, 84, 98].flatMap(y => [36, 48, 60, 72, 84].map(x => [x, y] as const)).filter(([x, y]) => ((x - 60) / 36) ** 2 + ((y - 63) / 46) ** 2 < 1);
const DUCK: Readonly<Record<Peel, string>> = { 0: 'translate(60 64)', 1: 'translate(66 58) rotate(13)', 2: 'translate(66 46) rotate(22) scale(.8)', 3: 'translate(61 122) rotate(-9) scale(.52)' };

export function DuckRacket({ peel }: { peel: Peel }) {
  const own = paintedProp(`duck-${peel}`);
  if (own) return <img src={own} alt="" data-peel={peel} decoding="async" draggable={false} />;
  return <svg viewBox="0 0 120 200" aria-hidden="true" data-peel={peel}>
    <path d="M52 118h16l4 14-4 60a5 5 0 0 1-5 4h-6a5 5 0 0 1-5-4l-4-60z" fill="#5a3a3f" stroke="#2c1a18" strokeWidth="3" />
    <path d="M51 146h18M51 156h18M52 166h16M52 176h16" stroke="#8a5f60" strokeWidth="3" />
    <path d="M60 8c30 0 48 24 48 54 0 28-16 46-30 62H42C28 108 12 90 12 62 12 32 30 8 60 8z" fill="#f08bb0" stroke="#2c1a18" strokeWidth="4" />
    <path d="M60 15c26 0 41 21 41 47 0 24-14 40-26 55H45C33 102 19 86 19 62c0-26 15-47 41-47z" fill="#f7aac6" />
    {HOLES.map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="2" fill="#c65f88" />)}
    {peel > 0 && <g fill="none" stroke="#fff7e2" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M31 83q5-7 10 0t10 0M31 91q5-7 10 0t10 0" />
      {peel > 1 && <path d="M76 95c-9-5-4-13 0-20 1 5 9 9 7 15-1 4-4 5-7 5z" />}
      {peel > 2 && <><path d="M32 42h15q6-1 4-6M32 50h22M32 58h12" /><path d="M69 55l10-17 10 17zM75 45l4 3 4-3" /></>}
    </g>}
    <g transform={DUCK[peel]} strokeLinejoin="round">
      <path d="M-26 6c0-8 6-10 13-9-6-6-5-20 8-21 11-1 17 7 15 16 6 3 14 2 19-4 4 17-6 34-27 34-17 0-28-6-28-16z" fill="#fff" stroke="#fff" strokeWidth="9" />
      <path d="M-26 6c0-8 6-10 13-9-6-6-5-20 8-21 11-1 17 7 15 16 6 3 14 2 19-4 4 17-6 34-27 34-17 0-28-6-28-16z" fill="#ffd33d" stroke="#2c1a18" strokeWidth="2.5" />
      <path d="M-14-15l-14 3 6 7 10-2z" fill="#ff8a3d" stroke="#2c1a18" strokeWidth="2" /><circle cx="-4" cy="-15" r="2.6" fill="#2c1a18" />
      <path d="M-3 5c8 6 18 4 22-4 0 11-15 17-22 4z" fill="#f0b21f" />
      {peel === 1 && <path d="M-28 10l14 13-15-1z" fill="#e9e2d2" stroke="#2c1a18" strokeWidth="1.5" />}
    </g>
  </svg>;
}
export function RaffleTicket() {
  const own = paintedProp('ticket');
  if (own) return <img src={own} alt="" decoding="async" draggable={false} />;
  return <svg viewBox="0 0 120 200" aria-hidden="true"><g transform="rotate(-6 60 90)"><path d="M14 50h92v22a9 9 0 0 0 0 18v40H14V90a9 9 0 0 0 0-18z" fill="#ffe7b0" stroke="#2c1a18" strokeWidth="4" /><path d="M24 60h72M24 120h72" stroke="#c46a52" strokeWidth="4" strokeDasharray="6 5" />
    <text x="60" y="108" textAnchor="middle" fontSize="40" fontWeight="800" fill="#c23f4e">1</text></g><circle cx="60" cy="44" r="6" fill="#c23f4e" stroke="#2c1a18" strokeWidth="2" /></svg>;
}
/** The photo at the Arena: a net, two shadows, and one of them is bent almost to the floor. */
export function LostPair({ score }: { /** What Rosa writes into the oldest empty square. */ score?: string }) {
  const own = paintedProp('lost-pair');
  return <svg viewBox="0 0 320 224" aria-hidden="true"><path d="M0 0h320v224H0z" fill="#e8d3a4" />{own ? <image href={own} x="12" y="12" width="296" height="164" /> : <><path d="M12 12h296v164H12z" fill="#8d8568" /><path d="M12 112h296v64H12z" fill="#6d6b58" />
    <path d="M40 24v90M110 20v94M210 20v94M280 24v90M12 62h296" stroke="#c9bd92" strokeWidth="2" opacity=".6" /><path d="M12 142h296" stroke="#e8d3a4" strokeWidth="5" /><path d="M12 150h296M12 158h296M12 166h296" stroke="#cbbf98" strokeWidth="1.5" opacity=".7" />
    <g fill="#2b2a2c"><circle cx="196" cy="54" r="13" /><path d="M180 72q16-8 32 0l6 38-8 40h-12l-3-30-5 30h-12l-4-42z" /><path d="M206 76l28-30 7 6-27 36z" /><ellipse cx="244" cy="38" rx="13" ry="17" transform="rotate(35 244 38)" />
      <circle cx="112" cy="122" r="12" /><path d="M118 126q32-14 48 8l4 16h-14l-8-10-8 10h-40l4-10 14-2z" /></g>
    <path d="M12 12l60 0-44 164H12z" fill="#fff5d8" opacity=".14" /></>}
    <path d="M24 202h170" stroke="#8b694b" strokeWidth="2" strokeDasharray="60 8" /><rect x="250" y="183" width="46" height="32" fill={score ? '#fff0a9' : '#f3e4bf'} stroke="#8b694b" strokeWidth="2.5" />
    {score && <text x="273" y="206" textAnchor="middle" fontSize="20" fontWeight="800" fill="#3a2418" transform="rotate(-5 273 200)">{score}</text>}</svg>;
}
