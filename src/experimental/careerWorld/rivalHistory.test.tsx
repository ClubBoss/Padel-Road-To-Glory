import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { createArchiveCareer } from '../v10g/sportFirst';
import { albumPage, rivalPage } from './albumPage';
import { AlbumPage } from './Album';
import { ClubDraw } from './ClubDraw';
import { clubDraw } from './clubPairs';
import { freshWorldBlock, type RivalMemory, type WorldBlock } from './model';
import { clubGroups, featuredRival, TitleRivals } from './RivalBook';
import { clubChapter, rivalHistory } from './rivalHistory';
import { rivalBook } from './rivalStars';

const base = createArchiveCareer(1000, 'sport-stable');
const career = (change: Partial<typeof base> = {}, world: Partial<WorldBlock> = {}) => {
  const state = { ...base, matchSeq: 12, wins: 4, ...change };
  return { state, world: { ...freshWorldBlock(state), ...world } };
};
const memory = (change: Partial<RivalMemory> = {}): RivalMemory => ({ first: [2, 0, 0, 3], last: [9, 1, 3, 1], run: 1, worst: [2, 0, 0, 3], best: [9, 1, 3, 1], broke: [9, 2], plans: { net_pressure: [1, 2] }, ...change });

it('tells a pair as its real sets, one row a set, with what came of them', () => {
  const { world } = career({}, { rivals: { 'Mia & Leo': memory() }, titles: [['club-0', 7, 'Mia & Leo', 3, 2]] });
  const story = rivalHistory('Mia & Leo', world)!;
  expect(story.sets.map(s => [s.label![0], s.score, s.won])).toEqual([['First meeting · Hardest loss · Set 2', '0:3', false], ['Best win · Last set · Set 9', '3:1', true]]);
  expect(story.notes!.map(n => n[0])).toEqual(['You ended 2 losses in a row (Set 9)', 'You took the Municipal Club title from them 3:2', 'Most wins with Aggression: 1 won, 2 lost']);
  expect(rivalHistory('Nora & Sam', world)).toBeUndefined();
});
it('keeps legacy Russian album labels and stakes while the English page gains the new story', () => {
  const c = career({}, { rivals: { 'Mia & Leo': memory() } });
  const entry = { id:'rival-Mia & Leo', kind:'rival', seq:9, title:['Mia & Leo','Mia & Leo'] } as const;
  const page = albumPage(entry, {...c,ru:true});
  const html = renderToStaticMarkup(<AlbumPage page={page} art={null} state={c.state} world={c.world} onClose={()=>{}} ru />);
  expect(page.sets.map(s=>s.label?.[1])).toEqual(['Первый сет','Тяжёлое поражение','Лучшая победа']);
  expect(html).toContain('Больше всего побед с планом');
  expect(html).not.toContain('First meeting');
  expect(html).not.toContain('You ended');
  expect(albumPage(entry,c).sets[0]?.label?.[0]).toContain('First meeting');
});
it('calls a single set the only meeting, and offers the rematch only where Match can open it', () => {
  const one: RivalMemory = { first: [3, 0, 1, 3], last: [3, 0, 1, 3], run: -1, worst: [3, 0, 1, 3], near: [3, 0, 1, 3], plans: {} };
  const c = career({}, { rivals: { 'Mia & Leo': one } });
  const page = rivalPage('Mia & Leo', c)!;
  expect(page.sets.map(s => s.label![0])).toEqual(['Only meeting so far · Set 3']);
  expect(page.next?.choice).toEqual({ kind: 'ordinary', name: 'Mia & Leo' });
  expect(rivalPage('Mia & Leo', { ...c, state: { ...c.state, draft: {} as never } })!.next).toBeUndefined();
});
it('proposes a losing run first, then the pair that has waited longest, not the one just played', () => {
  const at = (seq: number, run = 1): RivalMemory => ({ first: [seq, 1, 2, 0], last: [seq, run > 0 ? 1 : 0, 2, 1], run, best: [seq, 1, 2, 0], plans: {} });
  const pick = (rivals: WorldBlock['rivals']) => { const c = career({}, { rivals }); return featuredRival(c.world, rivalBook(c.state, c.world))?.name; };
  expect(pick({ 'Mia & Leo': at(11), 'Nora & Sam': at(4) })).toBe('Nora & Sam');
  expect(pick({ 'Mia & Leo': at(11, -2), 'Nora & Sam': at(4) })).toBe('Mia & Leo');
});
it('makes each club a chapter: who holds it, or the title set that took it and with whom', () => {
  const c = career({ cleared: 1 }, { titles: [['club-0', 7, 'Inez & Dani', 3, 2]], mates: { 'club-0': 'partner_mateo' } });
  expect(clubChapter(c.state, c.world, 0).line).toBe('Your title · 3:2 against Inez & Dani with Mateo');
  expect(clubChapter(c.state, c.world, 1)).toMatchObject({ state: 'now', line: 'Camila & Diego hold the title' });
  const groups = clubGroups(c.state, rivalBook(c.state, { ...c.world, rivals: { 'Mia & Leo': memory() } }));
  expect(groups.map(g => g.club)).toEqual([1, 0]);
});
it('says in the club draw how long a pair has not been played, and keeps the closest loss first', () => {
  const c = career({ localWins: 1 }, { rivals: { 'Mia & Leo': memory({ last: [11, 1, 3, 1] }), 'Nora & Sam': memory() } });
  const draw = clubDraw(c.state, c.world)!;
  expect(draw.pairs.map(p => p.waited)).toEqual([undefined, 3, undefined]);
  expect(renderToStaticMarkup(<ClubDraw draw={draw} />)).toContain('3 sets ago');
});

it('puts a genuinely unplayed legal ordinary pair ahead of another immediate repeat', () => {
  const c = career({}, { rivals: { 'Mia & Leo': memory({ last: [12, 0, 0, 3], run: -3 }) } });
  expect(featuredRival(c.world, rivalBook(c.state, c.world))?.name).toBe('Nora & Sam');
});


it('makes actual title rivals visible in history without inflating the ordinary rival book', () => {
  const c = career({ cleared: 2 }, { titles: [['club-0', 7, 'Inez & Dani', 3, 2]], rivals: { 'Inez & Dani': memory() } });
  const html = renderToStaticMarkup(<TitleRivals {...c} />);
  expect(html).toContain('Title won 3:2');
  expect(html).toContain('Title earned · score not recorded');
  expect(html).not.toContain('Coastal Masters');
  expect(html.match(/data-testid="cn-title-rival-\d"/g)).toHaveLength(2);
  expect(rivalBook(c.state,c.world).some(p=>p.name==='Inez & Dani')).toBe(false);
});

it('gives recorded outcomes and dates room in the English rival timeline without repeating the pair art', () => {
  const c = career({}, { rivals: { 'Mia & Leo': memory() } });
  const page = rivalPage('Mia & Leo', c)!;
  expect(page.sets.map(s => s.moment)).toEqual([{ caption: 'First meeting · Hardest loss', when: 'Set 2' }, { caption: 'Best win · Last set', when: 'Set 9' }]);
  const html = renderToStaticMarkup(<AlbumPage page={page} art={null} state={c.state} world={c.world} onClose={()=>{}} ru={false} />);
  expect(html).toContain('data-rival-timeline="true"');
  expect(html).toContain('Lost</small>');
  expect(html).toContain('Won</small>');
  expect(html.match(/Mia &amp; Leo/g)).toHaveLength(1);
});
