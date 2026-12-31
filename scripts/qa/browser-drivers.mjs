// Minimal browser drivers for the signed-career check: one small interface over
// Playwright's builds and over system browsers through plain W3C WebDriver, so
// real Firefox and WebKit can be used where Playwright's downloads are unavailable.
//   session.goto(url) · session.eval(fn, arg) · session.screenshot(file, w, h) · session.close()
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { createServer } from 'node:net';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

export const ENGINES = ['chromium', 'firefox', 'webkit'];

async function playwrightDriver(engine, root) {
  const pw = createRequire(resolve(root, 'package.json'))('playwright');
  const browser = await pw[engine].launch({ headless: true });
  return {
    label: `playwright ${engine} ${browser.version()}`,
    async session() {
      const context = await browser.newContext({ viewport: { width: 390, height: 664 }, locale: 'en-US', serviceWorkers: 'block' });
      const page = await context.newPage();
      page.setDefaultTimeout(30_000);
      return {
        goto: url => page.goto(url, { waitUntil: 'load' }),
        // The body of an async page function and its one argument.
        eval: (fn, arg) => page.evaluate(([source, value]) => (0, eval)(`(${source})`)(value), [String(fn), arg ?? null]),
        async screenshot(file, width, height) {
          await page.setViewportSize({ width, height });
          await page.waitForTimeout(250);
          await page.screenshot({ path: file });
        },
        close: () => context.close(),
      };
    },
    close: () => browser.close(),
  };
}

const freePort = () => new Promise((ok, fail) => {
  const probe = createServer().once('error', fail).listen(0, '127.0.0.1', () => {
    const { port } = probe.address();
    probe.close(() => ok(port));
  });
});

/** One driver process per session: geckodriver serves only one session at a time. */
async function driverProcess(engine) {
  const port = await freePort();
  const command = engine === 'firefox' ? process.env.QA_GECKODRIVER || 'geckodriver' : process.env.QA_WEBKIT_DRIVER || 'WebKitWebDriver';
  const args = engine === 'firefox' ? ['--port', String(port), '--websocket-port', String(await freePort())] : [`--port=${port}`];
  const child = spawn(command, args, { stdio: 'ignore' });
  let spawnError;
  child.once('error', error => { spawnError = error; });
  const call = async (method, path, body) => {
    const response = await fetch(`http://127.0.0.1:${port}${path}`, {
      method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body),
      signal: AbortSignal.timeout(60_000),
    });
    const { value } = await response.json();
    if (!response.ok) throw new Error(`${engine} WebDriver ${path}: ${value?.error} ${value?.message}`);
    return value;
  };
  for (let i = 0; ; i += 1) {
    if (spawnError) throw spawnError;
    try { await call('GET', '/status'); break; } catch (error) {
      if (i > 100) { child.kill(); throw error; }
      await new Promise(ok => setTimeout(ok, 100));
    }
  }
  return { call, stop: () => child.kill() };
}

/** Firefox needs geckodriver; WebKit needs WebKitWebDriver (Ubuntu package webkit2gtk-driver, run under xvfb-run). */
async function webDriver(engine) {
  const capabilities = engine === 'firefox'
    ? { 'moz:firefoxOptions': { args: ['-headless'], ...(process.env.QA_FIREFOX_BINARY ? { binary: process.env.QA_FIREFOX_BINARY } : {}), prefs: { 'intl.accept_languages': 'en-US' } } }
    : { 'webkitgtk:browserOptions': { binary: process.env.QA_WEBKIT_BINARY || '/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser', args: ['--automation'] } };
  const open = new Set();
  let version = '';
  return {
    get label() { return `webdriver ${engine} ${version}`; },
    async session() {
      const driver = await driverProcess(engine);
      open.add(driver);
      const { call } = driver;
      const made = await call('POST', '/session', { capabilities: { alwaysMatch: capabilities } });
      version = made.capabilities.browserVersion;
      const at = `/session/${made.sessionId}`;
      await call('POST', `${at}/window/rect`, { width: 390, height: 664 }).catch(() => {});
      return {
        goto: url => call('POST', `${at}/url`, { url }),
        async eval(fn, arg) {
          const script = `const done=arguments[arguments.length-1];Promise.resolve().then(()=>(${fn})(arguments[0])).then(ok=>done({ok:ok===undefined?null:ok}),error=>done({error:String(error&&error.stack||error)}));`;
          const result = await call('POST', `${at}/execute/async`, { script, args: [arg ?? null] });
          if (!result) throw new Error('Document was unloaded');
          if (result.error) throw new Error(result.error);
          return result.ok;
        },
        async screenshot(file, width, height) {
          // Window chrome differs by engine, so size by the page's own viewport.
          for (let i = 0; i < 3; i += 1) {
            const [iw, ih] = await this.eval('() => [innerWidth, innerHeight]');
            if (iw === width && ih === height) break;
            const rect = await call('GET', `${at}/window/rect`);
            await call('POST', `${at}/window/rect`, { width: rect.width + width - iw, height: rect.height + height - ih });
          }
          await new Promise(ok => setTimeout(ok, 250));
          writeFileSync(file, Buffer.from(await call('GET', `${at}/screenshot`), 'base64'));
        },
        async close() {
          await call('DELETE', at).catch(() => {});
          driver.stop(); open.delete(driver);
        },
      };
    },
    close: () => { for (const driver of open) driver.stop(); },
  };
}

/** `mode`: auto (Playwright's build, else the system browser), playwright, or webdriver. */
export async function launch(engine, mode, playwrightRoot) {
  if (mode !== 'webdriver') {
    try { return await playwrightDriver(engine, playwrightRoot); } catch (error) {
      if (mode === 'playwright' || engine === 'chromium') throw error;
    }
  }
  return webDriver(engine);
}
