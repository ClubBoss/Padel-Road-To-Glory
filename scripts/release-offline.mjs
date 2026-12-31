import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { releaseHeaders } from './release-headers.mjs';
import { UNSHOWN } from './release-page.mjs';

/** Older screens that the release never shows; their code and art stay out of the offline copy. */
const OLD = /\/(DeltaView|WaveXCareerView|AthleteEquipmentPreview)\.tsx$/;
/** Large art that only a fallback asks for. It still loads from the network. */
const RARE = /^\/assets\/(premium-equipment|canonical-home|aistudio|sprites|w17)\//;
/** Sheets the drawn court pack (`core`) replaced; asked for only if that pack cannot load. */
const SPARE = /_\d{13}-[\w-]+\.jpg$/;
const mark = data => createHash('sha256').update(data).digest('hex').slice(0, 10);
const walk = dir => readdirSync(dir, { withFileTypes: true })
  .flatMap(item => item.isDirectory() ? walk(join(dir, item.name)) : [join(dir, item.name)]);

/** Every chunk the player can reach from `from`, with or without screens that open later. */
export function reach(bundle, from, later) {
  const seen = new Set(), look = name => {
    const chunk = bundle[name];
    if (!chunk || seen.has(name) || OLD.test(chunk.facadeModuleId ?? '')) return;
    seen.add(name);
    for (const next of [...chunk.imports, ...(later ? chunk.dynamicImports : [])]) look(next);
  };
  from.forEach(look);
  return [...seen];
}
const cssOf = (bundle, chunks) => [...new Set(chunks.flatMap(name => [...(bundle[name].viteMetadata?.importedCss ?? [])]))];

/** What the first screen needs is asked for at once instead of one round trip after another. */
export function preloadTags(bundle) {
  const chunks = Object.values(bundle).filter(item => item.type === 'chunk');
  const first = ['UnifiedCareer', 'WaveX2CareerView'].map(name => chunks.find(item => (item.facadeModuleId ?? '').endsWith(`/${name}.tsx`))?.fileName);
  if (first.includes(undefined)) throw new Error('Release page: a first-screen file is missing');
  const names = reach(bundle, first, false), entry = chunks.find(item => item.isEntry).fileName;
  return [...cssOf(bundle, names).map(name => `<link rel="preload" as="style" crossorigin href="/${name}">`),
    ...names.filter(name => name !== entry).map(name => `<link rel="modulepreload" crossorigin href="/${name}">`)].join('\n    ');
}
/** Files of the offline copy: `core` opens the game and an ordinary court, `rest` is the remaining art. */
export function offlineList(bundle, html, publicDir) {
  const entry = Object.values(bundle).find(item => item.type === 'chunk' && item.isEntry).fileName;
  const names = reach(bundle, [entry], true), css = cssOf(bundle, names);
  const text = [...names.map(name => bundle[name].code), ...css.map(name => String(bundle[name].source))].join('\n');
  const missing = UNSHOWN.find(folder => text.includes(`assets/${folder}/`));
  if (missing) throw new Error(`Release build: a screen asks for assets/${missing}/, which the package leaves out`);
  const core = { '/': mark(html) }, rest = {};
  for (const name of [...names, ...css]) core['/' + name] = mark(bundle[name].code ?? bundle[name].source);
  for (const item of Object.values(bundle)) {
    if (item.type !== 'asset' || SPARE.test(item.fileName) || !/\.(webp|png|jpg|json|js)$/.test(item.fileName) || !text.includes(item.fileName.split('/').pop())) continue;
    // The ordinary court and its players; halls and kits of later tours follow.
    (/\/(core|court|manifest)-|\.js$/.test(item.fileName) ? core : rest)['/' + item.fileName] = mark(item.source);
  }
  for (const file of walk(publicDir)) {
    const path = '/' + file.slice(publicDir.length + 1).replaceAll('\\', '/'), top = path.split('/')[2];
    if (!/\.(webp|png|jpg|svg|woff2)$/.test(path) || RARE.test(path) || path.startsWith('/assets/release/share')) continue;
    if (path.startsWith('/fonts/') || path === '/assets/release/boot.webp') core[path] = mark(readFileSync(file));
    else if (text.includes(`assets/${top}/`)) rest[path] = mark(readFileSync(file));
  }
  return { rev: mark(JSON.stringify([core, rest])), core, rest };
}
export const releaseOfflinePlugin = () => {
  let publicDir;
  return {
    name: 'padel-release-offline', apply: 'build', enforce: 'post',
    configResolved(config) { publicDir = config.publicDir; },
    generateBundle: { order: 'post', handler(_options, bundle) {
      const page = bundle['index.html'];
      page.source = String(page.source).replace('</title>', `</title>\n    ${preloadTags(bundle)}`);
      const headers = releaseHeaders(page.source);
      // The page's mark covers its headers: a kept copy of the page carries them, so a header change alone must replace it.
      const list = offlineList(bundle, page.source + headers, publicDir);
      const worker = readFileSync(join(import.meta.dirname, 'release-worker.js'), 'utf8').replace('self.__PADEL_LIST__', () => JSON.stringify(list));
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: worker });
      this.emitFile({ type: 'asset', fileName: '_headers', source: headers });
    } },
  };
};
