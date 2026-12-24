// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { renderToPipeableStream } from 'react-dom/server';
import { Suspense } from 'react';
import { Writable } from 'node:stream';
import { fetchPieces, piece, reachable } from './piece';

const html = (node: React.ReactNode) => new Promise<string>((ok, no) => { let out = ''; const sink = new Writable({ write(c, _e, done) { out += String(c); done(); }, final(done) { ok(out); done(); } });
  const { pipe } = renderToPipeableStream(node, { onAllReady: () => pipe(sink), onError: no }); });

describe('a part downloaded on demand', () => {
  it('renders the part itself when it arrives', async () => {
    const Part = piece(async () => ({ default: ({ n }: { n: number }) => <b>{n}</b> }));
    expect(await html(<Suspense fallback="wait"><Part n={7} /></Suspense>)).toContain('<b>7</b>');
  });
  it('keeps the page and offers another try when the download fails', async () => {
    const Part = piece(async (): Promise<{ default: () => React.ReactNode }> => { throw new TypeError('Failed to fetch dynamically imported module'); });
    const page = await html(<main>career<Suspense fallback="wait"><Part /></Suspense></main>);
    expect(page).toContain('career'); expect(page).toContain('piece-missing'); expect(page).toContain('Try again');
  });
  it('never reloads into a server that does not answer', async () => {
    expect(await reachable('/x', (async () => { throw new TypeError('offline'); }) as typeof fetch)).toBe(false);
    expect(await reachable('/x', (async () => ({ ok: true })) as unknown as typeof fetch)).toBe(true);
  });
  it('fetches parts one after another, survives a failure and stops with the page', async () => {
    vi.useFakeTimers(); const seen: number[] = [], load = (n: number, bad = false) => async () => { seen.push(n); if (bad) throw Error('x'); };
    fetchPieces([load(1), load(2, true), load(3)], 10); await vi.advanceTimersByTimeAsync(20); expect(seen).toEqual([1, 2, 3]);
    fetchPieces([load(4)], 10)(); await vi.advanceTimersByTimeAsync(20); expect(seen).toHaveLength(3); vi.useRealTimers();
  });
});
