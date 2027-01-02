import { expect, test } from 'vitest';
import { runInNewContext } from 'node:vm';
import { careerWorldFlag } from '../src/experimental/careerWorld/flag.ts';
import { careerReputationFlag } from '../src/experimental/careerReputation/flag.ts';
import { unifiedAlphaEnabled } from '../src/experimental/athleteMastery9/techniqueMasteryFlag.ts';
import { OPEN_CAREER_KEY, TRIAL_ADDRESS } from '../src/experimental/careerWorld/careerChoice.ts';
import { alphaTestRoute } from '../src/experimental/careerWorld/alphaTest.ts';
import { existsSync, readFileSync } from 'node:fs';
import { PAGE, releaseHtml, releaseManifest, releasePageScript } from './release-page.mjs';

function open(address, { stored = null, career = null, language = 'en-US', storageFails = false } = {}) {
  const url = new URL(address), kept = { value: stored }, seen = [];
  const window = { location: url };
  runInNewContext(releasePageScript(), {
    window, URLSearchParams, navigator: { language }, document: { documentElement: {} },
    history: { state: null, replaceState: (_s, _t, to) => seen.push(to) },
    localStorage: { getItem: k => { if (storageFails) throw new Error('blocked'); return k === OPEN_CAREER_KEY ? career : kept.value; }, setItem: (_k, v) => { if (storageFails) throw new Error('blocked'); kept.value = v; } },
  });
  return { page: window[PAGE], kept: kept.value, shown: seen.at(-1) };
}

test('the player address opens the whole Career World profile', () => {
  const { page, shown } = open('https://game.example/');
  const marks = new URLSearchParams(page.search);
  expect(shown).toBe('/?lang=en');
  expect(careerWorldFlag(marks)).toBe('on');
  expect(careerReputationFlag(marks)).toBe('on');
  expect(unifiedAlphaEnabled(page.pathname, page.hostname, marks)).toBe(true);
  expect(page.href).toBe('https://game.example/');
});
test('language: the link, then the last choice, then English whatever the phone speaks', () => {
  const lang = result => new URLSearchParams(result.page.search).getAll('lang');
  expect(lang(open('https://game.example/?lang=ru'))).toEqual(['ru']);
  expect(open('https://game.example/?lang=ru').kept).toBe('ru');
  expect(lang(open('https://game.example/', { stored: 'en', language: 'ru-RU' }))).toEqual(['en']);
  expect(lang(open('https://game.example/', { language: 'ru-RU' }))).toEqual(['en']);
  expect(lang(open('https://game.example/', { language: 'de-DE', storageFails: true }))).toEqual(['en']);
});
test('the career chosen in Settings opens from the icon, which only knows the plain address', () => {
  const trial = result => new URLSearchParams(result.page.search).get('livingHomeV1') === '1';
  const icon = open('https://game.example/', { career: 'living' });
  expect([trial(icon), icon.shown]).toEqual([true, '/?career=living&lang=en']);
  expect(trial(open('https://game.example' + TRIAL_ADDRESS))).toBe(true);
  for (const it of [{}, { career: 'x' }, { career: 'living', storageFails: true }]) expect(trial(open('https://game.example/', it))).toBe(false);
});
test('a link cannot switch rules or open another profile', () => {
  const { page, shown } = open('https://game.example/practice/live?lang=ru&careerWorld1=0&unifiedAlpha1=1');
  expect(shown).toBe('/?lang=ru');
  expect(new URLSearchParams(page.search).getAll('careerWorld1')).toEqual(['1']);
});
test('the page shows the game before its code and speaks of today\'s game', () => {
  const html = releaseHtml(readFileSync('index.html', 'utf8'));
  expect(html).toContain('class="boot"');
  expect(html).toContain('/src/release.tsx');
  expect(html).not.toMatch(/pixel-art|hero-portrait|main\.tsx/);
  for (const { src } of releaseManifest().icons) expect(existsSync('public' + src), src).toBe(true);
  for (const file of ['share.jpg', 'boot.webp']) expect(existsSync('public/assets/release/' + file), file).toBe(true);
});

