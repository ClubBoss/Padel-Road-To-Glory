import { careerWorldMarks } from './career-world-profile.mjs';

/** Name the release code reads instead of the browser address. See docs/release-build.md. */
export const PAGE = '__PADEL_PAGE__';

/**
 * The game reads its rules profile from the page address. A player's address stays short (`/?lang=ru`), so the release
 * page answers those questions itself. Runs before the game, in the page head.
 */
export function releasePageScript(marks = careerWorldMarks()) {
  return `(function(){
var real=window.location,key='padel_rtg_language',ask=new URLSearchParams(real.search).getAll('lang'),lang=ask.length===1&&(ask[0]==='ru'||ask[0]==='en')?ask[0]:'';
try{if(lang)localStorage.setItem(key,lang);else lang=localStorage.getItem(key)}catch(e){}
if(lang!=='ru'&&lang!=='en')lang=/^(ru|be|kk|ky|uk|az|hy|uz|tg)\\b/i.test(navigator.language||'')?'ru':'en';
if(real.pathname!=='/'||real.search!=='?lang='+lang)history.replaceState(history.state,'','/?lang='+lang);
document.documentElement.lang=lang;
window.${PAGE}={search:${JSON.stringify('?' + marks + '&lang=')}+lang,pathname:'/playtest',hostname:'localhost',
get href(){return real.href},get origin(){return real.origin},get protocol(){return real.protocol},get host(){return real.host},get port(){return real.port},get hash(){return real.hash},
reload:function(){real.reload()},assign:function(to){real.assign(to)},replace:function(to){real.replace(to)},toString:function(){return real.href}};
})();`;
}

/** Vite pieces of `--mode release`: one entry, one page description, one address. */
export const releaseDefine = { 'window.location': PAGE, 'globalThis.location': PAGE, location: PAGE };
export const releasePlugin = () => ({
  name: 'padel-release-page',
  apply: 'build',
  transformIndexHtml: {
    order: 'pre',
    handler: html => {
      if (!html.includes('/src/main.tsx')) throw new Error('Release page: the entry script moved');
      return {
        html: html.replace('/src/main.tsx', '/src/release.tsx'),
        tags: [{ tag: 'script', children: releasePageScript(), injectTo: 'head-prepend' }],
      };
    },
  },
});
