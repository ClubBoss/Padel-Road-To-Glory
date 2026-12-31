import { createHash } from 'node:crypto';
import { expect, test } from 'vitest';
import { headersForAll, inlineScriptHashes, releaseHeaders } from './release-headers.mjs';

const page = '<head><script>first()</script><style>a{}</style><script type="module" crossorigin src="/assets/a.js"></script></head><script>\nsecond()\n</script>';
const hash = code => `'sha256-${createHash('sha256').update(code).digest('base64')}'`;

test('only the page own inline scripts may run, each by its exact text', () => {
  expect(inlineScriptHashes(page)).toEqual([hash('first()'), hash('\nsecond()\n')]);
  const policy = Object.fromEntries(headersForAll(releaseHeaders(page)))['Content-Security-Policy'];
  expect(policy).toContain(`script-src 'self' ${hash('first()')} ${hash('\nsecond()\n')};`);
  expect(policy).not.toMatch(/unsafe-eval|script-src[^;]*unsafe-inline|https?:|\*/);
});

test('each path has one block, as Cloudflare keeps only the last; caching stays as it was', () => {
  const file = releaseHeaders(page);
  expect(file.match(/^\/.*$/gm)).toEqual(['/*', '/assets/:file', '/sw.js']);
  expect(file).toContain('/assets/:file\n  Cache-Control: public, max-age=31536000, immutable\n');
  expect(file).toContain('/sw.js\n  Cache-Control: no-cache\n');
  expect(file.split('\n').every(line => line.length < 2000)).toBe(true); // Cloudflare's limit for a line.
});

test('a build without the block is served without headers', () => {
  expect(headersForAll('/sw.js\n  Cache-Control: no-cache\n')).toEqual([]);
});
