import { expect, test } from 'vitest';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { offlineList, preloadTags, reach } from './release-offline.mjs';

const chunk = (fileName, facade, imports = [], dynamicImports = [], code = '', css = []) =>
  ({ type: 'chunk', fileName, facadeModuleId: facade && `/src/${facade}`, imports, dynamicImports, code, isEntry: facade === 'release.tsx', viteMetadata: { importedCss: new Set(css) } });
const bundle = {
  'assets/e.js': chunk('assets/e.js', 'release.tsx', [], ['assets/u.js']),
  'assets/u.js': chunk('assets/u.js', 'UnifiedCareer.tsx', ['assets/e.js'], ['assets/w.js', 'assets/old.js']),
  'assets/w.js': chunk('assets/w.js', 'WaveX2CareerView.tsx', ['assets/e.js', 'assets/s.js'], ['assets/l.js'], '"/assets/career-art/faces/"', ['assets/w.css']),
  'assets/s.js': chunk('assets/s.js'),
  'assets/l.js': chunk('assets/l.js', 'LivePractice.tsx', [], [], '"/assets/core-AAAAAAAA.webp" "/assets/clay-BBBBBBBB.webp"'),
  'assets/old.js': chunk('assets/old.js', 'DeltaView.tsx', [], [], '"/assets/old-CCCCCCCC.webp"'),
  'assets/w.css': { type: 'asset', fileName: 'assets/w.css', source: '' },
  ...Object.fromEntries(['core-AAAAAAAA', 'clay-BBBBBBBB', 'old-CCCCCCCC'].map(n => [`assets/${n}.webp`, { type: 'asset', fileName: `assets/${n}.webp`, source: n }])),
};
test('the first screen is asked for at once, later screens are not', () => {
  const tags = preloadTags(bundle);
  for (const name of ['u.js', 'w.js', 's.js', 'w.css']) expect(tags).toContain(`/assets/${name}"`);
  expect(tags).not.toMatch(/\/(l|e|old)\.js/);
});
test('the offline copy holds the reachable game and leaves the older screens out', () => {
  const { core, rest } = offlineList(bundle, '<html>', 'public');
  expect(Object.keys(core)).toEqual(expect.arrayContaining(['/', '/assets/l.js', '/assets/w.css', '/assets/core-AAAAAAAA.webp']));
  expect(rest).toHaveProperty(['/assets/clay-BBBBBBBB.webp']);
  expect(rest).toHaveProperty(['/assets/career-art/faces/nora.webp']);
  expect(Object.keys({ ...core, ...rest }).join()).not.toMatch(/\/old[.-]|canonical-home|premium-equipment/);
  expect(reach(bundle, ['assets/e.js'], true)).not.toContain('assets/old.js');
});

/** The worker with a tiny in-memory phone: caches, network and tabs. */
function worker({ rev, files, rest = {}, stores = new Map(), net, tabs = 1 }) {
  const on = {}, said = [];
  const store = name => {
    if (!stores.has(name)) stores.set(name, new Map());
    const map = stores.get(name);
    return { match: async key => map.get(key)?.clone(), put: async (key, answer) => { map.set(key, answer); } };
  };
  const self = {
    __PADEL_LIST__: { rev, core: files, rest }, location: { origin: 'https://g' }, addEventListener: (name, run) => { on[name] = run; },
    skipWaiting: () => said.push('switch'), clients: { claim() {}, matchAll: async () => Array(tabs).fill(0) },
  };
  runInNewContext(readFileSync('scripts/release-worker.js', 'utf8'), {
    self, URL, TypeError, Object, fetch: async path => { said.push(path); return net(path); },
    caches: { open: async name => store(name), keys: async () => [...stores.keys()], delete: async name => stores.delete(name),
      match: async key => { for (const map of stores.values()) if (map.has(key)) return map.get(key).clone(); } },
  });
  const run = (name, extra = {}) => { let work; on[name]({ waitUntil: w => { work = w; }, respondWith: w => { work = w; }, ...extra }); return work; };
  return { run, said, stores, get: (path, mode = 'cors') => run('fetch', { request: { method: 'GET', mode, url: 'https://g' + path } }) };
}
const net = path => new Response('net ' + path, { headers: { 'content-type': path === '/' ? 'text/html' : 'image/webp' } });
test('the copy opens without a connection, and an update downloads only what changed', async () => {
  const first = worker({ rev: 'a', files: { '/': '1', '/assets/x.webp': '1' }, net });
  await first.run('install');
  const offline = worker({ rev: 'a', files: { '/': '1', '/assets/x.webp': '1' }, stores: first.stores, net: () => { throw new TypeError('offline'); } });
  expect(await (await offline.get('/?lang=en', 'navigate')).text()).toBe('net /');
  expect(await (await offline.get('/assets/x.webp')).text()).toBe('net /assets/x.webp');
  const next = worker({ rev: 'b', files: { '/': '2', '/assets/x.webp': '1' }, stores: first.stores, net });
  await next.run('install');
  expect(next.said).toEqual(['/']);
  await next.run('activate');
  expect([...first.stores.keys()]).toEqual(['padel-release-b']);
});
test('a host that answers a missing file with its page never becomes part of the copy', async () => {
  const bad = worker({ rev: 'a', files: { '/': '1', '/assets/x.webp': '1' }, net: () => new Response('page', { headers: { 'content-type': 'text/html' } }) });
  await expect(bad.run('install')).rejects.toThrow('Not the file');
});
test('a new build waits while another tab still plays the old one', async () => {
  const source = { postMessage: text => busy.said.push(text) }, files = { '/': '1' };
  const busy = worker({ rev: 'a', files, net, tabs: 2 }), free = worker({ rev: 'a', files, net });
  await busy.run('message', { data: 'padel-switch', source });
  await free.run('message', { data: 'padel-switch', source });
  expect([busy.said, free.said]).toEqual([['padel-stay'], ['switch']]);
});
test('pictures the page already showed are kept, and nothing outside the list is', async () => {
  const phone = worker({ rev: 'a', files: { '/': '1' }, net, rest: { '/assets/face.webp': '1' } });
  await phone.run('message', { data: { keep: ['/assets/face.webp', '/sw.js', '/assets/unknown.webp', 'constructor'] } });
  expect(phone.said).toEqual(['/assets/face.webp']);
  expect([...phone.stores.get('padel-release-a').keys()]).toEqual(['/assets/face.webp?mark=1']);
});
test('a screen that asks for art left out of the package stops the build', () => {
  const asking = { ...bundle, 'assets/l.js': chunk('assets/l.js', 'LivePractice.tsx', [], [], '"/assets/w13/pro-shop.png"') };
  expect(() => offlineList(asking, '<html>', 'public')).toThrow('assets/w13/');
});
