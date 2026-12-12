// usage: node rewards.cjs <outDir> <extraQuery> [width]
const { chromium } = require('playwright'); const fs = require('fs');
const [out, extra = '', w = '393'] = process.argv.slice(2);
const KEY = 'padel_road_to_glory_experiment_bplus_hybrid_art_v1';
(async () => {
  fs.mkdirSync(out, { recursive: true }); const b = await chromium.launch();
  for (const st of ['reward-common', 'reward-rare', 'reward-epic', 'reward-duplicate']) {
    const ctx = await b.newContext({ viewport: { width: +w, height: 760 }, deviceScaleFactor: 1 }); const p = await ctx.newPage();
    const raw = JSON.parse(fs.readFileSync(`/tmp/states/${st}.json`)).raw;
    await p.addInitScript(([k, r]) => { if (!localStorage.getItem(k)) localStorage.setItem(k, r); }, [KEY, raw]);
    await p.goto(`http://localhost:3000/?sportfirst=bplus-sport-hybrid-art${extra}`); await p.waitForTimeout(1200);
    await p.getByTestId('slice-shop').click(); await p.waitForTimeout(1800);
    const el = p.locator('[data-testid="premium-reward"], [data-testid="archive-receipt"]').first();
    await el.scrollIntoViewIfNeeded(); await p.waitForTimeout(300);
    await p.screenshot({ path: `${out}/${st}.png` }); await ctx.close();
  }
  await b.close();
})();
