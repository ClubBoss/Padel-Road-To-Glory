import { createRequire } from 'node:module';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';

const require = createRequire(resolve(process.env.PADEL_BROWSER_ROOT ?? '.', 'package.json'));
const { chromium } = require('playwright');
const axePath = require.resolve('axe-core/axe.min.js');
const evidence = process.env.SMOKE_EVIDENCE_DIR ?? 'artifacts/practice';
await mkdir(evidence, { recursive: true });
const browser = await chromium.launch({ headless: true, executablePath:process.env.PADEL_CHROMIUM, args: ['--enable-unsafe-swiftshader'] });
try {
  // A real fresh player, without skipping discovery or seeding a save.
  const newcomer = await browser.newPage({viewport:{width:393,height:852}});
  try {
    await newcomer.clock.install();
    await newcomer.goto(new URL('/legacy', process.env.SMOKE_URL ?? 'http://127.0.0.1:4173').href,{waitUntil:'networkidle'});
    await newcomer.screenshot({ path: evidence + '/title-393.png' });
    await newcomer.locator('[data-start="true"]').click();
    const room = newcomer.locator('[data-testid="room-phaser-host"][data-phaser-ready="true"]');
    await room.waitFor();
    for (const width of [320,375,393,430]) {
      await newcomer.setViewportSize({ width, height: 852 });
      assert.equal(await newcomer.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false);
      const canvas = await room.locator('canvas').boundingBox();
      assert.ok(canvas && canvas.width > 200 && canvas.height > 150);
      await newcomer.screenshot({ path: evidence + '/home-' + width + '.png' });
    }
    await newcomer.setViewportSize({ width:393, height:852 });
    await newcomer.evaluate(() => { document.documentElement.style.fontSize = '125%'; });
    assert.equal(await newcomer.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false);
    const largeTextAction = await newcomer.getByTestId('primary-action-cta').boundingBox();
    assert.ok(largeTextAction && largeTextAction.x >= 0 && largeTextAction.x + largeTextAction.width <= 394);
    await newcomer.screenshot({path:evidence+'/home-large-text-393.png'});
    await newcomer.evaluate(() => { document.documentElement.style.fontSize = ''; });
    const rack = await room.locator('canvas').boundingBox();
    assert.ok(rack);
    await newcomer.mouse.click(rack.x + rack.width * 170 / 576, rack.y + rack.height * 141 / 448);
    await newcomer.getByRole('dialog', { name: /Wall Racket Rack/i }).waitFor();
    await newcomer.getByRole('button', { name: /^Close Wall Racket Rack/i }).click();

    await newcomer.getByRole('button', { name:'Use the bed' }).focus();
    await newcomer.keyboard.press('Enter');
    await newcomer.getByRole('dialog', { name:'Recovery Bed' }).waitFor();
    await newcomer.keyboard.press('Escape');
    await newcomer.getByRole('dialog', { name:'Recovery Bed' }).waitFor({ state:'hidden' });

    await newcomer.getByTestId('primary-action-cta').getByText('Wall Drills (16s)', { exact: true }).click();
    const location = newcomer.getByTestId('home-location');
    await newcomer.locator('[data-testid="home-location"][data-location="court"]').waitFor();
    await room.locator('canvas:is([data-athlete-pose="ready"], [data-athlete-pose="swing"], [data-athlete-pose="step"])').waitFor();
    await newcomer.screenshot({ path:evidence+'/w08-activity-training-393.png' });
    const camera = newcomer.getByTestId('camera-mode-toggle');
    await camera.click();
    assert.equal(await location.getAttribute('data-location'), 'home');
    await camera.click();
    assert.equal(await location.getAttribute('data-location'), 'court');
    await newcomer.clock.fastForward(20000);
    await newcomer.getByTestId('last-activity-receipt').waitFor();
    await newcomer.getByTestId('primary-action-cta').getByText('Head to Court', { exact: true }).waitFor();
    await newcomer.screenshot({path:evidence+'/00-training-first-choice.png',fullPage:true});
    await newcomer.getByTestId('primary-action-cta').click();
    await newcomer.getByTestId('start-tactical-fixture').click();
    await newcomer.getByTestId('practice-match').waitFor();
    await newcomer.reload({ waitUntil: 'networkidle' });
    await newcomer.locator('nav[aria-label="Primary navigation"]').getByRole('button', { name: /Court/i }).click();
    await newcomer.getByRole('button', { name: 'Resume Changeover Match' }).click();
    await newcomer.getByRole('button', { name: 'Pause', exact: true }).click();
    const decision = newcomer.getByTestId('tactical-changeover');
    for (let point = 0; point < 14 && !await decision.isVisible(); point++) {
      await newcomer.getByRole('button', { name: 'Next', exact: true }).click();
    }
    await newcomer.getByRole('heading', { name: 'Neighborhood Open', exact: true }).waitFor();
    const choiceBox = await decision.getByRole('button', { name: /Defend deep/ }).boundingBox();
    assert.ok(choiceBox && choiceBox.y + choiceBox.height < 788, 'Changeover decisions stay above the bottom dock');
    await newcomer.screenshot({ path: evidence + '/w14-league-decision-393.png' });
    await decision.getByRole('button', { name: /Defend deep/ }).click();
    await newcomer.getByTestId('active-tactical-shift').filter({hasText:/Defend deep/}).waitFor();
    await newcomer.getByRole('button',{name:'See result',exact:true}).click();
    await newcomer.getByTestId('career-receipt').waitFor();
    await newcomer.screenshot({path:evidence+'/00-first-competitive-result.png',fullPage:true});
    await newcomer.getByRole('button',{name:'Back to Court',exact:true}).click();
    await newcomer.locator('nav[aria-label="Primary navigation"]').getByRole('button',{name:/Home/i}).click();
    const opportunity=newcomer.getByTestId('life-opportunity');
    await opportunity.waitFor();
    await opportunity.locator('summary').click();
    await newcomer.screenshot({path:evidence+'/00-life-opportunity.png',fullPage:true});
    await newcomer.getByTestId('life-choice-recover').click();
    await newcomer.getByRole('button', { name: 'Plan next', exact: true }).waitFor();
    await room.locator('canvas[data-athlete-pose="rest"]').waitFor();
    await newcomer.screenshot({ path:evidence+'/w08-activity-recovery-393.png' });
    await newcomer.clock.fastForward(20000);
    await newcomer.getByTestId('primary-action-cta').waitFor();
    await newcomer.getByTestId('life-journal').locator('summary').click();
    await newcomer.getByTestId('journal-first_set').waitFor();
    assert.equal(await newcomer.getByTestId('life-opportunity').count(),0);
    await newcomer.reload({waitUntil:'networkidle'});
    await newcomer.getByTestId('life-journal').waitFor();
    assert.equal(await newcomer.getByTestId('life-opportunity').count(),0);
    console.log('First-session and persistent optional life choice passed without skipping discovery.');
  } finally {await newcomer.close();}
  const outgoing = await browser.newPage({ viewport: { width: 393, height: 852 } });
  const returning = await browser.newPage({ viewport: { width: 393, height: 852 } });
  try {
    const url = new URL('/legacy', process.env.SMOKE_URL ?? 'http://127.0.0.1:4173').href;
    const key = 'padel_road_to_glory_save_v1';
    const careerEpoch = new Date(1765001300039);
    await outgoing.clock.install({ time: careerEpoch });
    await outgoing.goto(url, { waitUntil: 'networkidle' });
    await outgoing.clock.setFixedTime(careerEpoch);
    await outgoing.locator('[data-start="true"]').click();
    await outgoing.getByTestId('primary-action-cta').getByText('Wall Drills (16s)', { exact: true }).click();
    await outgoing.clock.setSystemTime(new Date(careerEpoch.getTime() + 20_000));
    await outgoing.clock.resume();
    const nav = outgoing.locator('nav[aria-label="Primary navigation"]');
    await nav.getByRole('button', { name: /Court/i }).click();
    for (let ordinal = 0; ordinal < 3; ordinal++) {
      await outgoing.getByTestId('start-career-fixture').click();
      await outgoing.getByRole('button', { name: 'See result', exact: true }).click();
      await outgoing.getByTestId('career-receipt').waitFor();
      await outgoing.getByRole('button', { name: 'Back to Court', exact: true }).click();
    }
    const sponsor = outgoing.getByTestId('sponsorship');
    if (!(await sponsor.evaluate(details => details.open))) await sponsor.locator('summary').click();
    await sponsor.getByRole('button', { name: /Sign local sponsor/ }).click();
    await sponsor.getByText('0/4 paid', { exact: true }).waitFor();
    await outgoing.screenshot({ path: evidence + '/w14-earned-sponsor-393.png' });
    await nav.getByRole('button', { name: /Town/i }).click();
    await outgoing.getByRole('tab', { name: /Pro & Room Shop/ }).click();
    const filmDesk = outgoing.getByTestId('shop-item-desk_film_station');
    await filmDesk.getByRole('button', { name: /Order Secondhand Film Station/ }).click();
    await outgoing.clock.fastForward(15_000);
    await outgoing.waitForFunction(key => JSON.parse(localStorage.getItem(key))?.state?.equippedItems?.desk === 'desk_film_station', key);
    await nav.getByRole('button', { name: /Home/i }).click();
    const programs = outgoing.getByTestId('development-programs');
    await programs.locator('summary').click();
    await programs.getByRole('button', { name: /Placement film/ }).click();
    await outgoing.waitForFunction(key => JSON.parse(localStorage.getItem(key))?.state?.developmentRun?.id === 'placement', key);
    await outgoing.screenshot({ path: evidence + '/w14-development-start-393.png' });
    const raw = await outgoing.evaluate(key => localStorage.getItem(key), key);
    await outgoing.close();
    await returning.clock.install({ time: new Date(JSON.parse(raw).savedAtMs + 48 * 3600_000) });
    await returning.addInitScript(({ key, raw }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, raw);
    }, { key, raw });
    await returning.goto(url, { waitUntil: 'networkidle' });
    await returning.getByRole('region', { name: 'Offline summary' }).getByText(/Placement film finished/).waitFor();
    await returning.screenshot({ path: evidence + '/w14-development-return-393.png' });
    const read = () => returning.evaluate(key => JSON.parse(localStorage.getItem(key)).state, key);
    await returning.waitForFunction(key => JSON.parse(localStorage.getItem(key))?.state?.lastDevelopment?.id === 'placement', key);
    const settled = await read();
    assert.equal(settled.developmentRun, undefined);
    assert.equal(settled.lastDevelopment.xp, 30);
    assert.equal(settled.sponsorship.paidInstallments, 4);
    assert.equal(settled.economy.cashCents - JSON.parse(raw).state.economy.cashCents, 8800);
    await returning.reload({ waitUntil: 'networkidle' });
    assert.deepEqual((await read()).skills, settled.skills);
  } finally {
    await Promise.all([outgoing.close(), returning.close()]);
  }
  const worker = await browser.newPage({ viewport:{ width:393, height:852 } });
  try {
    await worker.clock.install();
    await worker.goto(new URL('/legacy', process.env.SMOKE_URL ?? 'http://127.0.0.1:4173').href, { waitUntil:'networkidle' });
    await worker.locator('[data-start="true"]').click();
    await worker.locator('[data-testid="room-phaser-host"][data-phaser-ready="true"]').waitFor();
    await worker.getByTestId('home-alternative-work_cafe_shift').click();
    await worker.locator('[data-testid="home-location"][data-location="cafe"]').waitFor();
    await worker.locator('canvas:is([data-athlete-pose="barista"], [data-athlete-pose="work_reach"])').waitFor();
    await worker.screenshot({ path:evidence+'/w08-activity-work-393.png' });
    await worker.clock.fastForward(26000);
    await worker.getByTestId('last-activity-receipt').waitFor();
  } finally { await worker.close(); }

  const lifestyle = await browser.newPage({ viewport:{ width:393, height:852 } });
  try {
    await lifestyle.clock.install();
    await lifestyle.goto(new URL('/legacy', process.env.SMOKE_URL ?? 'http://127.0.0.1:4173').href, { waitUntil:'networkidle' });
    await lifestyle.locator('[data-start="true"]').click();
    const place = id => lifestyle.locator('canvas[data-home="' + id + '"]');
    await place('spare_room').waitFor();
    await lifestyle.screenshot({ path:evidence+'/w09-stage-1-borrowed-393.png' });
    const doActivity = async (id, elapsed) => {
      await lifestyle.getByTestId('open-actions-sheet').click();
      await lifestyle.getByTestId('action-' + id).getByRole('button', { name:'Start', exact:true }).click();
      await lifestyle.getByTestId('active-activity-bar').waitFor();
      await lifestyle.clock.fastForward(elapsed);
      await lifestyle.getByTestId('active-activity-bar').waitFor({ state:'hidden' });
    };
    const homes = lifestyle.getByTestId('open-housing');
    await homes.click();
    const studio = lifestyle.getByTestId('move-home-rental');
    const loft = lifestyle.getByTestId('move-home-loft');
    assert.equal(await studio.isDisabled(), false);
    assert.equal(await loft.isDisabled(), true);
    await lifestyle.screenshot({ path:evidence+'/w09-home-choice-393.png' });
    await lifestyle.getByRole('button', { name:'Close Next Kit & Home Upgrade' }).click();
    await doActivity('work_cafe_shift', 26000);
    await homes.click();
    assert.equal(await studio.isDisabled(), false);
    await studio.click();
    await place('rental').waitFor();
    await lifestyle.getByTestId('home-quick-upgrade').click();
    await lifestyle.getByTestId('order-next-improvement-btn').click();
    await lifestyle.getByRole('dialog').waitFor({state:'hidden'});
    await lifestyle.clock.fastForward(10000);
    await lifestyle.locator('canvas[data-decor="lamp_w09"]').waitFor();
    await lifestyle.screenshot({ path:evidence+'/w09-stage-2-studio-393.png' });
    for (let shift=0; shift<3; shift++) {
      await doActivity('rest_bed_recovery', 14000);
      await doActivity('eat_pantry_bowl', 12000);
      await doActivity('work_cafe_shift', 26000);
    }
    for (let shift=0; shift<5; shift++) {
      await lifestyle.getByTestId('earned-routines').locator('summary').click();
      await lifestyle.getByTestId('routine-workday').click();
      await lifestyle.getByTestId('active-activity-bar').waitFor();
      await lifestyle.clock.fastForward(50000);
      await lifestyle.getByTestId('active-activity-bar').waitFor({ state:'hidden' });
    }
    await homes.click();
    assert.equal(await loft.isDisabled(), false);
    await loft.click();
    await place('loft').waitFor();
    await lifestyle.locator('canvas[data-decor="lamp_w09"]').waitFor();
    await lifestyle.screenshot({ path:evidence+'/w09-stage-3-loft-393.png' });
    await lifestyle.reload({ waitUntil:'networkidle' });
    await place('loft').waitFor();
    await lifestyle.getByRole('button', { name:'Use the bed' }).click();
    assert.match(await lifestyle.getByRole('dialog',{name:'Recovery Bed'}).innerText(), /10s/);
    await lifestyle.getByRole('button', { name:'Close Recovery Bed' }).click();
    const nav = lifestyle.locator('nav[aria-label="Primary navigation"]');
    for (let fixture=0; fixture<3; fixture++) {
      await doActivity('rest_bed_recovery', 12000);
      await doActivity('eat_pantry_bowl', 12000);
      await doActivity('train_wall_drills', 18000);
      await nav.getByRole('button', { name:/Court/i }).click();
      await lifestyle.getByTestId('start-career-fixture').click();
      await lifestyle.getByRole('button', { name:'See result', exact:true }).click();
      await lifestyle.getByTestId('career-receipt').waitFor();
      await nav.getByRole('button', { name:/Home/i }).click();
    }
    await doActivity('rest_bed_recovery', 12000);
    await doActivity('train_wall_drills', 18000);
    await place('loft').waitFor();
    await lifestyle.evaluate(() => window.scrollTo(0, 0));
    await lifestyle.screenshot({ path:evidence+'/w09-first-season-home-393.png' });
    await lifestyle.getByText('Career journal', { exact:true }).click();
    await lifestyle.getByTestId('coach-club-clinic').click();
    await lifestyle.locator('[data-testid="home-location"][data-location="court"]').waitFor();
    await lifestyle.getByTestId('active-activity-bar').getByText('Club Clinic').waitFor();
    await lifestyle.locator('canvas:is([data-athlete-pose="ready"], [data-athlete-pose="swing"], [data-athlete-pose="step"])').waitFor();
    await lifestyle.locator('.home-diorama').scrollIntoViewIfNeeded();
    await lifestyle.evaluate(async () => {
      document.getElementById('root').scrollTop = 0;
      document.body.scrollTop = 0;
      document.documentElement.scrollTop = 0;
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    });
    await lifestyle.screenshot({ path:evidence+'/w09-clinic-393.png' });
    await lifestyle.clock.fastForward(28000);
    await lifestyle.getByTestId('last-activity-receipt').getByText('Lead a Club Clinic', { exact:true }).waitFor();
    await lifestyle.getByTestId('open-actions-sheet').click();
    await lifestyle.getByTestId('action-work_proshop_desk').getByRole('button', { name: 'Start', exact: true }).click();
    await lifestyle.locator('canvas[data-venue="pro_shop"]').waitFor();
    await lifestyle.locator('canvas:is([data-athlete-pose="study"], [data-athlete-pose="work_reach"])').waitFor();
    await lifestyle.screenshot({ path: evidence + '/w13-pro-shop-shift-393.png' });
    await lifestyle.clock.fastForward(30000);
    await lifestyle.getByTestId('last-activity-receipt').getByText('Club Pro-Shop Assistant', { exact: true }).waitFor();
    console.log('Housing progression, affordable improvement and saved recovery timing passed.');
  } finally { await lifestyle.close(); }

  const page = await browser.newPage({ viewport: { width: 393, height: 852 } });
  page.setDefaultTimeout(20000);
  const errors = [];
  const accessibility = [];
  async function audit(name,target=page) {
    await target.addScriptTag({path:axePath});
    const scan = await target.evaluate(async () => {
      const r = await window.axe.run(document, {runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa']}});
      return {passes:r.passes.length, incomplete:r.incomplete.length, violations:r.violations.map(v=>({id:v.id,impact:v.impact,description:v.description,helpUrl:v.helpUrl,nodes:v.nodes.map(n=>({target:n.target,failureSummary:n.failureSummary}))}))};
    });
    accessibility.push({name,viewport:target.viewportSize(),...scan});
    await writeFile(evidence+'/accessibility.json',JSON.stringify(accessibility,null,2));
    console.log('A11Y '+name+': '+scan.violations.length+' rules flagged');
  }
  page.on('pageerror', e => errors.push(e.message));
  await page.clock.install();
  await page.goto(new URL('/legacy', process.env.SMOKE_URL ?? 'http://127.0.0.1:4173').href, { waitUntil: 'networkidle' });
  await page.locator('[data-start="true"]').click();
  await page.locator('[data-testid="room-phaser-host"][data-phaser-ready="true"]').waitFor();
  await page.getByRole('button', { name: /Open athlete profile and settings/i }).click();
  await page.getByRole('button', { name: /Progressive Discovery/i }).click();
  await page.getByRole('button', { name: /^Close /i }).click();
  await page.locator('nav[aria-label="Primary navigation"]').getByRole('button', { name: /Court/i }).click();
  await page.getByTestId('court-formation').waitFor();
  for (const asset of ['home', 'town']) {
    const response = await page.request.get(new URL('/assets/w07/' + asset + '.webp', page.url()).href);
    assert.equal(response.status(), 200, asset + ' visual asset');
    assert.match(response.headers()['content-type'], /^image\/webp/);
  }
  for (const asset of ['municipal-court', 'municipal-training', 'coastal-court', 'coastal-training', 'arena-court', 'arena-training']) {
    const response = await page.request.get(new URL('/assets/w13/' + asset + '.png', page.url()).href);
    assert.equal(response.status(), 200, asset + ' visual asset');
    assert.match(response.headers()['content-type'], /^image\/png/);
  }
  assert.equal(await page.getByTestId('court-formation').locator('image').first().getAttribute('href'),
    '/assets/w13/municipal-court.png');
  for (const width of [320,375,393,430]) {
    await page.setViewportSize({ width, height:852 });
    const formation = await page.getByTestId('court-formation').boundingBox();
    assert.ok(formation && formation.x >= 0 && formation.x + formation.width <= width + 1);
    const labels = await page.getByTestId('court-formation').locator('[data-court-nameplate]').evaluateAll(
      nodes => nodes.map(node => ({ left: node.getBoundingClientRect().left, right: node.getBoundingClientRect().right })),
    );
    assert.equal(labels.length, 4);
    assert.ok(labels[0].right < labels[1].left && labels[2].right < labels[3].left, 'court labels at ' + width);
    await page.screenshot({ path: evidence + '/formation-' + width + '.png' });
  }
  await page.setViewportSize({ width:393, height:852 });
  await page.screenshot({ path: evidence + '/01-formation-393.png', fullPage: true });
  await audit('court-formation');
  await page.emulateMedia({ reducedMotion:'reduce' });
  await page.getByTestId('start-practice-match').click();
  await page.getByRole('button', { name:'Play', exact:true }).waitFor();
  assert.equal(await page.getByTestId('rally-ball-layer').count(),0);
  await page.getByRole('button', { name:'Back to Court', exact:true }).click();
  await page.emulateMedia({ reducedMotion:'no-preference' });
  await page.getByTestId('start-tactical-practice').click();
  await page.getByRole('button', { name: 'Pause', exact: true }).click();
  const changeover = page.getByTestId('tactical-changeover');
  for (let point = 0; point < 14 && !await changeover.isVisible(); point++) {
    await page.getByRole('button', { name: 'Next', exact: true }).click();
  }
  await changeover.getByRole('button', { name: /Defend deep/ }).click();
  await page.getByTestId('active-tactical-shift').filter({hasText:/Defend deep/}).waitFor();
  await page.screenshot({ path: evidence + '/w14-tactical-practice-393.png' });
  await page.getByRole('button', { name: 'Back to Court', exact: true }).click();
  await page.getByTestId('start-practice-match').click();
  const match = page.getByTestId('practice-match');
  await match.waitFor();
  assert.ok(await page.evaluate(() => window.scrollY < 2), 'Live match starts at the score');
  const ball = page.getByTestId('rally-ball-core');
  await ball.waitFor({ state:'attached' });
  const moved = await page.evaluate(() => new Promise(resolve => {
    const court = document.querySelector('[data-testid="rally-court"]');
    const observer = new MutationObserver(records => {
      if (records.some(record => record.target.matches('[data-testid="rally-ball-core"]') &&
          record.target.getAttribute(record.attributeName) !== record.oldValue)) {
        observer.disconnect();
        resolve(true);
      }
    });
    observer.observe(court, {subtree:true, attributes:true, attributeOldValue:true, attributeFilter:['cx','cy']});
    setTimeout(() => { observer.disconnect(); resolve(false); }, 4000);
  }));
  assert.equal(moved, true, 'Live play moves the ball across the court');
  await page.getByTestId('rally-court').locator('[data-pose="serve"], [data-pose="swing"], [data-pose="overhead"]').first().waitFor({ state:'attached' });
  await page.screenshot({ path: evidence + '/match-live-393.png' });
  await page.getByRole('button', { name: 'Pause', exact: true }).click();
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await page.getByTestId('point-reaction').waitFor();
  assert.equal(await page.getByTestId('rally-court').locator('[data-pose="celebrate"]').count(), 2);
  await page.screenshot({ path: evidence + '/02-match-393.png', fullPage: true });
  await audit('match-playback');
  await page.getByRole('button', { name: 'See result', exact: true }).click();
  const result = match.getByRole('heading', { name: /Set won!|Set lost/ });
  await result.waitFor();
  const original = await match.locator('div.rounded-xl').last().innerText();
  const originalHeading = await result.innerText();
  await page.screenshot({ path: evidence + '/03-result-393.png', fullPage: true });
  await audit('match-result');
  await page.getByRole('button', { name: 'Key points', exact: true }).click();
  assert.equal(await page.getByRole('button', {name:'Key points',exact:true}).getAttribute('aria-pressed'),'true');
  await page.getByRole('button', {name:'Next key',exact:true}).click();
  const bar = page.getByRole('progressbar', {name:'Match playback'});
  const first = Number(await bar.getAttribute('aria-valuenow'));
  assert.ok(first >= 1);
  if (await page.getByRole('button', {name:'Next key',exact:true}).count()) {
    await page.getByRole('button', {name:'Next key',exact:true}).click();
    assert.ok(Number(await bar.getAttribute('aria-valuenow')) > first);
  }
  await page.getByRole('button', {name:'See result',exact:true}).click();
  assert.equal(await result.innerText(), originalHeading);
  assert.equal(await match.locator('div.rounded-xl').last().innerText(), original);
  await page.getByRole('button', {name:'Full set',exact:true}).click();
  await page.getByRole('button', {name:'See result',exact:true}).click();
  await page.getByRole('button', { name: 'Replay same set', exact: true }).click();
  assert.ok(await page.evaluate(() => window.scrollY < 2 && document.activeElement?.tagName === 'H2'),
    'Restart returns to the score and restores match focus');
  await page.getByRole('button', { name: 'See result', exact: true }).click();
  assert.equal(await result.innerText(), originalHeading);
  assert.equal(await match.locator('div.rounded-xl').last().innerText(), original);
  for (const [width, height] of [[320, 568], [375, 667], [430, 932]]) {
    await page.setViewportSize({ width, height });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false);
    await page.screenshot({ path: evidence + '/04-result-' + width + '.png', fullPage: true });
  }
  await page.getByRole('button', { name: 'Back to Court', exact: true }).click();
  await page.getByTestId('start-practice-match').waitFor();
  await page.getByTestId('toggle-court-prep').click();
  const setup = page.getByRole('dialog', { name: 'Match setup' });
  await setup.getByRole('radio', { name: /Patient defense/ }).click();
  await setup.getByRole('button', { name: 'Close Match setup', exact: true }).click();
  await page.getByTestId('start-career-fixture').click();
  await match.waitFor();
  await page.getByRole('button', { name: 'See result', exact: true }).click();
  const receipt = await page.getByTestId('career-receipt').innerText();
  const earnedSkills = await page.getByTestId('match-skill-experience').innerText();
  const openingReview=page.getByTestId('return-setup-review');
  const openingText=await openingReview.locator('summary').innerText();
  assert.match(openingText,/Deep returns: \d+\/\d+/);
  assert.match(earnedSkills,/Experience from play/);
  await page.screenshot({path:evidence+'/w10-match-experience-393.png',fullPage:true});
  assert.match(await match.innerText(), /Defend deep/);
  const insight = await page.getByTestId('match-insights').innerText();
  await page.screenshot({ path: evidence + '/05-league-result.png', fullPage: true });
  await page.getByRole('button', { name: 'Back to Court', exact: true }).click();
  const rating = await page.getByTestId('league-rating').innerText();
  await page.reload({ waitUntil: 'networkidle' });
  await page.locator('nav[aria-label="Primary navigation"]').getByRole('button', { name: /Court/i }).click();
  await page.getByTestId('toggle-match-history').click();
  await page.getByTestId('replay-court_opening').click();
  await page.getByRole('button', { name: 'See result', exact: true }).click();
  assert.equal(await page.getByTestId('career-receipt').innerText(), receipt);
  assert.equal(await page.getByTestId('match-skill-experience').innerText(), earnedSkills);
  assert.equal(await page.getByTestId('return-setup-review').locator('summary').innerText(),openingText);
  assert.equal(await page.getByTestId('match-insights').innerText(), insight);
  assert.match(await match.innerText(), /Defend deep/);
  await page.getByRole('button', { name: 'Back to Court', exact: true }).click();
  assert.equal(await page.getByTestId('league-rating').innerText(), rating);
  await page.screenshot({ path: evidence + '/06-league-after-reload.png', fullPage: true });
  for (let i = 0; i < 2; i++) {
    if (await page.getByTestId('start-career-fixture').isDisabled()) {
      await page.locator('nav[aria-label="Primary navigation"]').getByRole('button', { name: /Home/i }).click();
      for (const name of [/Home Pasta Bowl/, /Rest on Bed/, /Mobility Stretch & Walk/]) {
        await page.getByTestId('open-actions-sheet').click();
        const dialog = page.getByRole('dialog');
        const item = dialog.locator('div.rounded-xl').filter({ hasText: name }).filter({ has: page.getByRole('button', { name: /^Start$/ }) }).last();
        await item.getByRole('button', { name: /^Start$/ }).click();
        await page.clock.fastForward(25000);
        await page.getByTestId('primary-action-cta').waitFor();
      }
      await page.locator('nav[aria-label="Primary navigation"]').getByRole('button', { name: /Court/i }).click();
    }
    assert.equal(await page.getByTestId('start-career-fixture').isEnabled(), true, await page.getByTestId('local-league').innerText());
    await page.getByTestId('start-career-fixture').click();
    await match.waitFor();
    await page.getByRole('button', { name: 'See result', exact: true }).click();
    await page.getByRole('button', { name: 'Back to Court', exact: true }).click();
  }
  assert.match(await page.getByTestId('local-league').innerText(), /Season 2/);
  assert.equal(await page.getByTestId('start-career-fixture').isDisabled(), true);
  await page.screenshot({ path: evidence + '/07-season-preparation.png', fullPage: true });
  await page.getByTestId('season-contracts').locator('summary').click();
  await page.screenshot({path:evidence+'/07-season-invitations.png',fullPage:true});
  await page.getByTestId('contract-club_ambassador').click();
  await page.getByTestId('active-contract').waitFor();
  await audit('season-contracts');
  const preparation = page.getByTestId('match-preparation-plans');
  if (await preparation.getAttribute('open') === null) await preparation.locator('summary').click();
  await page.getByTestId('preparation-quick').waitFor();
  await page.screenshot({path:evidence+'/07-adaptive-preparation.png',fullPage:true});
  await audit('preparation-plans');
  await page.locator('nav[aria-label="Primary navigation"]').getByRole('button', { name: /Home/i }).click();
  await page.getByTestId('earned-routines').locator('summary').click();
  await page.screenshot({ path: evidence + '/08-earned-routines.png', fullPage: true });
  await page.getByTestId('routine-technical').click();
  await page.getByText('Up next (2/2)', { exact: true }).waitFor();
  await page.screenshot({ path: evidence + '/09-routine-queue.png', fullPage: true });
  await page.clock.fastForward(65000);
  await page.getByTestId('earned-routines').waitFor();
  await page.locator('nav[aria-label="Primary navigation"]').getByRole('button', { name: /Court/i }).click();
  assert.equal(await page.getByTestId('start-career-fixture').isEnabled(), true);
  await page.getByTestId('start-career-fixture').click();
  await match.waitFor();
  await page.getByRole('button', { name: 'See result', exact: true }).click();
  await page.getByRole('button', { name: 'Back to Court', exact: true }).click();
  if (await page.getByTestId('toggle-match-history').getAttribute('aria-expanded') !== 'true') await page.getByTestId('toggle-match-history').click();
  await page.getByTestId('replay-court_opening-3').waitFor();
  await page.screenshot({ path: evidence + '/10-season-two.png', fullPage: true });
  await page.locator('nav[aria-label="Primary navigation"]').getByRole('button', { name: /Town/i }).click();
  await page.getByTestId('town-map').waitFor();
  for (const width of [320,375,393,430]) {
    await page.setViewportSize({width,height: 852});
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false, 'town width ' + width);
    for (const place of ['home','cafe','gym','park','club','shop']) {
      const b = await page.getByTestId('town-place-' + place).boundingBox();
      assert.ok(b && b.width >= 44 && b.height >= 44, place + ' hit target');
    }
    await page.screenshot({path:evidence + '/town-' + width + '.png',fullPage:true});
  }
  await page.screenshot({ path: evidence + '/11-town-map.png', fullPage: true });
  await audit('town-map');
  await page.getByTestId('town-place-shop').click();
  await page.getByRole('button', { name: 'Browse equipment' }).click();
  assert.equal(await page.getByRole('tab', { name: /Pro & Room Shop/ }).getAttribute('aria-selected'), 'true');
  await page.setViewportSize({ width:393, height:852 });
  const comparison = page.getByTestId('compare-racket_light_control');
  await comparison.getByText('Compare with equipped racket').click();
  await comparison.getByText('Candidate', {exact:true}).waitFor();
  await page.screenshot({ path:evidence+'/w08-equipment-393.png' });
  await page.getByRole('tab', { name: 'Town map' }).click();
  await page.getByTestId('town-place-home').click();
  await page.getByTestId('town-action-rest_bed_recovery').click();
  await page.getByTestId('active-activity-bar').waitFor();
  await page.clock.fastForward(25000);
  await page.getByTestId('primary-action-cta').waitFor();
  await page.locator('nav[aria-label="Primary navigation"]').getByRole('button', { name: /Town/i }).click();
  await page.getByRole('tab', {name: /Club People/}).click();
  await page.getByTestId('coach-talk').click();
  await page.getByTestId('coach-advice').waitFor();
  await page.screenshot({path:evidence + '/12-coach.png',fullPage:true});
  await audit('people');
  await page.locator('nav[aria-label="Primary navigation"]').getByRole('button', { name: /Athlete/i }).click();
  await page.getByTestId('athlete-progress-portrait').waitFor();
  for(const id of ['power','agility','control']) await page.getByTestId('axis-benefit-'+id).waitFor();
  assert.equal(await page.locator('[data-testid^="axis-row-"]').count(),3);
  const skills = page.getByTestId('athlete-skills-details');
  assert.notEqual(await skills.getAttribute('open'), null);
  await skills.locator('summary').click();
  assert.equal(await skills.getAttribute('open'), null);
  await skills.locator('summary').click();
  assert.notEqual(await skills.getAttribute('open'), null);
  for (const width of [320,375,393,430]) {
    await page.setViewportSize({width,height:852});
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1),false);
    for (const id of ['home','town','court','athlete']) {
      const label = page.getByTestId('nav-label-' + id);
      assert.equal(await label.evaluate(el=>el.scrollWidth > el.clientWidth + 1),false,id + ' label at ' + width);
    }
    await page.screenshot({path:evidence + '/athlete-' + width + '.png',fullPage:true});
  }
  await page.screenshot({path:evidence + '/13-athlete.png',fullPage:true});
  await audit('athlete');
  // Inspect actual new technique UI without changing this career's build or economy.
  await page.getByRole('tab',{name:/^Techniques/}).click();
  await page.getByTestId('technique-paths').waitFor();
  await page.getByRole('button',{name:/Power \d+/}).click();
  await page.getByTestId('technique-node-perk_overhead_placement').click();
  const advanced=page.getByTestId('technique-perk_overhead_placement');
  await advanced.getByTestId('technique-dependency').waitFor();
  assert.match(await advanced.innerText(),/Net Poach Timing mastery/);
  await page.screenshot({path:evidence+'/w10-power-dependency-393.png',fullPage:true});
  await page.getByRole('button',{name:/Agility \d+/}).click();
  await page.getByTestId('technique-node-perk_low_ball_counter').click();
  assert.match(await page.getByTestId('technique-perk_low_ball_counter').innerText(),/Double-Glass Rescue mastery/);
  await page.screenshot({path:evidence+'/w10-agility-dependency-393.png',fullPage:true});
  await page.getByRole('button',{name:/Control \d+/}).click();
  await page.getByTestId('technique-node-perk_return_placement').click();
  assert.match(await page.getByTestId('technique-perk_return_placement').innerText(),/Precision Lob mastery/);
  await page.screenshot({path:evidence+'/w10-control-dependency-393.png',fullPage:true});
  await page.getByTestId('technique-node-perk_precision_lob').click();
  const lob = page.getByTestId('technique-perk_precision_lob');
  await lob.waitFor();
  await lob.getByTestId('technique-benefit').waitFor();
  const routes=lob.getByTestId('technique-training-perk_precision_lob');
  assert.equal(await routes.getAttribute('open'),null);
  await routes.locator('summary').click();
  assert.notEqual(await routes.getAttribute('open'),null);
  await page.screenshot({path:evidence+'/w10-training-options-393.png',fullPage:true});
  await routes.locator('summary').click();
  for(const width of [320,393,430]){
    await page.setViewportSize({width,height:852});
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
    await page.screenshot({path:evidence+'/w10-techniques-'+width+'.png',fullPage:true});
  }
  await page.setViewportSize({width:393,height:852});
  await page.getByTestId('recovery-reset-synergy').locator('summary').click();
  await page.getByTestId('recovery-reset-synergy').getByRole('button',{name:/Double-Glass Rescue/}).click();
  await page.getByTestId('technique-perk_glass_retriever').waitFor();
  await page.screenshot({path:evidence+'/w10-hybrid-navigation-393.png',fullPage:true});
  await page.getByRole('tab',{name:'Stats'}).click();
  await page.getByTestId('career-honors').locator('summary').click();
  await audit('career-honors');
  await page.screenshot({path:evidence+'/13-career-honors.png',fullPage:true});
  await page.locator('nav[aria-label="Primary navigation"]').getByRole('button', { name: /Home/i }).click();
  const journal = page.getByTestId('career-journey');
  assert.equal(await journal.isVisible(), false);
  await page.getByText('Career journal', { exact:true }).click();
  await journal.waitFor();
  await page.screenshot({path:evidence + '/14-home-journey.png',fullPage:true});
  await audit('home');
  for (const width of [320, 375, 393, 430]) {
    await page.setViewportSize({ width, height: 852 });
    for (const label of ['Use the bed', 'Open the racket rack', 'Open the tactics desk', 'Open the sports bag']) {
      const box = await page.getByRole('button', { name: label, exact: true }).boundingBox();
      assert.ok(box && box.width >= 44 && box.height >= 44 && box.x >= 0 && box.x + box.width <= width + 1, label);
    }
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false);
  }
  await page.setViewportSize({ width: 393, height: 852 });
  // Complete the signed second season using the adaptive plan, and verify its persisted payout.
  await page.locator('nav[aria-label="Primary navigation"]').getByRole('button',{name:/Court/i}).click();
  for(let i=0;i<2;i++){
    if(await page.getByTestId('start-career-fixture').isDisabled()){
      await page.getByTestId('match-preparation-plans').locator('summary').click();
      await page.getByTestId('preparation-quick').click();
      await page.clock.fastForward(65000);
      await page.getByTestId('primary-action-cta').waitFor();
      await page.locator('nav[aria-label="Primary navigation"]').getByRole('button',{name:/Court/i}).click();
    }
    assert.equal(await page.getByTestId('start-career-fixture').isEnabled(),true);
    await page.getByTestId('start-career-fixture').click();
    await match.waitFor();
    await page.getByRole('button',{name:'See result',exact:true}).click();
    if(i===1){
      assert.match(await page.getByTestId('contract-receipt').innerText(),/\$32 earned/);
      await page.screenshot({path:evidence+'/15-contract-paid.png',fullPage:true});
    }
    await page.getByRole('button',{name:'Back to Court',exact:true}).click();
  }
  await page.reload({waitUntil:'networkidle'});
  await page.locator('nav[aria-label="Primary navigation"]').getByRole('button',{name:/Court/i}).click();
  await page.getByTestId('season-contracts').locator('summary').click();
  assert.match(await page.getByTestId('last-contract').innerText(),/Season 2: Paid \$32/);
  await page.getByTestId('toggle-match-history').click();
  await page.getByTestId('replay-club_final-5').click();
  await page.getByRole('button',{name:'See result',exact:true}).click();
  assert.match(await page.getByTestId('contract-receipt').innerText(),/\$32 earned/);
  // Separate deterministic QA fixture with six actual settled league matches.
  const cupPage=await browser.newPage({viewport:{width:393,height:852}});
  try{
    const raw=await readFile(evidence+'/cup-fixture.json','utf8');
    await cupPage.addInitScript(raw=>{
      if(!localStorage.getItem('padel_road_to_glory_save_v1'))localStorage.setItem('padel_road_to_glory_save_v1',raw);
    },raw);
    await cupPage.clock.install();
    await cupPage.goto(new URL('/legacy', process.env.SMOKE_URL ?? 'http://127.0.0.1:4173').href,{waitUntil:'networkidle'});
    const nav=cupPage.locator('nav[aria-label="Primary navigation"]');
    await nav.getByRole('button',{name:/Court/i}).click();
    await nav.getByRole('button',{name:/Town/i}).click();
    await cupPage.getByTestId('world-journey').waitFor();
    await cupPage.getByTestId('coastal-academy').waitFor();
    await cupPage.getByTestId('last-partnership-story').locator('summary').click();
    assert.match(await cupPage.getByTestId('last-partnership-story').innerText(),/Across the coast/);
    for(const width of [320,393,430]){
      await cupPage.setViewportSize({width,height:852});
      assert.equal(await cupPage.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
      await cupPage.screenshot({path:evidence+'/w11-regional-invitation-'+width+'.png',fullPage:true});
    }
    await cupPage.setViewportSize({width:393,height:852});
    await nav.getByRole('button',{name:/Court/i}).click();
    await cupPage.getByTestId('regional-cup').locator('summary').click();
    await cupPage.getByTestId('enter-cup').click();
    await cupPage.getByTestId('cup-bracket').waitFor();
    await cupPage.getByTestId('full-cup-draw').waitFor();
    await audit('regional-cup',cupPage);
    await cupPage.screenshot({path:evidence+'/16-cup-bracket.png',fullPage:true});
    const rating=await cupPage.getByTestId('league-rating').innerText();
    for(let i=0;i<2;i++){
      await cupPage.getByTestId('play-cup-round').click();
      await cupPage.getByRole('button',{name:'See result',exact:true}).click();
      const receipt=await cupPage.getByTestId('cup-receipt').innerText();
      await cupPage.screenshot({path:evidence+'/17-cup-round-'+i+'.png',fullPage:true});
      await cupPage.getByRole('button',{name:'Back to Court',exact:true}).click();
      await cupPage.getByTestId('regional-cup').locator('summary').click();
      if(receipt.includes('Eliminated'))break;
    }
    await cupPage.reload({waitUntil:'networkidle'});
    await nav.getByRole('button',{name:/Court/i}).click();
    assert.equal(await cupPage.getByTestId('league-rating').innerText(),rating);
    await cupPage.getByTestId('regional-cup').locator('summary').click();
    await cupPage.getByTestId('replay-cup-0').click();
    await cupPage.getByRole('button',{name:'See result',exact:true}).click();
    await cupPage.getByTestId('cup-receipt').waitFor();
    console.log('Qualified cup fixture, knockout round, reload and replay passed.');
  }finally{await cupPage.close();}
  // Independent regional career: real academy session, distinct art, persisted memories.
  const academyPage=await browser.newPage({viewport:{width:393,height:852}});
  try {
    const raw=await readFile(evidence+'/cup-fixture.json','utf8');
    await academyPage.addInitScript(raw=>{
      if(!localStorage.getItem('padel_road_to_glory_save_v1'))localStorage.setItem('padel_road_to_glory_save_v1',raw);
    },raw);
    await academyPage.clock.install();
    await academyPage.goto(new URL('/legacy', process.env.SMOKE_URL ?? 'http://127.0.0.1:4173').href,{waitUntil:'networkidle'});
    const nav=academyPage.locator('nav[aria-label="Primary navigation"]');
    const invitation=academyPage.getByTestId('home-alternative-world_invitation');
    assert.match(await invitation.innerText(),/Visit academy/);
    await academyPage.screenshot({path:evidence+'/w12-home-invitation-393.png',fullPage:true});
    await invitation.click();
    await academyPage.getByTestId('mara-dialogue').locator('summary').click();
    await academyPage.getByTestId('coastal-academy').locator('img').first().evaluate(img=>img.decode());
    await academyPage.screenshot({path:evidence+'/w11-mara-academy-393.png',fullPage:true});
    await academyPage.getByTestId('start-coastal-exchange').click();
    await academyPage.locator('canvas[data-venue="coastal_academy"]').waitFor();
    assert.match(await academyPage.getByTestId('home-location').innerText(),/Coastal Academy/);
    await academyPage.screenshot({path:evidence+'/w11-academy-training-393.png',fullPage:true});
    await academyPage.clock.fastForward(26000);
    await academyPage.getByTestId('active-activity-bar').waitFor({state:'hidden'});
    await academyPage.getByTestId('last-activity-receipt').getByText('Coastal Academy Exchange',{exact:true}).waitFor();
    await academyPage.reload({waitUntil:'networkidle'});
    await nav.getByRole('button',{name:/Home/i}).click();
    await academyPage.getByText('Career journal',{exact:true}).click();
    await academyPage.getByTestId('world-story-journal').getByTestId('last-partnership-story').locator('summary').click();
    const memories=academyPage.getByTestId('partnership-memories');
    assert.match(await memories.innerText(),/North Court, 7-5/);
    assert.equal(await memories.locator('h5').count(),3);
    await academyPage.screenshot({path:evidence+'/w11-earned-memories-393.png',fullPage:true});
    console.log('Regional academy scene, completed exchange and persisted story memories passed.');
  } finally {await academyPage.close();}
  const arenaPage=await browser.newPage({viewport:{width:393,height:852}});
  try{
    const raw=await readFile(evidence+'/elite-cup-fixture.json','utf8');
    await arenaPage.addInitScript(raw=>{
      if(!localStorage.getItem('padel_road_to_glory_save_v1'))localStorage.setItem('padel_road_to_glory_save_v1',raw);
    },raw);
    await arenaPage.clock.install();
    await arenaPage.goto(new URL('/legacy', process.env.SMOKE_URL ?? 'http://127.0.0.1:4173').href,{waitUntil:'networkidle'});
    const nav=arenaPage.locator('nav[aria-label="Primary navigation"]');
    await nav.getByRole('button',{name:/Town/i}).click();
    await arenaPage.getByTestId('champions-arena').waitFor();
    assert.equal(await arenaPage.getByTestId('champion-legacy').count(),0);
    await arenaPage.getByTestId('rafi-dialogue').locator('summary').click();
    await arenaPage.getByTestId('champions-arena').locator('img').first().evaluate(img=>img.decode());
    await arenaPage.screenshot({path:evidence+'/w11-rafi-arena-393.png',fullPage:true});
    await arenaPage.getByTestId('start-arena-exchange').click();
    await arenaPage.locator('canvas[data-venue="champions_arena"]').waitFor();
    assert.match(await arenaPage.getByTestId('home-location').innerText(),/Champions Arena/);
    await arenaPage.screenshot({path:evidence+'/w11-arena-training-393.png',fullPage:true});
    await arenaPage.clock.fastForward(30000);
    await arenaPage.getByTestId('last-activity-receipt').getByText('Champions Arena Exchange',{exact:true}).waitFor();
    await nav.getByRole('button',{name:/Town/i}).click();
    await arenaPage.getByTestId('start-coastal-exchange').click();
    await arenaPage.clock.fastForward(26000);
    await arenaPage.getByTestId('last-activity-receipt').getByText('Coastal Academy Exchange',{exact:true}).waitFor();
    await arenaPage.reload({waitUntil:'networkidle'});
    await nav.getByRole('button',{name:/Home/i}).click();
    await arenaPage.getByText('Career journal',{exact:true}).click();
    await arenaPage.getByTestId('world-story-journal').getByTestId('last-partnership-story').locator('summary').click();
    const memories=arenaPage.getByTestId('partnership-memories');
    assert.equal(await memories.locator('h5').count(),5);
    assert.match(await memories.innerText(),/The next partnership/);
    await arenaPage.screenshot({path:evidence+'/w11-story-resolution-393.png',fullPage:true});
    console.log('Champions Arena, reverse-order visits and story resolution reload passed.');
  }finally{await arenaPage.close();}
  const elitePage=await browser.newPage({viewport:{width:393,height:852}});
  try{
    const raw=await readFile(evidence+'/elite-cup-fixture.json','utf8');
    await elitePage.addInitScript(raw=>{
      if(!localStorage.getItem('padel_road_to_glory_save_v1'))localStorage.setItem('padel_road_to_glory_save_v1',raw);
    },raw);
    await elitePage.clock.install();
    await elitePage.goto(new URL('/legacy', process.env.SMOKE_URL ?? 'http://127.0.0.1:4173').href,{waitUntil:'networkidle'});
    const nav=elitePage.locator('nav[aria-label="Primary navigation"]');
    await nav.getByRole('button',{name:/Court/i}).click();
    await elitePage.getByTestId('regional-cup').locator('summary').click();
    await elitePage.getByTestId('enter-elite-cup').click();
    const bracket=elitePage.getByTestId('cup-bracket');
    await bracket.waitFor();
    assert.match(await bracket.innerText(),/Champions Cup/);
    assert.match(await bracket.innerText(),/Quarterfinal/);
    await elitePage.getByTestId('full-cup-draw').waitFor();
    for(const width of [320,393,430]){await elitePage.setViewportSize({width,height:852});assert.equal(await elitePage.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);}
    await audit('champions-cup',elitePage);
    await elitePage.screenshot({path:evidence+'/18-champions-cup.png',fullPage:true});
    for(let i=0;i<3;i++){
      await elitePage.getByTestId('play-cup-round').click();
      await elitePage.getByRole('button',{name:'See result',exact:true}).click();
      const receipt=await elitePage.getByTestId('cup-receipt').innerText();
      await elitePage.screenshot({path:evidence+'/19-elite-round-'+i+'.png',fullPage:true});
      await elitePage.getByRole('button',{name:'Back to Court',exact:true}).click();
      await elitePage.getByTestId('regional-cup').locator('summary').click();
      if(receipt.includes('Eliminated'))break;
    }
    await elitePage.reload({waitUntil:'networkidle'});
    await nav.getByRole('button',{name:/Court/i}).click();
    await elitePage.getByTestId('regional-cup').locator('summary').click();
    await elitePage.getByTestId('replay-cup-0').click();
    await elitePage.getByRole('button',{name:'See result',exact:true}).click();
    await elitePage.getByTestId('cup-receipt').waitFor();
    console.log('Champions Cup qualified fixture, knockout rounds and reload passed.');
  }finally{await elitePage.close();}
  const pairPage=await browser.newPage({viewport:{width:393,height:852}});
  try{
    const raw=await readFile(evidence+'/cup-fixture.json','utf8');
    await pairPage.addInitScript(raw=>{
      if(!localStorage.getItem('padel_road_to_glory_save_v1'))localStorage.setItem('padel_road_to_glory_save_v1',raw);
    },raw);
    await pairPage.clock.install();
    await pairPage.goto(new URL('/legacy', process.env.SMOKE_URL ?? 'http://127.0.0.1:4173').href,{waitUntil:'networkidle'});
    const nav=pairPage.locator('nav[aria-label="Primary navigation"]');
    for(let i=0;i<2;i++){
      await nav.getByRole('button',{name:/Town/i}).click();
      await pairPage.getByRole('tab',{name:/Club People/}).click();
      await pairPage.getByTestId('train-with-partner').click();
      await pairPage.getByTestId('active-activity-bar').waitFor();
      await pairPage.clock.fastForward(25000);
      await pairPage.getByTestId('primary-action-cta').waitFor();
    }
    await nav.getByRole('button',{name:/Town/i}).click();
    await pairPage.getByRole('tab',{name:/Club People/}).click();
    const history=pairPage.getByTestId('pair-history-partner_mateo');
    await history.locator('summary').click();
    await pairPage.getByTestId('special-partner-drill').waitFor();
    await audit('shared-career',pairPage);
    await pairPage.screenshot({path:evidence+'/20-partner-progress.png',fullPage:true});
    await pairPage.getByTestId('special-partner-drill').click();
    await pairPage.getByTestId('active-activity-bar').waitFor();
    await pairPage.clock.fastForward(25000);
    await pairPage.getByTestId('primary-action-cta').waitFor();
    await pairPage.getByTestId('last-activity-receipt').getByText('Mateo: Overhead patterns',{exact:true}).waitFor();
    await pairPage.waitForFunction(()=>JSON.parse(localStorage.getItem('padel_road_to_glory_save_v1')??'{}').state?.story?.pairHistory?.partner_mateo?.sessions===3);
    // Personal project UI uses actual shared history.
    await pairPage.getByTestId('home-quick-goals').click();
    const projects=pairPage.getByTestId('personal-projects');
    await projects.locator('summary').click();
    await pairPage.getByTestId('project-doubles').click();
    assert.equal(await pairPage.getByTestId('project-doubles').getAttribute('aria-pressed'),'true');
    await audit('personal-projects',pairPage);
    await pairPage.screenshot({path:evidence+'/21-personal-projects.png',fullPage:true});
    await pairPage.waitForFunction(()=>JSON.parse(localStorage.getItem('padel_road_to_glory_save_v1')??'{}').state?.story?.personalProject==='doubles');
    await pairPage.reload({waitUntil:'networkidle'});
    await nav.getByRole('button',{name:/Home/i}).click();
    await pairPage.getByText('Career journal', { exact:true }).click();
    const savedProject = pairPage.getByTestId('selected-personal-project');
    await savedProject.waitFor();
    assert.match(await savedProject.innerText(),/Complete/);
    await nav.getByRole('button',{name:/Town/i}).click();
    await pairPage.getByRole('tab',{name:/Club People/}).click();
    await history.locator('summary').click();
    assert.match(await history.innerText(),/3 joint sessions/);
    console.log('Earned partner drill and recorded joint sessions persisted after reload.');
  }finally{await pairPage.close();}
  assert.equal(accessibility.length,14);
  const prohibited = accessibility.flatMap(s => s.violations.filter(v=>v.id==='aria-prohibited-attr').map(v=>({screen:s.name,...v})));
  assert.deepEqual(prohibited, [], 'ARIA prohibited attribute regression');
  assert.deepEqual(errors, []);
  console.log('Career smoke passed: practice, replay, reload, season gate, earned routine, second-season fixture.');
} finally {
  await browser.close();
}