test('the packaged local court chooses the observed stroke and bounded held aim, never the experiment predicting flight', () => {
  for (const entry of ['/', '/?career=living', '/?flightRead=forecast']) {
    const q=new URLSearchParams(open('https://game.example'+entry).page.search);
    expect([q.get('flightRead'),q.get('aimRead'),q.get('guide')]).toEqual(['comet','range','off']);
  }
});
test('return streak TEST is explicit loopback only and cannot displace remembered ordinary or Living profile',()=>{
 const marked = it => new URLSearchParams(it.page.search).get('returnStreakTest');
 const local=open('http://127.0.0.1:8999/?returnStreakTest=1',{career:'living'});
 expect(marked(local)).toBe('1');
 expect(local.shown).toBe('/?returnStreakTest=1&lang=en');
 expect(new URLSearchParams(local.page.search).has('livingHomeV1')).toBe(false);
 for(const path of ['https://game.example/?returnStreakTest=1','http://127.0.0.1/?returnStreakTest=1&returnStreakTest=1','http://127.0.0.1/?career=living&returnStreakTest=1','http://127.0.0.1/']){
  expect(marked(open(path))).toBeNull();
 }
 expect(new URLSearchParams(open('http://127.0.0.1/',{career:'living'}).page.search).get('livingHomeV1')).toBe('1');
});
test('unified rating TEST is explicit loopback only and invalid selection is fail closed',()=>{
 const marked = it => new URLSearchParams(it.page.search).get('ratingTest');
 const local=open('http://127.0.0.1:8999/?ratingTest=1',{career:'living'});
 expect(marked(local)).toBe('1');
 expect(local.shown).toBe('/?ratingTest=1&lang=en');
 expect(new URLSearchParams(local.page.search).has('livingHomeV1')).toBe(false);
 // A wrong, repeated, remote or mixed request opens no career at all, and never falls back to another one.
 for(const path of ['https://game.example/?ratingTest=1','http://127.0.0.1/?ratingTest=2','http://127.0.0.1/?ratingTest=1&ratingTest=1','http://127.0.0.1/?career=living&ratingTest=1','http://127.0.0.1/?returnStreakTest=1&ratingTest=1','http://127.0.0.1/?ratingTest=1&rarityPoolTest=7','http://127.0.0.1/practice?ratingTest=1']){
  const entry=open(path,{career:'living'});
  expect(marked(entry),path).toBe('invalid');
  expect(entry.shown).toBe('/?ratingTest=invalid&lang=en');
  expect(new URLSearchParams(entry.page.search).has('livingHomeV1')).toBe(false);
 }
 // Asked together with the W61 TEST, the W61 fence answers.
 const both=open('http://127.0.0.1/?arenaWinTourTest=1&ratingTest=1');
 expect([new URLSearchParams(both.page.search).get('arenaWinTourTest'),marked(both)]).toEqual(['invalid',null]);
 expect(marked(open('http://127.0.0.1/'))).toBeNull();
});
test('road to the Crown TEST is explicit loopback only and never mixes with the rating TEST',()=>{
 const marked = it => new URLSearchParams(it.page.search).get('preCrownTest');
 const local=open('http://127.0.0.1:8999/?preCrownTest=1',{career:'living'});
 expect(marked(local)).toBe('1');
 expect(local.shown).toBe('/?preCrownTest=1&lang=en');
 expect(new URLSearchParams(local.page.search).has('livingHomeV1')).toBe(false);
 for(const path of ['https://game.example/?preCrownTest=1','http://127.0.0.1/?preCrownTest=2','http://127.0.0.1/?preCrownTest=1&preCrownTest=1','http://127.0.0.1/?preCrownTest=1&ratingTest=1','http://127.0.0.1/?career=living&preCrownTest=1','http://127.0.0.1/practice?preCrownTest=1']){
  const entry=open(path,{career:'living'});
  expect(marked(entry),path).toBe('invalid');
  expect(entry.shown).toBe('/?preCrownTest=invalid&lang=en');
  expect(new URLSearchParams(entry.page.search).has('ratingTest')).toBe(false);
 }
 expect(marked(open('http://127.0.0.1/'))).toBeNull();
});
test('the player page never carries the mark that asks for the double-size item pictures left out of the package', () => {
  for (const path of ['', '?lang=ru', '?career=living', '?sportfirst=bplus-sport-premium-racket']) {
    expect(open('https://game.example/' + path).page.search).not.toContain('sportfirst');
  }
});

