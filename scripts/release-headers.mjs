/* The release's `_headers` file (Cloudflare Pages, Netlify): security headers and caching. See docs/release-build.md.
 * Cloudflare Pages keeps only the LAST block written for a path: add to the `/*` block, never write a second one. */
import { createHash } from 'node:crypto';

/** `'sha256-…'` of every inline script of the built page: the only inline code the page may run. */
export const inlineScriptHashes = html => [...html.matchAll(/<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/g)]
  .map(([, code]) => `'sha256-${createHash('sha256').update(code).digest('base64')}'`);

/** Everything comes from the game's own address. Fonts, workers, saves and requests fall back to `default-src`. */
export const contentSecurityPolicy = html => [
  "default-src 'self'",
  ["script-src 'self'", ...inlineScriptHashes(html)].join(' '),
  "style-src 'self' 'unsafe-inline'", // The first picture and the mantel's animation are inline <style> blocks.
  "img-src 'self' data:",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ');

/** No Cross-Origin-Opener-Policy: with it, Playwright's Firefox lost page loads in six CI runs of six, and the game
 * opens no other window it could protect. One path step under /assets holds only files named by their content. */
export const releaseHeaders = html => `/*
  Content-Security-Policy: ${contentSecurityPolicy(html)}
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: no-referrer
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()
/assets/:file
  Cache-Control: public, max-age=31536000, immutable
/sw.js
  Cache-Control: no-cache
`;

/** The `/*` block of a built `_headers` file as [name, value] pairs, for the local servers of the browser checks. */
export function headersForAll(file) {
  const block = /^\/\*\n((?: {2}.*\n)+)/m.exec(file);
  if (!block) return []; // A build from before the security headers.
  return block[1].trimEnd().split('\n').map(line => {
    const at = line.indexOf(':');
    return [line.slice(0, at).trim(), line.slice(at + 1).trim()];
  });
}
