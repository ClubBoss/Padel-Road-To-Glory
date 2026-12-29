import type { CSSProperties, ReactNode } from 'react';
import { ArrowRight, Coins, HeartHandshake, Hourglass, Star, Trophy, Unlock, Users, Zap, type LucideIcon } from 'lucide-react';
import { completePortraitsEnabled } from '../waveX2/completePortraits';
import { FACE_ART } from './careerArt';
import { worldFace } from './paintedArt';
import { unifiedAlphaVisualWorldEnabled } from '../visualWorld/visualWorldAssets';
import { resolveX3PairArt } from '../waveX3/waveX3Assets';
import type { Pair } from './lessons';

/** Small pictures that say what a line of text used to say. Every one keeps the full sentence for a screen reader. */
const CHIP: readonly (readonly [RegExp, LucideIcon])[] = [
  [/[×x]\d+ → [×x]\d/, Users], [/sponsor|спонсор|income|доход/i, Coins], [/renown|известност/i, Star], [/fans|fame|фанат|клип|clip/i, Users], [/effort|усили/i, Zap], [/ranking points|очк\S* .*рейтинг/i, Trophy], [/^about|^примерно/i, Hourglass], [/open|откр/i, Unlock], [/partner|напарник/i, HeartHandshake],
];
/** `+3 renown · +5% fans per set` becomes two icons with two numbers. A part without a number or an icon stays silent. */
export function chipsOf(text: string): readonly { icon: LucideIcon; value: string; label: string }[] {
  return text.split(/ · |, (?=\D)/).flatMap(label => {
    const icon = CHIP.find(([test]) => test.test(label))?.[1], value = label.match(/[+×$]*\d+(?:[.,]\d+)*(?:%|\/[hч])?(?: → [+×$]*\d+(?:[.,]\d+)*(?:%|\/[hч])?)?/)?.[0];
    return icon && value ? [{ icon, value, label }] : [];
  });
}
export function Chips({ text, ru, children, named = false }: { text?: Pair; ru: boolean; children?: ReactNode; named?: boolean }) {
  const chips = text ? chipsOf(text[ru ? 1 : 0]) : [];
  if (!chips.length && !children) return null;
  return <span className="cw-chips" data-named={named && !ru || undefined}>{chips.map(c => {
    const label = named && !ru ? (/^sponsor/i.test(c.label) ? "Sponsor income" : /^fame/i.test(c.label) ? "Clip reach" : undefined) : undefined;
    return <span key={c.label} role="img" aria-label={c.label} title={c.label}><c.icon size={15} aria-hidden="true" />{label && <small>{label}</small>}<b className="x2-num">{c.value}</b></span>;
  })}{children}</span>;
}
/** Sets won and lost against one pair as a split bar. */
export function Versus({ won, lost, label }: { won: number; lost: number; label: string }) {
  return <span className="cw-versus" role="img" aria-label={label || `${won}–${lost}`}><b className="x2-num">{won}</b><i style={{ '--part': `${Math.round(won / Math.max(1, won + lost) * 100)}%` } as CSSProperties} /><b className="x2-num">{lost}</b></span>;
}
/** One player of a known pair, or the initial when that portrait does not exist. */
export function PersonArt({ pair, side, name, src }: { pair: string; side: 0 | 1; name: string; src?: string }) {
  const flags = typeof window === 'undefined' ? null : new URLSearchParams(window.location.search);
  const art = src ? undefined : resolveX3PairArt(pair, completePortraitsEnabled(), flags?.get('grand') === '1', flags?.get('floors') === '1', unifiedAlphaVisualWorldEnabled());
  const image = src ?? (art?.kind === 'busts' ? side ? art.b : art.a : worldFace(name) ?? (worldFace('Ana') ? FACE_ART[name] : undefined));
  return image ? <img className="cw-person" src={image} alt="" width={40} height={40} loading="lazy" decoding="async" /> : <span className="cw-person" aria-hidden="true">{name.charAt(0)}</span>;
}
/** The last cup run as a bracket: semi-final, final and the trophy at the end. */
export function Bracket({ legs, art, ru }: { legs: readonly { rival: string; score: string; won: boolean }[]; art: ReactNode; ru: boolean }) {
  const champion = legs.length === 2 && legs.every(l => l.won), name = (i: number) => ru ? ['Полуфинал', 'Финал'][i]! : ['Semi-final', 'Final'][i]!;
  return <div className="cw-bracket" role="img" aria-label={`${ru ? 'Прошлый раз' : 'Last time'}: ${legs.map((l, i) => `${name(i)}, ${l.rival} ${l.score}`).join('; ')}`}>
    {[0, 1].map(i => { const leg = legs[i]; return <span key={i} data-won={leg ? leg.won : undefined}>{leg ? <><PersonArt pair={leg.rival} side={0} name={leg.rival} /><b className="x2-num">{leg.score}</b></> : <b>–</b>}<ArrowRight size={16} aria-hidden="true" /></span>; })}
    <span data-cup={champion || undefined}>{art}</span></div>;
}
