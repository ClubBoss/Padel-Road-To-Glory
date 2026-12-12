// Mobile/accessibility smoke for the premium challenger. usage: node qa.cjs <outDir>
const { chromium } = require('playwright'); const fs = require('fs');
const out = process.argv[2] || '/tmp/qa'; fs.mkdirSync(out, { recursive: true });
const KEY = 'padel_road_to_glory_experiment_bplus_hybrid_art_v1';
(async () => {
  const b = await chromium.launch(); const rows = [];
  for (const [w, h] of [[320, 640], [360, 740], [393, 852], [430, 932]]) for (const lang of ['en', 'ru']) for (const st of ['fresh', 'late']) for (const scale of [1, 1.25]) {
    if (scale !== 1 && w !== 320 && w !== 393) continue;
    const ctx = await b.newContext({ viewport: { width: w, height: h } }); const p = await ctx.newPage();
    if (st !== 'fresh') { const raw = JSON.parse(fs.readFileSync(`/tmp/states/${st}.json`)).raw; await p.addInitScript(([k, r]) => { if (!localStorage.getItem(k)) localStorage.setItem(k, r); }, [KEY, raw]); }
    await p.goto(`http://localhost:3000/?sportfirst=bplus-sport-hybrid-art&premium=1${lang === 'ru' ? '&lang=ru' : ''}`); await p.waitForTimeout(1200);
    if (scale !== 1) await p.addStyleTag({ content: `html{font-size:${scale * 100}% !important}` });
    for (const tab of lang === 'ru' ? ['Дом', 'Играть', 'Спортсмен', 'Карьера'] : ['Home', 'Play', 'Athlete', 'Career']) {
      const nav = p.getByRole('navigation').getByRole('button', { name: tab, exact: true }); if (await nav.count()) { await nav.first().click(); await p.waitForTimeout(350); }
      const r = await p.evaluate(() => {
        const bad = [...document.querySelectorAll('[data-premium-career] button, [data-premium-career] a')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.height < 40 || r.width < 40) && getComputedStyle(e).visibility !== 'hidden'; }).map(e => (e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 24) + ' ' + Math.round(e.getBoundingClientRect().width) + 'x' + Math.round(e.getBoundingClientRect().height));
        const wide = [...document.querySelectorAll('[data-premium-career] *:not(svg *):not(svg)')].filter(e => e.getBoundingClientRect().right > innerWidth + 1 && getComputedStyle(e).position !== 'fixed').length;
        return { overflowX: document.documentElement.scrollWidth > innerWidth, wideEls: wide, small: bad };
      });
      rows.push({ w, lang, st, scale, tab, ...r });
      if (w === 320 && scale === 1 && st === 'late') await p.screenshot({ path: `${out}/${lang}-320-${tab}.png` });
    }
    await ctx.close();
  }
  const fails = rows.filter(r => r.overflowX || r.wideEls || r.small.length);
  fs.writeFileSync(`${out}/qa.json`, JSON.stringify(rows, null, 1));
  console.log('checked', rows.length, 'views; failures', fails.length);
  for (const f of fails.slice(0, 12)) console.log(JSON.stringify(f));
  await b.close();
})();
