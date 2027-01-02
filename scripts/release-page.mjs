import { readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { careerWorldMarks } from './career-world-profile.mjs';

/** Name the release code reads instead of the browser address. See docs/release-build.md. */
export const PAGE = '__PADEL_PAGE__';

/**
 * The game reads its rules profile from the page address. A player's address stays short (`/?lang=ru`), so the release
 * page answers those questions itself. `/?career=living` opens the Living Home trial, a career of its own (docs/living-home.md);
 * after the button in Settings the plain address, which is all a home-screen icon knows, opens it too (careerWorld/careerChoice.ts). Runs before the game, in the page head.
 */
export function releasePageScript(marks = careerWorldMarks()) {
  return `(function(){
var real=window.location,key='padel_rtg_language',asked=new URLSearchParams(real.search),ask=asked.getAll('lang'),trial=asked.get('career')==='living',streak=['localhost','127.0.0.1','[::1]'].includes(real.hostname)&&!asked.has('career')&&asked.getAll('returnStreakTest').length===1&&asked.get('returnStreakTest')==='1',balanceAsked=asked.has('equipmentBalanceTest'),balance=balanceAsked&&['localhost','127.0.0.1','[::1]'].includes(real.hostname)&&asked.getAll('equipmentBalanceTest').length===1&&asked.get('equipmentBalanceTest')==='1'&&!asked.has('career')&&!asked.has('returnStreakTest')&&!asked.has('rivalIdentityTest')&&!asked.has('rarityPoolTest')&&!asked.has('skillWebTest'),lawAsked=asked.has('arenaWinTourTest'),law=lawAsked&&['localhost','127.0.0.1','[::1]'].includes(real.hostname)&&real.pathname==='/'&&asked.getAll('arenaWinTourTest').length===1&&asked.get('arenaWinTourTest')==='1'&&Array.from(asked.keys()).every(k=>k==='arenaWinTourTest'||k==='lang')?'1':lawAsked?'invalid':'',rt=asked.has('preCrownTest')?'preCrownTest':'ratingTest',ratingAsked=asked.has(rt),rating=ratingAsked&&!lawAsked&&['localhost','127.0.0.1','[::1]'].includes(real.hostname)&&real.pathname==='/'&&asked.getAll(rt).length===1&&asked.get(rt)==='1'&&Array.from(asked.keys()).every(k=>k===rt||k==='lang')?'1':ratingAsked&&!lawAsked?'invalid':'',lang=ask.length===1&&(ask[0]==='ru'||ask[0]==='en')?ask[0]:'';
var skillRequested=asked.has('skillWebTest'),skillTest=skillRequested&&['localhost','127.0.0.1','[::1]'].includes(real.hostname)&&asked.getAll('skillWebTest').length===1&&asked.get('skillWebTest')==='1'&&!asked.has('career')&&!asked.has('returnStreakTest')&&!asked.has('rivalIdentityTest')&&!asked.has('rarityPoolTest')&&!balanceAsked;
var integrationAsked=asked.has('athleteIntegrationTest'),integration=integrationAsked&&['localhost','127.0.0.1','[::1]'].includes(real.hostname)&&['http:','https:'].includes(real.protocol)&&asked.getAll('athleteIntegrationTest').length===1&&asked.get('athleteIntegrationTest')==='1'&&!asked.has('career')&&!asked.has('returnStreakTest')&&!asked.has('rivalIdentityTest')&&!asked.has('rarityPoolTest')&&!skillRequested&&!balanceAsked;
var worldRatingAsked=asked.has('worldRatingTest'),worldRating=worldRatingAsked&&asked.getAll('worldRatingTest').length===1&&asked.get('worldRatingTest')==='1',longWorldAsked=asked.has('worldLongRatingTest'),longWorld=longWorldAsked&&!worldRatingAsked&&asked.getAll('worldLongRatingTest').length===1&&asked.get('worldLongRatingTest')==='1',comparableAsked=asked.has('worldComparableRatingTest'),comparableWorld=comparableAsked&&!worldRatingAsked&&!longWorldAsked&&asked.getAll('worldComparableRatingTest').length===1&&['1','2','3','4'].includes(asked.get('worldComparableRatingTest')),alphaAsked=asked.has('unifiedAlphaTest')||worldRatingAsked||longWorldAsked||comparableAsked,alpha=alphaAsked&&['localhost','127.0.0.1','[::1]'].includes(real.hostname)&&['http:','https:'].includes(real.protocol)&&real.pathname==='/'&&asked.getAll('unifiedAlphaTest').length===1&&asked.get('unifiedAlphaTest')==='1'&&Array.from(asked.keys()).every(k=>k==='unifiedAlphaTest'||k==='lang'||k==='worldRatingTest'&&worldRating&&!longWorldAsked||k==='worldLongRatingTest'&&longWorld&&!comparableAsked||k==='worldComparableRatingTest'&&comparableWorld)?'1':alphaAsked?'invalid':'';
try{if(lang)localStorage.setItem(key,lang);else lang=localStorage.getItem(key)}catch(e){}
try{if(!alphaAsked&&!lawAsked&&!integrationAsked&&!skillRequested&&!balanceAsked&&!streak&&!rating&&!asked.has('career')&&localStorage.getItem('padel_rtg_open_career_v1')==='living')trial=true}catch(e){}
trial=alphaAsked?'unifiedAlphaTest='+alpha+(alpha==='1'&&comparableWorld?'&worldComparableRatingTest='+asked.get('worldComparableRatingTest'):alpha==='1'&&longWorld?'&worldLongRatingTest=1':alpha==='1'&&worldRating?'&worldRatingTest=1':'')+'&':lawAsked?'arenaWinTourTest='+law+'&':rating?rt+'='+rating+'&':integrationAsked?'athleteIntegrationTest='+(integration?'1':'invalid')+'&':skillRequested&&balanceAsked?'skillWebTest=invalid&equipmentBalanceTest=invalid&':balanceAsked?'equipmentBalanceTest='+(balance?'1':'invalid')+'&':skillRequested?'skillWebTest='+(skillTest?'1':'invalid')+'&':trial?'career=living&':streak?'returnStreakTest=1&':'';
if(lang!=='ru'&&lang!=='en')lang='en';
if(real.pathname!=='/'||real.search!=='?'+trial+'lang='+lang)history.replaceState(history.state,'','/?'+trial+'lang='+lang);
document.documentElement.lang=lang;
window.${PAGE}={search:${JSON.stringify('?' + marks)}+(alphaAsked?'&unifiedAlphaTest='+alpha+(alpha==='1'&&comparableWorld?'&worldComparableRatingTest='+asked.get('worldComparableRatingTest'):alpha==='1'&&longWorld?'&worldLongRatingTest=1':alpha==='1'&&worldRating?'&worldRatingTest=1':''):lawAsked?'&arenaWinTourTest='+law:rating?'&'+rt+'='+rating:integrationAsked?'&athleteIntegrationTest='+(integration?'1':'invalid'):skillRequested&&balanceAsked?'&skillWebTest=invalid&equipmentBalanceTest=invalid':balanceAsked?'&equipmentBalanceTest='+(balance?'1':'invalid'):skillRequested?'&skillWebTest='+(skillTest?'1':'invalid'):streak?'&returnStreakTest=1':trial?'&livingHomeV1=1':'')+'&lang='+lang,pathname:'/playtest',hostname:'localhost',
get href(){return real.href},get origin(){return real.origin},get protocol(){return real.protocol},get host(){return real.host},get port(){return real.port},get hash(){return real.hash},
reload:function(){real.reload()},assign:function(to){real.assign(to)},replace:function(to){real.replace(to)},toString:function(){return real.href}};
})();`;
}

/** Vite pieces of `--mode release`: one entry, one page description, one address. */
export const releaseDefine = { 'window.location': PAGE, 'globalThis.location': PAGE, location: PAGE };

const TEXT = {
  title: 'Padel: Road to Glory',
  about: 'Rise from a backyard court to the padel Crown. Play sets with one hand, train your athlete, collect gear and beat every rival pair. In English.',
};
/** What a phone needs to put the game on its home screen: name, icons, no browser bars. */
export const releaseManifest = () => ({
  name: TEXT.title, short_name: 'Padel', description: TEXT.about, start_url: '/', scope: '/', id: '/',
  display: 'standalone', orientation: 'portrait', background_color: '#0b1c26', theme_color: '#0b1c26',
  icons: [192, 512].map(side => ({ src: `/assets/release/icon-${side}.png`, sizes: `${side}x${side}`, type: 'image/png' }))
    .concat({ src: '/assets/release/icon-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }),
});
/** Shown with the page itself, before any game code: React replaces it with the first screen. */
const SPLASH = `<div class="boot" role="status"><img src="/assets/release/boot.webp" fetchpriority="high" alt="" width="112" height="112" /><b>Padel: Road to Glory</b><i></i></div>`;
const SPLASH_CSS = `.boot{min-height:100vh;min-height:100dvh;display:grid;place-content:center;justify-items:center;gap:18px;background:radial-gradient(circle at 50% 42%,#134a52,#0b1c26 62%);color:#f5efe6;font:700 20px/1.2 system-ui,sans-serif}
.boot img{border-radius:26px;box-shadow:0 10px 30px #0008}.boot i{width:132px;height:4px;border-radius:4px;overflow:hidden;background:#ffffff24;position:relative}
.boot i:after{content:"";position:absolute;inset:0 60% 0 0;border-radius:4px;background:#ffd84a;animation:boot 1.1s ease-in-out infinite alternate}@keyframes boot{to{transform:translateX(150%)}}
@media (prefers-reduced-motion:reduce){.boot i:after{animation:none}}`;

export function releaseHtml(html) {
  const swap = (from, to) => {
    if (!html.includes(from)) throw new Error(`Release page: index.html no longer has ${from}`);
    html = html.replace(from, to);
  };
  swap('/src/main.tsx', '/src/release.tsx');
  swap('<div id="root"></div>', `<div id="root">${SPLASH}</div>`);
  swap('<link rel="icon" type="image/png" href="/assets/w08/hero-portrait.png" />', '<link rel="icon" type="image/png" href="/assets/release/icon-192.png" />');
  swap('<link rel="apple-touch-icon" href="/assets/w08/hero-portrait.png" />',
    '<link rel="apple-touch-icon" href="/assets/release/icon-192.png" />\n    <link rel="manifest" href="/manifest.webmanifest" />');
  swap('content="#14131A"', 'content="#0b1c26"');
  // Both descriptions in index.html speak of the older pixel-art game.
  html = html.replace(/content="[^"]*pixel-art[^"]*"/g, `content="${TEXT.about}"`);
  return html;
}
/**
 * Art that only the older screens draw. The player build never opens them (src/release.tsx always passes `playtest`),
 * so these folders stay in the sources and out of the package. scripts/release-offline.mjs fails the build if a
 * reachable file starts naming one of them.
 */
export const UNSHOWN = ['art-quality', 'canonical-home', 'motion-rig', 'premium-diorama', 'v10b', 'w09', 'w11', 'w13'];
/** Double-size item pictures, asked for only under `sportfirst` page marks, which the player page never carries. */
export const UNSHOWN_FILE = { folder: 'premium-equipment', name: /-512\.png$/ };

export function leaveOutUnshown(outDir) {
  for (const folder of UNSHOWN) rmSync(join(outDir, 'assets', folder), { recursive: true, force: true });
  const kept = join(outDir, 'assets', UNSHOWN_FILE.folder);
  for (const name of readdirSync(kept)) if (UNSHOWN_FILE.name.test(name)) rmSync(join(kept, name));
}
export const releasePlugin = () => ({
  name: 'padel-release-page',
  apply: 'build',
  generateBundle() {
    this.emitFile({ type: 'asset', fileName: 'manifest.webmanifest', source: JSON.stringify(releaseManifest()) });
  },
  writeBundle(output) { leaveOutUnshown(output.dir); },
  transformIndexHtml: {
    order: 'pre',
    handler: html => ({
      html: releaseHtml(html),
      tags: [
        { tag: 'script', children: releasePageScript(), injectTo: 'head-prepend' },
        { tag: 'style', children: SPLASH_CSS, injectTo: 'head' },
        { tag: 'meta', attrs: { property: 'og:image', content: '/assets/release/share.jpg' }, injectTo: 'head' },
        { tag: 'meta', attrs: { name: 'twitter:card', content: 'summary_large_image' }, injectTo: 'head' },
      ],
    }),
  },
});
