/** Authors the four interiors of homes 5–8 from the project's own Court Loft plate.
 * The room shell, camera, athlete spot and hotspots stay; walls, floor, windows and all furniture are redrawn.
 * Run: node scripts/home-interiors/render.mjs <outDir>  → four 900×900 PNGs (convert to WebP before shipping). */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const out = process.argv[2] ?? 'home-interiors-out';
const loft = 'data:image/webp;base64,' + readFileSync(new URL('../../public/assets/unified-career/room-3.webp', import.meta.url)).toString('base64');

// Room space: u runs along the right wall, v along the left wall (0–10), z is up. Same isometric camera as the loft.
const P = (u, v, z = 0) => [500 + (u - v) * 47.3, 497 + (u + v) * 22.9 - z * 47];
const pts = list => list.map(p => p.map(n => n.toFixed(1)).join(',')).join(' ');
const INK = '#23140f';
const mix = (hex, to, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - k) + parseInt(to.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
const lite = (c, k) => mix(c, '#fff0cf', k), dark = (c, k) => mix(c, '#160d12', k);
const poly = (list, fill, stroke = INK, w = 2, extra = '') => `<polygon points="${pts(list)}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" stroke-linejoin="round" ${extra}/>`;
const line = (list, stroke, w = 2, extra = '') => `<polyline points="${pts(list)}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" ${extra}/>`;
const top = (u, v, w, d, z, fill, stroke, sw, extra) => poly([P(u, v, z), P(u + w, v, z), P(u + w, v + d, z), P(u, v + d, z)], fill, stroke, sw, extra);
/** Face looking toward the left viewer (v+), and the one toward the right viewer (u+). */
const faceV = (u, v, w, z, h, fill, stroke, sw, extra) => poly([P(u, v, z), P(u + w, v, z), P(u + w, v, z + h), P(u, v, z + h)], fill, stroke, sw, extra);
const faceU = (u, v, d, z, h, fill, stroke, sw, extra) => poly([P(u, v, z), P(u, v + d, z), P(u, v + d, z + h), P(u, v, z + h)], fill, stroke, sw, extra);
const box = (u, v, z, w, d, h, c) => faceV(u, v + d, w, z, h, dark(c, .18)) + faceU(u + w, v, d, z, h, dark(c, .42)) + top(u, v, w, d, z + h, lite(c, .14)) + line([P(u, v + d, z + h), P(u + w, v + d, z + h), P(u + w, v, z + h)], lite(c, .42), 1.5);
const shadow = (u, v, w, d) => top(u, v, w, d, 0, '#120a0e', 'none', 0, 'opacity=".34"');
const cyl = (u, v, z, r, h, c) => { const [x, y] = P(u, v, z), [, y2] = P(u, v, z + h), rx = r * 60, ry = r * 29;
  return `<path d="M${x - rx} ${y}V${y2}H${x + rx}V${y}A${rx} ${ry} 0 0 1 ${x - rx} ${y}Z" fill="url(#cyl)" stroke="${INK}" stroke-width="2"/><path d="M${x - rx} ${y}V${y2}H${x + rx}V${y}A${rx} ${ry} 0 0 1 ${x - rx} ${y}Z" fill="${c}" opacity=".72"/><ellipse cx="${x}" cy="${y2}" rx="${rx}" ry="${ry}" fill="${lite(c, .2)}" stroke="${INK}" stroke-width="2"/>`; };
const ball = (u, v, z, r = 7) => { const [x, y] = P(u, v, z); return `<circle cx="${x}" cy="${y}" r="${r}" fill="#d8e64a" stroke="${INK}" stroke-width="1.5"/><path d="M${x - r * .8} ${y - r * .2}Q${x} ${y - r * .9} ${x + r * .8} ${y - r * .2}" stroke="#f7ffd0" fill="none" stroke-width="1.5"/>`; };
const glow = (x, y, r, c = '#ffd98a', o = .5) => `<radialGradient id="g${x | 0}_${y | 0}"><stop stop-color="${c}" stop-opacity="${o}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient><circle cx="${x}" cy="${y}" r="${r}" fill="url(#g${x | 0}_${y | 0})"/>`;
/** Drawing plane on a wall: x along the wall in room units, y up. */
const R = (x, y) => P(x, 0, y), L = (x, y) => P(0, x, y);
const onR = (x, y, w, h, fill, stroke, sw, e) => poly([R(x, y), R(x + w, y), R(x + w, y + h), R(x, y + h)], fill, stroke, sw, e);
const onL = (x, y, w, h, fill, stroke, sw, e) => poly([L(x, y), L(x + w, y), L(x + w, y + h), L(x, y + h)], fill, stroke, sw, e);
const inR = (inner, x, y, w, h, id) => `<clipPath id="${id}"><polygon points="${pts([R(x, y), R(x + w, y), R(x + w, y + h), R(x, y + h)])}"/></clipPath><g clip-path="url(#${id})">${inner}</g>`;
const racket = (wall, x, y, c, k = 1) => { const [a, b] = wall(x, y); return `<g transform="translate(${a} ${b}) scale(${k})"><path d="M-3 0h6v26h-6z" fill="#2b2b30" stroke="${INK}" stroke-width="1.5"/><path d="M0-44c17 0 22 14 18 27C15-7 8 0 0 2-8 0-15-7-18-17c-4-13 1-27 18-27Z" fill="${c}" stroke="${INK}" stroke-width="2"/><g fill="${dark(c, .45)}">${[-32, -23, -14].flatMap(q => [-8, 0, 8].map(p => `<circle cx="${p}" cy="${q}" r="1.8"/>`)).join('')}</g><path d="M-11-34q4-6 10-7" stroke="#fff8" fill="none" stroke-width="2"/></g>`; };
const plant = (u, v, s = 1, pot = '#b5663a') => { const [x, y] = P(u, v, .9 * s); return shadow(u - .4, v - .4, .9, .9) + cyl(u, v, 0, .36 * s, .85 * s, pot) + `<g transform="translate(${x} ${y}) scale(${s})" stroke="#17301f" stroke-width="1.6">${[-70, -46, -24, 0, 22, 45, 68].map((a, i) => `<path transform="rotate(${a})" d="M0 0Q-13 ${-44 - i % 3 * 9} 0 ${-84 - i % 2 * 14}Q13 ${-44 - i % 3 * 9} 0 0Z" fill="${['#3f7d4a', '#569a55', '#2f6741'][i % 3]}"/><path transform="rotate(${a})" d="M0-6V-70" stroke="#a8cf80" stroke-width="1"/>`).join('')}</g>`; };
const sofa = (u, v, w, d, c, cushion) => shadow(u - .1, v, w + .5, d + .4) + box(u, v, 0, .75, d, 1.75, c) + box(u + .75, v, 0, w - .75, d, .75, c) + box(u + .75, v, .75, w - .8, d / 2 - .04, .28, lite(c, .1)) + box(u + .75, v + d / 2, .75, w - .8, d / 2 - .02, .28, lite(c, .1)) + box(u, v - .45, 0, w, .45, 1.2, c) + box(u, v + d, 0, w, .45, 1.2, c) + box(u + .8, v + .2, 1.03, .35, .9, .7, cushion) + box(u + .8, v + d - 1.1, 1.03, .35, .9, .7, cushion);
const lamp = (u, v, h, c) => { const [x, y] = P(u, v, h); return line([P(u, v), P(u, v, h)], '#c99a54', 4) + glow(x, y, 95) + `<path d="M${x - 17} ${y - 24}h34l9 32h-52z" fill="${c}" stroke="${INK}" stroke-width="2"/>`; };

/** A woven rug in the manner of homes 2–4: fringe, border teeth and a row of stepped diamonds. */
const rug = (u, v, w, d, base, edge, a, b) => {
  const teeth = (from, to, du, dv, n, c) => Array.from({ length: n }, (_, i) => { const x = from[0] + (to[0] - from[0]) * i / n, y = from[1] + (to[1] - from[1]) * i / n, sx = (to[0] - from[0]) / n, sy = (to[1] - from[1]) / n; return poly([P(x, y, .02), P(x + sx, y + sy, .02), P(x + sx / 2 + du, y + sy / 2 + dv, .02)], c, 'none', 0); }).join('');
  let s = Array.from({ length: Math.round(d * 5) }, (_, i) => line([P(u - .16, v + .1 + i / 5), P(u + w + .16, v + .1 + i / 5)], '#e9d6ad', 2)).join('');
  s += top(u, v, w, d, .01, edge) + top(u + .18, v + .18, w - .36, d - .36, .01, base, a, 2.5) + top(u + .75, v + .75, w - 1.5, d - 1.5, .01, dark(base, .18), b, 2);
  s += teeth([u + .2, v + .72], [u + w - .2, v + .72], 0, -.4, Math.round(w * 2.4), a) + teeth([u + .2, v + d - .72], [u + w - .2, v + d - .72], 0, .4, Math.round(w * 2.4), a) + teeth([u + .72, v + .2], [u + .72, v + d - .2], -.4, 0, Math.round(d * 2.4), b) + teeth([u + w - .72, v + .2], [u + w - .72, v + d - .2], .4, 0, Math.round(d * 2.4), b);
  const n = 3, at = i => d > w ? [u + w / 2, v + .75 + (d - 1.5) * (i + .5) / n] : [u + .75 + (w - 1.5) * (i + .5) / n, v + d / 2], half = Math.min(w, d) / 2 - .85, long = (Math.max(w, d) - 1.5) / n / 2 - .06;
  for (let i = 0; i < n; i++) { const [x, y] = at(i), [ru, rv] = d > w ? [half, long] : [long, half]; for (const [k, c] of [[1, a], [.76, dark(base, .3)], [.52, b], [.26, edge]]) s += poly([P(x - ru * k, y, .02), P(x, y - rv * k, .02), P(x + ru * k, y, .02), P(x, y + rv * k, .02)], c, 'none', 0); }
  return s;
};
const books = (u, v, z, list) => list.map(([w, c], i) => box(u + (.55 - w) / 2, v, z + i * .13, w, .42, .13, c)).join('');
const mug = (u, v, z, c) => cyl(u, v, z, .1, .2, c);
/** Light that falls through a right-wall window onto the floor. Drawn over the furniture with a screen blend. */
const beam = (u, w, c, o, reach = 5.4) => `<polygon points="${pts([P(u, .1), P(u + w, .1), P(u + w - 1.1, reach), P(u - 1.1, reach)])}" fill="${c}" opacity="${o}"/>`;
const sky = (id, stops) => `<linearGradient id="${id}" x2="0" y2="1">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`;
/** A padel court seen from the window: glass box, blue floor, net. */
const court = (x, y, s, floor, lit) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0 90 43 34 72-56 29Z" fill="${floor}" stroke="#e9f1ee" stroke-width="3"/><path d="M17 36-11 50M45 21.500-11 50M62 58 6 14M-28 14.500 17 36" stroke="#e9f1ee" stroke-width="1.8" fill="none" opacity=".75"/><path d="M45 21.500-11 50" stroke="#20343a" stroke-width="5"/><path d="M-56 29V-2L0-31V0M0-31 90 12V43M0 0V-31" stroke="${lit ? '#d9f3ff' : '#cfe0dd'}" stroke-width="2.500" fill="#c8f0ff22"/>${lit ? '<circle cx="-56" cy="-12" r="6" fill="#fffbe0"/><circle cx="90" cy="2" r="6" fill="#fffbe0"/>' : ''}</g>`;

function floorPattern(kind, a, b, edge) {
  let s = top(0, 0, 10, 10, 0, a, 'none', 0);
  if (kind === 'herring') for (let i = 0; i < 20; i++) for (let j = 0; j < 20; j++) { const c = [a, mix(a, b, .5), b, lite(a, .08)][(i * 7 + j * 3 + (i * j) % 5) % 4]; s += (i + j) % 2 ? top(i / 2, j / 2, .5, .25, 0, c, dark(b, .3), .7) + top(i / 2, j / 2 + .25, .5, .25, 0, mix(c, b, .3), dark(b, .3), .7) : top(i / 2, j / 2, .25, .5, 0, lite(c, .06), dark(b, .3), .7) + top(i / 2 + .25, j / 2, .25, .5, 0, c, dark(b, .3), .7); }
  if (kind === 'tile') for (let i = 0; i < 10; i++) for (let j = 0; j < 10; j++) s += top(i, j, 1, 1, 0, [a, lite(a, .12), mix(a, b, .22)][(i * 5 + j * 2) % 3], b, 1.4);
  if (kind === 'marble') for (let i = 0; i < 10; i++) for (let j = 0; j < 10; j++) { s += top(i, j, 1, 1, 0, (i + j) % 2 ? a : b, dark(b, .4), 1); if ((i * 3 + j) % 4 === 0) s += line([P(i + .1, j + .3), P(i + .45, j + .4), P(i + .6, j + .8), P(i + .95, j + .7)], (i + j) % 2 ? '#fff6' : '#b98d4a66', 1.2); }
  if (kind === 'court') { for (let i = 0; i < 10; i++) for (let j = 0; j < 10; j++) if ((i * 7 + j * 5) % 3 === 0) s += top(i, j, 1, 1, 0, lite(a, .05), 'none', 0); s += line([P(1, 1), P(9, 1), P(9, 9), P(1, 9), P(1, 1)], '#eaf4ff', 6) + line([P(1, 5), P(9, 5)], '#eaf4ff', 5) + line([P(5, 1), P(5, 9)], '#eaf4ff', 5); }
  s += line([P(.35, .35), P(9.65, .35), P(9.65, 9.65), P(.35, 9.65), P(.35, .35)], edge, 3);
  return s + poly([P(0, 10), P(10, 10), P(10, 10, -.45), P(0, 10, -.45)], dark(b, .35)) + poly([P(10, 0), P(10, 10), P(10, 10, -.45), P(10, 0, -.45)], dark(b, .55)) + `<polygon points="${pts([P(0, 0), P(10, 0), P(10, 10), P(0, 10)])}" fill="url(#sheen)"/>`;
}
const wainscot = (c, trim) => { let s = poly([[30, 556], [412, 371], [412, 540], [30, 725]], c); for (let i = 0; i < 6; i++) { const x0 = 44 + i * 61, y0 = 718 - (x0 - 30) * .484; s += poly([[x0, y0 - 14], [x0 + 48, y0 - 37], [x0 + 48, y0 - 135], [x0, y0 - 112]], dark(c, .12), dark(c, .5), 1.6) + line([[x0, y0 - 112], [x0 + 48, y0 - 135]], lite(c, .35), 1.4); } return s + line([[30, 556], [412, 371]], trim, 7) + line([[30, 552], [412, 367]], lite(trim, .4), 2) + line([[30, 720], [412, 535]], dark(c, .4), 5); };
const rightWall = (c, trim) => { let s = poly([[591, 104], [940, 272], [940, 709], [591, 540]], c, INK, 2) + `<polygon points="591,104 940,272 940,330 591,162" fill="url(#led)"/>`; return s + line([[591, 534], [940, 703]], trim, 7) + line([[591, 104], [940, 272]], '#ffdf9a', 3); };
const niche = (inner, back) => poly([[133, 334], [318, 246], [318, 401], [133, 488]], back) + `<polygon points="133,334 318,246 318,290 133,378" fill="url(#led)"/>` + inner;

const HOMES = {
  // Coach House: planning room. Tactics wall, court table, racket rack, leather sofa.
  'coach-house': { tint: 'hue-rotate(58deg) saturate(.62) brightness(.86)', floor: ['herring', '#b07a45', '#8a5a32', '#e2c07c'], wains: ['#2c4b3e', '#c79a58'], wall: ['#355a4a', '#7a4d2b'],
    right: () => { let s = onR(2.15, 3, 4.15, 4.3, '#6b4327') + onR(2.35, 3.2, 3.75, 3.9, '#1d3a33', INK, 1.5);
      s += line([R(2.8, 3.6), R(5.6, 3.6), R(5.6, 6.7), R(2.8, 6.7), R(2.8, 3.6)], '#e9f0dc', 3) + line([R(2.8, 5.15), R(5.6, 5.15)], '#e9f0dc', 4) + line([R(4.2, 4.2), R(4.2, 6.1)], '#e9f0dc', 2);
      for (const [x, y, c] of [[3.4, 4.1, '#ffb35c'], [4.9, 4.2, '#ffb35c'], [3.5, 6.1, '#7fd3ff'], [5, 5.9, '#7fd3ff']]) { const [a, b] = R(x, y); s += `<circle cx="${a}" cy="${b}" r="8" fill="${c}" stroke="#0c1c18" stroke-width="2"/>`; }
      s += line([R(3.5, 4.35), R(3.9, 5), R(4.7, 5.75)], '#ffd76a', 3, 'stroke-dasharray="8 6"') + line([R(4.45, 5.8), R(4.72, 5.77), R(4.6, 5.4)], '#ffd76a', 3) + onR(2.6, 2.85, 1.7, .16, '#c79a58');
      const view = `<rect x="560" y="60" width="420" height="640" fill="url(#dusk)"/><path d="M780 420 850 392 960 440V700H780Z" fill="#40614a"/>${court(858, 482, .8, '#2f7e9a', true)}<path d="M780 560q30-40 60-10t60 6 60 20v130H780z" fill="#284d37"/>`;
      return s + onR(6.75, 1.7, 2.35, 5.5, '#6b4327') + inR(view, 6.95, 1.9, 1.95, 5.1, 'cw') + line([R(7.92, 1.9), R(7.92, 7)], '#6b4327', 6) + line([R(6.95, 4.6), R(8.9, 4.6)], '#6b4327', 6); },
    niche: () => niche([['#e0763b', 0], ['#3f97a8', 1], ['#d8b24a', 2], ['#8b3f4d', 3]].map(([c, i]) => racket((x, y) => [x, y], 158 + i * 45, 418 - i * 21, c, 1.12)).join(''), '#4b2f1f'),
    light: () => beam(6.9, 2, '#ffb46a', .3, 7) + beam(1, 0.01, '#fff', 0),
    rug: () => rug(2.9, 4.3, 3.1, 4.9, '#a63a2c', '#4b2a20', '#e9bf6b', '#2f6d74'),
    room: () => sofa(.35, 3.6, 2.3, 3.9, '#8a4a28', '#d8b06a') + shadow(3.3, 5.1, 1.5, 1.2) + [[3.45, 5.25], [4.5, 5.25], [3.45, 6.02], [4.5, 6.02]].map(([u, v]) => box(u, v, 0, .13, .13, .45, '#5a3622')).join('') + box(3.4, 5.2, .45, 1.3, 1, .12, '#8f5c34') + books(3.5, 5.3, .57, [[.55, '#2f6d74'], [.5, '#e9bf6b'], [.46, '#a63a2c']]) + mug(4.4, 5.85, .57, '#f4ead4') + lamp(.8, 2.6, 3.3, '#f4dba4') + `<g>${shadow(6, 1.2, 3.4, 3.1)}${[[6.2, 1.4], [8.9, 1.4], [6.2, 3.8], [8.9, 3.8]].map(([u, v]) => box(u, v, 0, .25, .25, 1.35, '#6b4327')).join('')}${box(6, 1.2, 1.35, 3.4, 3, .22, '#8f5c34')}${top(6.3, 1.5, 2.8, 2.4, 1.59, '#2d86a5', '#eaf4ff', 3)}${line([P(7.7, 1.5, 1.59), P(7.7, 3.9, 1.59)], '#eaf4ff', 2)}${faceU(7.7, 1.5, 2.4, 1.59, .38, '#eaf4ff55', '#eaf4ff', 2)}${ball(6.9, 2.2, 1.75, 6)}${cyl(8.5, 3.1, 1.6, .13, .3, '#ffb35c')}${cyl(6.8, 3.2, 1.6, .13, .3, '#7fd3ff')}</g>` + plant(.9, 9, .95) + `${shadow(7.6, 7.4, 1.3, 1.3)}${cyl(8.2, 8, 0, .5, .95, '#b9925a')}${[[8, 7.9], [8.3, 7.8], [8.1, 8.2], [8.4, 8.1], [8.2, 8]].map(([u, v]) => ball(u, v, 1.05, 9)).join('')}` },
  // Training Villa: daylight, pool terrace view, treadmill, weights, recovery plunge pool.
  'training-villa': { tint: 'saturate(.34) brightness(1.24) hue-rotate(-8deg)', floor: ['tile', '#dccdb1', '#b39f80', '#3a8c92'], wains: ['#4e9a9c', '#f0e3c4'], wall: ['#efe3cb', '#3a8c92'],
    right: () => { const view = `<rect x="560" y="60" width="420" height="680" fill="url(#day)"/><circle cx="700" cy="190" r="26" fill="#fff7cf"/><path d="M590 330q60-34 120 6t120 18 130 46v90H590z" fill="#7aa9b8"/><path d="M590 385 960 560V700L590 540Z" fill="#2ea3b8"/><path d="M600 410l70 32M690 470l90 42M800 505l80 38M640 470l50 22" stroke="#bdf0f0" stroke-width="4"/><path d="M590 490 960 668V720H590Z" fill="#e8d9b8"/><path d="M640 540 700 500 850 572 800 612Z" fill="#5fd0d8" stroke="#fff" stroke-width="5"/>` +
        [[660, 480], [885, 545]].map(([x, y]) => `<path d="M${x} ${y}q-8-70 6-130" stroke="#8a6a44" stroke-width="9" fill="none"/>${[-80, -45, -12, 20, 52, 85].map(a => `<path transform="translate(${x + 6} ${y - 130}) rotate(${a})" d="M0 0Q-9-32 0-70 9-32 0 0Z" fill="${a % 2 ? '#3d8a4e' : '#5aa85a'}" stroke="#1d4a2c" stroke-width="1.5"/>`).join('')}`).join('');
      let s = onR(2.15, .45, 7, 6.9, '#f7f0df') + inR(view, 2.35, .65, 6.6, 6.5, 'vw'); for (const x of [4.5, 6.7]) s += line([R(x, .65), R(x, 7.15)], '#f7f0df', 9) + line([R(x + .05, .65), R(x + .05, 7.15)], '#a79a80', 2); return s + line([R(2.8, 6.4), R(3.6, 5)], '#fff9', 5) + line([R(5.1, 6.2), R(6.1, 4.4)], '#fff9', 5); },
    niche: () => niche([0, 1, 2].map(i => { const x = 150 + i * 56, y = 452 - i * 27; return ['#f4f4ee', '#58b0b0', '#f4f4ee', '#e4a35c'].map((c, k) => `<path d="M${x} ${y - k * 17}l38-18v15l-38 18z" fill="${c}" stroke="${INK}" stroke-width="1.6"/>`).join(''); }).join(''), '#c9a878'),
    light: () => beam(2.6, 2, '#fff1c4', .42) + beam(4.8, 2, '#fff1c4', .42) + beam(7, 1.9, '#fff1c4', .42),
    rug: () => rug(4.3, 4.1, 2.7, 4, '#e8dcc0', '#3a8c92', '#58b0b0', '#e4a35c'),
    room: () => `<g>${top(.7, 6.2, 3.4, 3, .02, '#f4ead4')}${top(1, 6.5, 2.8, 2.4, .03, '#1c7f93')}${top(1, 6.5, 2.8, 2.1, .03, '#49c4cf', 'none', 0)}${line([P(1.4, 7, .03), P(1.9, 7.3, .03), P(2.5, 7, .03), P(3, 7.3, .03)], '#d8ffff', 4)}${line([P(1.6, 8, .03), P(2.3, 8.2, .03), P(3, 7.9, .03)], '#d8ffff', 4)}${line([P(3.7, 7.2), P(3.7, 7.2, 1.3), P(3.2, 7.2, 1.1)], '#dfe7ea', 6)}${line([P(3.7, 7.9), P(3.7, 7.9, 1.3), P(3.2, 7.9, 1.1)], '#dfe7ea', 6)}</g>` +
      `${shadow(.4, 1.9, 2, 3.8)}${box(.5, 2, 0, 1.7, .25, .9, '#9a7044')}${box(.5, 5, 0, 1.7, .25, .9, '#9a7044')}${box(.4, 1.8, .9, 1.9, 3.7, .45, '#f3efe4')}${box(.55, 1.9, 1.35, 1.6, .8, .25, '#58b0b0')}${box(.4, 4.3, 1.35, 1.9, .9, .08, '#e4a35c')}` +
      `${shadow(5.6, 1.3, 3.9, 2)}${box(5.7, 1.5, 0, 3.6, 1.5, .4, '#3c434d')}${top(5.95, 1.7, 3.05, 1.1, .41, '#1d2127')}${line([P(6, 1.9, .42), P(8.9, 1.9, .42)], '#4a525e', 2)}${line([P(8.8, 1.5, .4), P(9.1, 1.5, 2.9)], '#d7dde0', 8)}${line([P(8.8, 3, .4), P(9.1, 3, 2.9)], '#d7dde0', 8)}${box(9, 1.5, 2.6, .25, 1.5, .75, '#262b33')}${faceV(9, 3, .25, 2.7, .5, '#59e0d0')}${line([P(9, 1.5, 2.3), P(7.6, 1.5, 2)], '#d7dde0', 6)}${line([P(9, 3, 2.3), P(7.6, 3, 2)], '#d7dde0', 6)}` +
      `${shadow(7.3, 5.2, 2.2, 2.2)}${box(7.6, 5.3, 0, 1.7, .9, .55, '#4a525e')}${box(7.6, 5.3, .75, 1.7, .6, .15, '#79838f')}${[0, 1, 2].map(i => `${cyl(7.85 + i * .55, 5.75, .55, .17, .22, '#2b3038')}${cyl(7.85 + i * .55, 5.5, .9, .15, .22, ['#e4a35c', '#58b0b0', '#d65f4a'][i])}`).join('')}` + plant(9.2, 8.6, .8, '#e9dcc0') },
  // Academy Wing: an indoor practice court with a night view over the academy.
  'academy-wing': { tint: 'hue-rotate(178deg) saturate(.5) brightness(.8)', floor: ['court', '#2866a8', '#1c4474', '#eaf4ff'], wains: ['#26364e', '#9fb7c9'], wall: ['#31445f', '#9fb7c9'],
    right: () => { const view = `<rect x="560" y="60" width="420" height="680" fill="url(#night)"/>${[[620, 170], [660, 210], [720, 175], [770, 230], [835, 225], [900, 270], [690, 250], [870, 310]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.200" fill="#fff"/>`).join('')}<path d="M590 360 960 520V740H590Z" fill="#1c3a3c"/>${court(690, 392, .92, '#2f86c8', true)}${court(822, 462, .92, '#2f86c8', true)}${court(700, 500, .92, '#3a9f86', true)}${[[640, 300], [780, 330], [915, 400]].map(([x, y]) => `<path d="M${x} ${y + 100}V${y}" stroke="#a9b8c4" stroke-width="5"/><path d="M${x - 16} ${y - 8}h32v13h-32z" fill="#fffbe0"/>${glow(x, y, 90, '#fff3c0', .55)}`).join('')}`;
      let s = onR(2.15, 3.1, 7, 4.2, '#8ea6b8') + inR(view, 2.3, 3.25, 6.7, 3.9, 'aw'); for (const x of [4.5, 6.75]) s += line([R(x, 3.25), R(x, 7.15)], '#8ea6b8', 7);
      return s + onR(2.4, .55, 6.5, 2.1, '#26364e') + [0, 1, 2, 3, 4].map(i => onR(2.55 + i * 1.27, .65, 1.15, 1.9, ['#4d7fb0', '#dfe7ea'][i % 2]) + line([R(2.75 + i * 1.27, 2.2), R(3.35 + i * 1.27, 2.2)], '#1b2a3d', 2.5) + line([R(2.75 + i * 1.27, 2), R(3.35 + i * 1.27, 2)], '#1b2a3d', 2.5) + `<circle cx="${R(3.5 + i * 1.27, 1.4)[0]}" cy="${R(3.5 + i * 1.27, 1.4)[1]}" r="3.500" fill="#e8b84a"/>`).join(''); },
    niche: () => niche([[142, 340, '#59c3ff'], [204, 311, '#7fe3a0'], [264, 283, '#ffc66b']].map(([x, y, c], i) => `<path d="M${x} ${y + 24}l48-23v82l-48 23z" fill="#0d1a2a" stroke="#9fb7c9" stroke-width="2"/>${[0, 1, 2, 3].map(k => `<path d="M${x + 7} ${y + 86 - k * 15}l${12 + (k * 13 + i * 9) % 24} ${-(6 + (k * 6 + i * 4) % 11)}" stroke="${c}" stroke-width="5"/>`).join('')}`).join(''), '#17263a'),
    light: () => beam(2.5, 2, '#a9d4ff', .26, 6) + beam(4.7, 2, '#a9d4ff', .26, 6) + beam(6.9, 2, '#a9d4ff', .26, 6),
    room: () => `${shadow(.4, 1.7, 1.6, 6.8)}${[0, 1, 2, 3].map(i => `${box(.4, 1.8 + i * 1.65, 0, 1.3, 1.5, .7, '#44607f')}${box(.4, 1.8 + i * 1.65, .7, .3, 1.5, 1.1, '#5f87b0')}${box(.7, 1.9 + i * 1.65, .7, 1, 1.3, .14, i % 2 ? '#e8b84a' : '#dfe7ea')}`).join('')}` +
      `${line([P(5, 1.1), P(5, 1.1, 1.5)], '#dfe7ea', 8)}${faceU(5, 1.1, 7.8, .15, 1.1, '#0d1a2a66', '#0d1a2a', 1)}${Array.from({ length: 26 }, (_, i) => line([P(5, 1.1 + i * .3, .15), P(5, 1.1 + i * .3, 1.25)], '#dfe7ea88', 1)).join('')}${[.4, .65, .9].map(z => line([P(5, 1.1, z), P(5, 8.9, z)], '#dfe7ea88', 1)).join('')}${line([P(5, 1.1, 1.3), P(5, 8.9, 1.3)], '#ffffff', 7)}${line([P(5, 8.9), P(5, 8.9, 1.5)], '#dfe7ea', 8)}` +
      `${shadow(7.2, 2, 2, 1.9)}${box(7.4, 2.2, .3, 1.5, 1.4, 1.3, '#e07b3c')}${cyl(7.8, 3.7, .2, .22, .1, '#222')}${cyl(8.8, 3.7, .2, .22, .1, '#222')}${box(7.6, 2.4, 1.6, 1.1, 1, .5, '#263241')}${[[7.9, 2.7], [8.2, 2.6], [8.4, 2.9], [8, 3], [8.3, 3.1]].map(([u, v]) => ball(u, v, 2.25, 8)).join('')}${cyl(7.35, 3, 1, .16, .1, '#14181f')}` +
      `${ball(3.2, 7.6, .1, 9)}${ball(3.9, 8.5, .1, 9)}${ball(8.4, 6.2, .1, 9)}${ball(6.9, 7.8, .1, 9)}${shadow(8.3, 7.4, 1.2, 1.2)}${cyl(8.9, 8, 0, .42, .9, '#4d7fb0')}${[[8.7, 7.9], [9, 7.8], [8.9, 8.2]].map(([u, v]) => ball(u, v, 1, 9)).join('')}` },
  // Champion's Estate: marble, fireplace, tall windows over the stadium at sunset.
  'champions-estate': { tint: 'saturate(.55) brightness(.62) contrast(1.12)', floor: ['marble', '#e9dfcb', '#3b3230', '#d9ae5a'], wains: ['#3a2a2c', '#d9ae5a'], wall: ['#4a2f34', '#d9ae5a'],
    right: () => { const view = id => `<rect x="560" y="60" width="420" height="680" fill="url(#gold)"/><path d="M590 400q170-70 370 80v260H590z" fill="#6a4a4a"/><path d="M600 440q160-80 350 60l-20 60q-150-100-320-50z" fill="#d9b48a"/><path d="M612 470q150-60 320 50M618 492q140-46 300 48" stroke="#7a4a40" stroke-width="5" fill="none"/><path d="M600 520 960 640V740H600Z" fill="#35604a"/>${court(id === 'e1' ? 660 : 880, id === 'e1' ? 500 : 560, .8, '#2f7e9a', false)}`;
      const win = (x, id) => onR(x, 1.1, 2, 6.2, '#d9ae5a') + inR(view(id), x + .15, 1.25, 1.7, 5.9, id) + line([R(x + 1, 1.25), R(x + 1, 7.15)], '#d9ae5a', 5) + line([R(x + .15, 5.4), R(x + 1.85, 5.4)], '#d9ae5a', 5) + [x - .28, x + 1.72].map(c => poly([R(c, .7), R(c + .56, .7), R(c + .42, 3.4), R(c + .62, 7.5), R(c - .04, 7.5), R(c + .1, 3.4)], '#8e2f3c') + line([R(c + .2, .8), R(c + .24, 7.3)], '#c25a5c', 3)).join('');
      const [fx, fy] = R(5.6, .9);
      return win(2.35, 'e1') + win(7, 'e2') + onR(4.65, .2, 2.05, 3.1, '#e9dfcb') + onR(4.5, 3.2, 2.35, .35, '#f6eedd') + onR(5, .25, 1.35, 2, '#1c0f10') + glow(fx, fy, 85, '#ff9a3c', .75) + `<path d="M${fx - 24} ${fy + 16}q-10-28 8-46q0 18 12 8q-2-22 10-38q4 24 16 38q6-6 6-14q14 28-4 60z" fill="#ff9a3c"/><path d="M${fx - 10} ${fy + 18}q-4-18 8-30q12 14 10 34z" fill="#ffe27a"/>` + onR(4.95, 4.1, 1.45, 2.4, '#d9ae5a') + onR(5.07, 4.25, 1.2, 2.1, '#234b52') + racket(R, 5.67, 5, '#e8c56a', .85); },
    niche: () => niche(`<path d="M150 455 300 384M150 400 300 329" stroke="#d9ae5a" stroke-width="5"/>` + Array.from({ length: 15 }, (_, i) => [0, 1].map(r => `<path d="M${152 + i * 10} ${453 - i * 4.75 - r * 55}v${-32 - (i * 7 + r * 5) % 10}l8-4v${32 + (i * 7 + r * 5) % 10}z" fill="${['#8e2f3c', '#2c5a63', '#d9ae5a', '#4b6b46', '#7a4a78'][(i * 2 + r) % 5]}" stroke="${INK}" stroke-width="1.200"/>`).join('')).join(''), '#24181a'),
    light: () => beam(2.4, 1.9, '#ffb35e', .4, 6.5) + beam(7, 1.9, '#ffb35e', .4, 6.5) + glow(...P(5.7, 1.4), 210, '#ff8a2c', .6),
    rug: () => rug(2.9, 3.1, 4.6, 5.6, '#7d2434', '#3a1420', '#d9ae5a', '#e9dfcb'),
    room: () => sofa(.35, 3, 2.5, 4.2, '#1f5a5c', '#d9ae5a') + lamp(.8, 2, 3.5, '#f8e3b0') + lamp(.8, 8.6, 3.5, '#f8e3b0') +
      `${shadow(7.4, 5.4, 2.1, 2.1)}${box(8.1, 6, 0, .5, .5, 1, '#d9ae5a')}${cyl(8.35, 6.3, 1, 1.05, .14, '#efe6d6')}${cyl(8.1, 6.3, 1.15, .3, .3, '#d9ae5a')}${[[8, 6.2, '#e0763b'], [8.2, 6.25, '#c8d24a'], [8.1, 6.45, '#d65f4a']].map(([u, v, c]) => { const [x, y] = P(u, v, 1.6); return `<circle cx="${x}" cy="${y}" r="9" fill="${c}" stroke="${INK}" stroke-width="1.500"/>`; }).join('')}` +
      `${box(8.5, 1.2, 0, 1.1, 1.1, .9, '#efe6d6')}${box(8.7, 1.4, .9, .7, .7, .2, '#d9ae5a')}${(() => { const [x, y] = P(9, 1.75, 1.6); return `<g transform="translate(${x} ${y})">${racket((a, b) => [a, b], 0, -26, '#d9ae5a', 1.25)}</g>`; })()}` },
};
const defs = `<linearGradient id="led" x2="0" y2="1"><stop stop-color="#ffdf94" stop-opacity=".75"/><stop offset="1" stop-color="#ffdf94" stop-opacity="0"/></linearGradient><linearGradient id="cyl"><stop stop-color="#fff"/><stop offset=".55" stop-color="#999"/><stop offset="1" stop-color="#222"/></linearGradient><radialGradient id="sheen" cx=".62" cy=".3" r=".8"><stop stop-color="#ffe9b8" stop-opacity=".34"/><stop offset=".6" stop-color="#ffe9b8" stop-opacity="0"/><stop offset="1" stop-color="#120a0e" stop-opacity=".42"/></radialGradient>
${sky('dusk', [[0, '#3f5f8a'], [.45, '#e79a62'], [.7, '#f7cf86']])}${sky('day', [[0, '#7cc6ea'], [.5, '#d9f1f2']])}${sky('night', [[0, '#0a1430'], [.6, '#2a4470']])}${sky('gold', [[0, '#7d5a86'], [.4, '#f0a35e'], [.65, '#ffdf94']])}`;
const wrap = inner => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" width="450" height="450" shape-rendering="geometricPrecision"><defs>${defs}</defs>${inner}</svg>`;
mkdirSync(out, { recursive: true });
const browser = await chromium.launch(), page = await browser.newPage();
for (const [name, h] of Object.entries(HOMES)) {
  const layer = wrap(`${floorPattern(...h.floor)}${wainscot(...h.wains)}${h.niche()}${rightWall(...h.wall)}${h.right()}${h.rug?.() ?? ''}${h.room()}`), objects = wrap(h.room());
  // The shell keeps the loft's painted stone; the new layer is drawn at half size and enlarged to share its pixel grain.
  const light = wrap(h.light());
  const png = await page.evaluate(async ({ loft, layer, objects, light, tint }) => {
    const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
    const base = await load(loft), art = await load('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(layer));
    const small = new OffscreenCanvas(450, 450); const sg = small.getContext('2d'); sg.drawImage(art, 0, 0, 450, 450);
    // Paint pass: the flat fills take the brush grain, corner shade and light of the older plates.
    const lit = new OffscreenCanvas(450, 450), lg = lit.getContext('2d'); lg.filter = 'blur(3px)'; lg.drawImage(await load('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(light)), 0, 0, 450, 450);
    const solid = new OffscreenCanvas(450, 450), og = solid.getContext('2d'); og.drawImage(await load('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(objects)), 0, 0, 450, 450); const thing = og.getImageData(0, 0, 450, 450).data;
    const px = sg.getImageData(0, 0, 450, 450), glowing = lg.getImageData(0, 0, 450, 450).data, d = px.data;
    const hash = (x, y) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); };
    const smooth = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g); return (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b; };
    const luma = (x, y) => { const i = (y * 450 + x) * 4; return d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11; }, flat = new Float32Array(450 * 450);
    for (let y = 1; y < 449; y++) for (let x = 1; x < 449; x++) flat[y * 450 + x] = luma(x, y);
    for (let y = 0; y < 450; y++) for (let x = 0; x < 450; x++) {
      const i = (y * 450 + x) * 4; if (!d[i + 3]) continue;
      const X = x / .45, Y = y / .45, floorU = ((X - 500) / 47.3 + (Y - 497) / 22.9) / 2, floorV = ((Y - 497) / 22.9 - (X - 500) / 47.3) / 2, onFloor = floorU > 0 && floorV > 0 && floorU < 10 && floorV < 10;
      // Grain runs along the boards on the floor and downward on walls.
      const grain = onFloor ? smooth(floorU * 2.2, floorV * 26) * .6 + smooth(x / 2.2, y / 2.2) * .4 : smooth(x / 1.7, y / 9) * .5 + smooth(x / 2.4, y / 2.4) * .5;
      let k = 1 + (grain - .5) * (onFloor ? .2 : .1);
      if (onFloor) k *= .74 + .26 * Math.min(1, Math.min(floorU, floorV) / 1.5) ** .7; else k *= .9 + .16 * Math.max(0, 1 - y / 330);
      // A thin lit edge above and a soft shade under every outline gives the shapes volume.
      const near = flat[Math.max(0, y - 2) * 450 + x], here = flat[y * 450 + x], below = flat[Math.min(449, y + 3) * 450 + x]; if (here > 60 && near < 45) k *= .86; if (here > 60 && below < 45) k *= 1.1;
      const la = glowing[i + 3] / 255; for (let c = 0; c < 3; c++) { const v = Math.min(255, d[i + c] * k), l = glowing[i + c] * la; d[i + c] = 255 - (255 - v) * (255 - l * (!onFloor ? .3 : thing[i + 3] > 200 ? .3 : .9)) / 255; }
      // Four-step ordered dither to a 32-level palette: the grain of the original pixel plates.
      const t = ([0, 2, 3, 1][(x & 1) + (y & 1) * 2] / 4 - .375) * 8; for (let c = 0; c < 3; c++) d[i + c] = Math.round((d[i + c] + t) / 8) * 8;
    }
    sg.putImageData(px, 0, 0);
    const c = document.createElement('canvas'); c.width = c.height = 900; const g = c.getContext('2d');
    g.drawImage(base, 0, 0, 900, 900); g.save(); g.beginPath();
    [[12, 262], [500, 12], [988, 262], [988, 745], [500, 997], [12, 745]].forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x * .9, y * .9)); g.clip();
    g.filter = tint; g.drawImage(base, 0, 0, 900, 900); g.restore();
    g.imageSmoothingEnabled = false; g.drawImage(small, 0, 0, 900, 900); return c.toDataURL('image/png');
  }, { loft, layer, objects, light, tint: h.tint });
  writeFileSync(`${out}/${name}.png`, Buffer.from(png.split(',')[1], 'base64'));
}
await browser.close();
