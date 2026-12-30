// BASE_URL=http://127.0.0.1:4237 PADEL_BROWSER_ROOT=/path/to/browser/deps node scripts/qa/wave2-audio.mjs /tmp/audio-evidence
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';

const require = createRequire(process.env.PADEL_BROWSER_ROOT ? process.env.PADEL_BROWSER_ROOT + '/package.json' : import.meta.url);
const { chromium } = require('playwright');
const url = process.env.BASE_URL ?? 'http://127.0.0.1:4237';
const evidence = resolve(process.argv[2] ?? 'output/playwright/wave2-audio');
const sha256 = value => createHash('sha256').update(value).digest('hex');
mkdirSync(evidence, { recursive: true });
const browser = await chromium.launch({ channel: process.env.PADEL_BROWSER_CHANNEL || undefined });
const proofSelector = '[data-testid="live-practice-proof"]';

function instrumentAudio() {
  const stats = { samples: 0, oscillators: 0, prepared: 0, pcmBytes: 0, prepMs: 0, haptics: 0, concurrencyPeak: 0, frames: [] };
  window.audioProbe = stats;
  if (typeof navigator.vibrate === 'function') {
    const realVibrate = navigator.vibrate.bind(navigator);
    navigator.vibrate = pattern => {
      if (pattern !== 0) stats.haptics += 1;
      return realVibrate(pattern);
    };
  }
  const createBuffer = BaseAudioContext.prototype.createBuffer;
  BaseAudioContext.prototype.createBuffer = function (...args) {
    const started = performance.now();
    const buffer = createBuffer.apply(this, args);
    stats.pcmBytes += buffer.numberOfChannels * buffer.length * 4;
    stats.prepared += 1;
    stats.prepMs += performance.now() - started;
    return buffer;
  };
  let active = 0;
  const startSample = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (...args) {
    startSample.apply(this, args);
    stats.samples += 1;
    stats.concurrencyPeak = Math.max(stats.concurrencyPeak, ++active);
    this.addEventListener('ended', () => { active -= 1; }, { once: true });
  };
  const startTone = OscillatorNode.prototype.start;
  OscillatorNode.prototype.start = function (...args) {
    startTone.apply(this, args);
    stats.oscillators += 1;
  };
  const connect = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function (...args) {
    const connected = connect.apply(this, args);
    if (args[0] instanceof AudioDestinationNode) {
      if (!window.audioCapture && 'MediaRecorder' in window) {
        const destination = this.context.createMediaStreamDestination();
        const recorder = new MediaRecorder(destination.stream);
        const chunks = [];
        recorder.ondataavailable = event => chunks.push(event.data);
        window.audioCapture = {
          destination,
          finish: () => new Promise(resolveCapture => {
            recorder.onstop = () => {
              const reader = new FileReader();
              reader.onload = () => resolveCapture(reader.result);
              reader.readAsDataURL(new Blob(chunks, { type: recorder.mimeType }));
            };
            recorder.stop();
          }),
        };
        recorder.start();
      }
      if (window.audioCapture) connect.call(this, window.audioCapture.destination);
    }
    return connected;
  };
  let last;
  function frame(now) {
    if (last !== undefined && stats.frames.length < 1200) stats.frames.push(now - last);
    last = now;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

async function match(mode) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  try {
    await context.addInitScript(instrumentAudio);
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(url + '/practice/live?audio=compare&proof=1&pace=1.25');
    await page.waitForFunction(selector => document.querySelector(selector)?.dataset.replay === 'true', proofSelector);
    const menu = page.getByRole('button', { name: 'Menu', exact: true });
    await menu.tap();
    const challenger = page.getByRole('button', { name: 'Court impacts', exact: true });
    if (mode !== 'synth') await challenger.tap();
    if (mode === 'muted') await page.getByRole('button', { name: 'Mute', exact: true }).tap();
    assert.equal(await challenger.getAttribute('aria-pressed'), String(mode !== 'synth'));
    const before = await page.evaluate(() => {
      window.audioProbe.frames.length = 0;
      return [window.audioProbe.samples, window.audioProbe.oscillators, window.audioProbe.haptics];
    });
    await context.setOffline(true);
    const network = [];
    page.on('request', request => network.push(request.url()));
    await page.getByRole('button', { name: 'Restart', exact: true }).tap();
    const proof = page.locator(proofSelector);
    await proof.waitFor({ state: 'attached' });
    await page.waitForFunction(selector => document.querySelector(selector)?.dataset.replay === 'true', proofSelector);
    await page.screenshot({ path: resolve(evidence, mode + '-390-en.png') });
    const measured = await page.evaluate(async selector => ({
      stats: window.audioProbe,
      trace: document.querySelector(selector).value,
      recording: await window.audioCapture?.finish(),
    }), proofSelector);
    assert.deepEqual(errors, []);
    assert(network.every(request => new URL(request).pathname === '/assets/w08/hero-portrait.png'));
    const samples = measured.stats.samples - before[0];
    const oscillators = measured.stats.oscillators - before[1];
    assert.equal(measured.stats.haptics - before[2], 0);
    if (mode === 'court') {
      assert(samples > 0);
      assert(measured.stats.concurrencyPeak <= 5);
      assert(measured.stats.pcmBytes <= 65536);
    } else assert.equal(samples, 0);
    if (mode === 'muted') assert.equal(oscillators, 0);
    if (mode === 'synth') assert(oscillators > 0);
    let capture;
    if (measured.recording) {
      const binary = Buffer.from(measured.recording.split(',')[1], 'base64');
      capture = { name: mode + '.webm', bytes: binary.length, sha256: sha256(binary) };
      writeFileSync(resolve(evidence, capture.name), binary);
    }
    const frames = measured.stats.frames.filter(n => n > 0).sort((a, b) => a - b);
    return {
      mode, samples, oscillators, pcmBytes: measured.stats.pcmBytes, buffers: measured.stats.prepared,
      bufferAllocateMs: Number(measured.stats.prepMs.toFixed(3)), concurrencyPeak: measured.stats.concurrencyPeak,
      offlineRequests: network.map(request => new URL(request).pathname), haptics: measured.stats.haptics - before[2],
      trace: sha256(measured.trace), result: JSON.parse(measured.trace).result,
      rAFp95ms: frames[Math.floor(frames.length * 0.95)] ?? null, capture,
    };
  } finally {
    await context.close();
  }
}

async function layout() {
  const observations = [];
  for (const width of [320, 390, 430]) for (const locale of ['en', 'ru']) {
    const page = await browser.newPage({ viewport: { width, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    try {
      await page.goto(url + '/practice/live?audio=compare&lang=' + locale);
      const marker = page.locator('.live-practice-own-score small');
      assert.equal(await marker.innerText(), locale === 'en' ? 'You' : 'Вы');
      await page.getByRole('button', { name: locale === 'en' ? 'Pause' : 'Пауза', exact: true }).tap();
      await page.getByTestId('court-settings-open').tap();
      const volume = page.getByRole('slider', { name: locale === 'en' ? 'Volume' : 'Громкость' });
      await volume.scrollIntoViewIfNeeded();
      const bounds = await volume.boundingBox();
      assert(bounds && bounds.x >= 0 && bounds.x + bounds.width <= width && bounds.height >= 44);
      await volume.focus();
      await volume.press('ArrowLeft');
      assert.equal(await volume.inputValue(), '99');
      const screen = 'menu-' + width + '-' + locale + '.png';
      await page.screenshot({ path: resolve(evidence, screen) });
      observations.push({ width, locale, height: bounds.height, screen });
    } finally {
      await page.close();
    }
  }
  return observations;
}

try {
  const matched = [];
  for (const mode of ['synth', 'court', 'muted']) matched.push(await match(mode));
  assert.equal(new Set(matched.map(item => item.trace)).size, 1);
  const results = { browser: browser.version(), matched, layout: await layout() };
  writeFileSync(resolve(evidence, 'proof.json'), JSON.stringify(results, null, 2) + '\n');
  console.log(JSON.stringify(results, null, 2));
} finally {
  await browser.close();
}