test('Arena tournament TEST is exact explicit local-only and invalid selection is fail closed',()=>{
 const mark=entry=>new URLSearchParams(entry.page.search).get('arenaWinTourTest');
 for(const address of ['http://localhost:8999/?arenaWinTourTest=1','http://127.0.0.1/?arenaWinTourTest=1','http://[::1]/?arenaWinTourTest=1&lang=en']){
  const entry=open(address,{career:'living'});
  expect(mark(entry)).toBe('1');expect(entry.shown??new URL(address).pathname+new URL(address).search).toBe('/?arenaWinTourTest=1&lang=en');
  expect(new URLSearchParams(entry.page.search).has('livingHomeV1')).toBe(false);
 }
 for(const address of ['https://game.example/?arenaWinTourTest=1','http://localhost/?arenaWinTourTest=2','http://localhost/?arenaWinTourTest=1&arenaWinTourTest=1','http://localhost/?arenaWinTourTest=1&career=living','http://localhost/?arenaWinTourTest=1&returnStreakTest=1','http://localhost/?arenaWinTourTest=1&rarityPoolTest=7','http://localhost/sub/?arenaWinTourTest=1']){
  const entry=open(address,{career:'living'});
  expect(mark(entry)).toBe('invalid');expect(entry.shown).toBe('/?arenaWinTourTest=invalid&lang=en');
  expect(new URLSearchParams(entry.page.search).has('livingHomeV1')).toBe(false);
 }
 expect(mark(open('http://localhost/'))).toBeNull();
});

test('equipment balance opens only at the exact isolated loopback address',()=>{
 const local=open('http://127.0.0.1:4173/?equipmentBalanceTest=1');expect(new URLSearchParams(local.page.search).get('equipmentBalanceTest')).toBe('1');expect(local.shown).toBe('/?equipmentBalanceTest=1&lang=en');
 for(const url of ['https://game.example/?equipmentBalanceTest=1','http://localhost/?equipmentBalanceTest=1&equipmentBalanceTest=1','http://localhost/?equipmentBalanceTest=1&career=living','http://localhost/?equipmentBalanceTest=1&rarityPoolTest=7'])expect(new URLSearchParams(open(url).page.search).get('equipmentBalanceTest')).toBe('invalid');
 expect(new URLSearchParams(open('https://game.example/').page.search).has('equipmentBalanceTest')).toBe(false);
});
test('Skill Web TEST only activates from exact real loopback request, never external or conflicting profile',()=>{
 const valid=open('http://127.0.0.1:6306/?skillWebTest=1',{career:'living'});
 expect(valid.shown).toBe('/?skillWebTest=1&lang=en');
 expect(new URLSearchParams(valid.page.search).get('skillWebTest')).toBe('1');
 for(const url of ['https://game.example/?skillWebTest=1','http://localhost/?skillWebTest=1&skillWebTest=1','http://localhost/?skillWebTest=1&career=living','http://localhost/?skillWebTest=1&returnStreakTest=1','http://localhost/?skillWebTest=2'])expect(new URLSearchParams(open(url).page.search).get('skillWebTest')).toBe('invalid');
 expect(new URLSearchParams(open('https://game.example/').page.search).has('skillWebTest')).toBe(false);
});

