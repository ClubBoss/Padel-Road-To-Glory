// usage: node capture.cjs <outDir> <extraQuery> [width] [states]
const { chromium } = require('playwright');
const fs = require('fs');
const [out, extra = '', w = '393', statesCsv = 'fresh,early,mid,late'] = process.argv.slice(2);
const KEY = 'padel_road_to_glory_experiment_bplus_hybrid_art_v1';
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch();
  for (const st of statesCsv.split(',')) {
    const ctx = await b.newContext({ viewport: { width: +w, height: process.env.TALL ? 2400 : Math.round(+w * 2.17) }, deviceScaleFactor: 1 });
    const p = await ctx.newPage(); const errs = [];
    p.on('pageerror', e => errs.push(String(e)));
    if (st !== 'fresh') {
      const raw = JSON.parse(fs.readFileSync(`/tmp/states/${st}.json`)).raw;
      await p.addInitScript(([k, r]) => { if (!localStorage.getItem(k)) localStorage.setItem(k, r); }, [KEY, raw]);
    }
    await p.goto(`http://localhost:3000/?sportfirst=bplus-sport-hybrid-art${extra}`); await p.waitForTimeout(1800);
    const tabs = ['Home', 'Play', 'Athlete', 'Career'];
    for (const t of tabs) {
      const nav = p.getByRole('navigation').getByRole('button', { name: t, exact: true });
      if (await nav.count()) { await nav.first().click(); await p.waitForTimeout(700); }
      await p.screenshot({ path: `${out}/${st}-${t.toLowerCase()}.png`, fullPage: true });
    }
    const ov = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth);
    console.log(st, 'overflowX', ov, 'errs', errs.length, errs[0] || '');
    await ctx.close();
  }
  await b.close();
})();
