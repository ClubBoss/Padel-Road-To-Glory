/* Offline copy of the release build. `scripts/release-offline.mjs` fills in LIST at build time; see docs/release-build.md.
 * One build, one cache: a page always gets its own code and pictures. Saves are not here, they stay in IndexedDB. */
const LIST = self.__PADEL_LIST__; // { rev, core: { path: mark }, rest: { path: mark } }
const MINE = 'padel-release-' + LIST.rev, OURS = /^padel-release-/;
const marks = { ...LIST.core, ...LIST.rest };
const keyOf = path => path + '?mark=' + marks[path];

/** A file under its content mark: from this copy, from the previous build if it did not change, or from the network. */
async function take(path) {
  const key = keyOf(path), mine = await caches.open(MINE), kept = await mine.match(key);
  if (kept) return kept;
  const same = await caches.match(key);
  // Named-by-content files may come from the browser's own cache; the others are checked with the server.
  const found = same ?? await fetch(path, { cache: /-[\w-]{8}\.\w+$/.test(path) ? 'default' : 'no-cache' });
  const page = (found.headers.get('content-type') ?? '').includes('text/html');
  if (!found.ok || page !== (path === '/')) { // A host may answer a missing file with its main page.
    if (page && path !== '/') throw new TypeError('Not the file: ' + path);
    return found;
  }
  await mine.put(key, found.clone()).catch(() => undefined); // A full phone still plays online.
  return found;
}
async function fill(paths, together) {
  const left = [...paths];
  await Promise.all(Array.from({ length: together }, async () => { for (let path; (path = left.shift());) await take(path); }));
}
self.addEventListener('install', event => event.waitUntil((async () => {
  const paths = Object.keys(LIST.core);
  await fill(paths, 4);
  // `take` forgives a full phone and a bad answer; an incomplete copy must not replace a complete one.
  const mine = await caches.open(MINE);
  for (const path of paths) if (!await mine.match(keyOf(path))) throw new Error('Incomplete copy: ' + path);
})()));
self.addEventListener('activate', event => event.waitUntil((async () => {
  for (const name of await caches.keys()) if (OURS.test(name) && name !== MINE) await caches.delete(name);
  await self.clients.claim();
})()));
self.addEventListener('message', event => {
  // A finished newer build takes over when a page has just opened and no other tab still runs the old one (src/release.tsx).
  if (event.data === 'padel-switch') event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    .then(tabs => tabs.length > 1 ? event.source.postMessage('padel-stay') : self.skipWaiting()));
  // Pictures the page showed before this copy could see them (the first visit). The browser still holds them.
  if (Array.isArray(event.data?.keep)) event.waitUntil(fill(event.data.keep.filter(path => Object.hasOwn(marks, path)), 2).catch(() => undefined));
  if (event.data === 'padel-fill') event.waitUntil(fill(Object.keys(LIST.rest), 2).catch(() => undefined));
});

self.addEventListener('fetch', event => {
  const { request } = event, url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (request.mode === 'navigate') { event.respondWith(take('/').catch(() => fetch(request))); return; }
  if (Object.hasOwn(marks, url.pathname)) { event.respondWith(take(url.pathname).catch(() => fetch(request))); return; }
  // A file of the next build, asked for in the moment between the two.
  if (/^\/(assets|fonts)\//.test(url.pathname))
    event.respondWith(caches.match(url.pathname, { ignoreSearch: true }).then(found => found ?? fetch(request)));
});