test('skill and equipment TEST requests cannot select a combined profile, even on loopback',()=>{
 for(const query of ['skillWebTest=1&equipmentBalanceTest=1','equipmentBalanceTest=1&skillWebTest=1']){
  const local=open('http://localhost/?'+query),q=new URLSearchParams(local.page.search);
  expect(q.get('skillWebTest')).toBe('invalid');expect(q.get('equipmentBalanceTest')).toBe('invalid');
  expect(local.shown).toBe('/?skillWebTest=invalid&equipmentBalanceTest=invalid&lang=en');
 }
});

test('combined athlete experiment requires a separate exact actual loopback selector, not either standalone flag',()=>{
 const valid=open('http://127.0.0.1:6306/?athleteIntegrationTest=1',{career:'living'});
 expect(valid.shown).toBe('/?athleteIntegrationTest=1&lang=en');
 const q=new URLSearchParams(valid.page.search);expect(q.get('athleteIntegrationTest')).toBe('1');
 expect(q.has('skillWebTest')).toBe(false);expect(q.has('equipmentBalanceTest')).toBe(false);
 for(const url of ['https://game.example/?athleteIntegrationTest=1','http://localhost/?athleteIntegrationTest=1&athleteIntegrationTest=1','http://localhost/?athleteIntegrationTest=1&career=living','http://localhost/?athleteIntegrationTest=1&skillWebTest=1','http://localhost/?athleteIntegrationTest=1&equipmentBalanceTest=1','http://localhost/?athleteIntegrationTest=1&rarityPoolTest=7','http://localhost/?athleteIntegrationTest=2'])
  expect(new URLSearchParams(open(url).page.search).get('athleteIntegrationTest')).toBe('invalid');
 expect(new URLSearchParams(open('https://game.example/').page.search).has('athleteIntegrationTest')).toBe(false);
});

test('the rating TEST and the equipment or skill TEST are never opened together', () => {
  for (const other of ['skillWebTest', 'equipmentBalanceTest', 'athleteIntegrationTest']) for (const query of [`ratingTest=1&${other}=1`, `${other}=1&ratingTest=1`, `arenaWinTourTest=1&${other}=1`, `preCrownTest=1&${other}=1`]) {
    const q = new URLSearchParams(open('http://127.0.0.1/?' + query).page.search);
    expect(q.get('ratingTest') ?? q.get('arenaWinTourTest') ?? q.get('preCrownTest'), query).toBe('invalid');
    expect(q.get(other), query).toBe(null);
  }
});

test('Unified Alpha TEST is exact loopback only, never mixes, and never opens a remembered career', () => {
  const marks = it => new URLSearchParams(it.page.search);
  for (const address of ['http://localhost:8999/?unifiedAlphaTest=1', 'http://127.0.0.1/?unifiedAlphaTest=1&lang=en', 'http://[::1]/?unifiedAlphaTest=1']) {
    const entry = open(address, { career: 'living' });
    expect(marks(entry).get('unifiedAlphaTest'), address).toBe('1');
    expect(marks(entry).has('livingHomeV1')).toBe(false);
    expect(alphaTestRoute(marks(entry), new URL(address).origin)).toBe(true);
    expect(entry.shown ?? '/?unifiedAlphaTest=1&lang=en').toBe('/?unifiedAlphaTest=1&lang=en');
  }
  const others = ['ratingTest=1', 'preCrownTest=1', 'arenaWinTourTest=1', 'skillWebTest=1', 'equipmentBalanceTest=1', 'athleteIntegrationTest=1', 'rarityPoolTest=7', 'returnStreakTest=1', 'rivalIdentityTest=1', 'career=living'];
  for (const address of ['https://game.example/?unifiedAlphaTest=1', 'http://127.0.0.1/?unifiedAlphaTest=2', 'http://127.0.0.1/?unifiedAlphaTest=1&unifiedAlphaTest=1', 'http://127.0.0.1/practice?unifiedAlphaTest=1',
    ...others.flatMap(other => [`http://127.0.0.1/?unifiedAlphaTest=1&${other}`, `http://127.0.0.1/?${other}&unifiedAlphaTest=1`])]) {
    const entry = open(address, { career: 'living' }), q = marks(entry);
    expect(q.get('unifiedAlphaTest'), address).toBe('invalid');
    expect(entry.shown).toBe('/?unifiedAlphaTest=invalid&lang=en');
    for (const other of [...others.map(o => o.split('=')[0]), 'livingHomeV1']) expect(q.has(other), `${address} ${other}`).toBe(false);
    expect(alphaTestRoute(q, new URL(address).origin)).toBe(false);
  }
  expect(marks(open('http://127.0.0.1/')).has('unifiedAlphaTest')).toBe(false);
});


test('World rating TEST has its own exact real loopback Alpha opt-in', () => {
  const good=new URLSearchParams(open('http://127.0.0.1/?unifiedAlphaTest=1&worldRatingTest=1').page.search);
  expect(good.get('unifiedAlphaTest')).toBe('1');expect(good.get('worldRatingTest')).toBe('1');
  for(const a of ['https://example.com/?unifiedAlphaTest=1&worldRatingTest=1','http://127.0.0.1/?worldRatingTest=1','http://127.0.0.1/?unifiedAlphaTest=1&worldRatingTest=2','http://127.0.0.1/?unifiedAlphaTest=1&worldRatingTest=1&worldRatingTest=1']) {
    const q=new URLSearchParams(open(a).page.search);expect(q.get('unifiedAlphaTest'),a).toBe('invalid');expect(q.has('worldRatingTest')).toBe(false);
  }
});

test('Long world rating test is exact fresh loopback, reciprocal against comparator and invalid mixes',()=>{
 const q=new URLSearchParams(open('http://127.0.0.1/?unifiedAlphaTest=1&worldLongRatingTest=1').page.search);
 expect(q.get('worldLongRatingTest')).toBe('1');expect(q.has('worldRatingTest')).toBe(false);
 for(const address of ['https://example.com/?unifiedAlphaTest=1&worldLongRatingTest=1','http://127.0.0.1/?worldLongRatingTest=1','http://127.0.0.1/?unifiedAlphaTest=1&worldLongRatingTest=1&worldRatingTest=1','http://127.0.0.1/?unifiedAlphaTest=1&worldLongRatingTest=2','http://127.0.0.1/?unifiedAlphaTest=1&worldLongRatingTest=1&worldLongRatingTest=1']){
  const q=new URLSearchParams(open(address).page.search);expect(q.get('unifiedAlphaTest'),address).toBe('invalid');expect(q.has('worldLongRatingTest')).toBe(false);
 }
});

test('Comparable economy TEST v2/v3/v4 keeps a separate explicit loopback query, without accepting wrong/mixed/remote marks',()=>{
 for(const version of ['1','2','3','4']){
   const address='http://127.0.0.1/?unifiedAlphaTest=1&worldComparableRatingTest='+version;
   const q=new URLSearchParams(open(address).page.search);
   expect(q.get('unifiedAlphaTest')).toBe('1');expect(q.get('worldComparableRatingTest')).toBe(version);
   expect(alphaTestRoute(q,'http://127.0.0.1:4173')).toBe(true);
 }
 for(const address of ['https://example.org/?unifiedAlphaTest=1&worldComparableRatingTest=2','http://127.0.0.1/?worldComparableRatingTest=2','http://127.0.0.1/?unifiedAlphaTest=1&worldComparableRatingTest=5','http://127.0.0.1/?unifiedAlphaTest=1&worldComparableRatingTest=2&worldComparableRatingTest=1','http://127.0.0.1/?unifiedAlphaTest=1&worldComparableRatingTest=2&worldLongRatingTest=1']){
   const q=new URLSearchParams(open(address).page.search);expect(q.get('unifiedAlphaTest'),address).toBe('invalid');expect(q.has('worldComparableRatingTest')).toBe(false);
 }
});
