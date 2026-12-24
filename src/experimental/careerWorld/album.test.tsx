import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { RankedCupEvent } from '../longTerm/rankedCup';
import { createArchiveCareer } from '../v10g/sportFirst';
import { albumPage, titlePage } from './albumPage';
import { AlbumPage } from './Album';
import { chooseAmbition, freshWorldBlock, isAmbitionId, validWorld, type WorldBlock } from './model';
import { cupStep, seasonEvents, type SeasonSources } from './season';

const state = { ...createArchiveCareer(1_800_000_000_000, 'sport-stable'), matchSeq: 90, cleared: 4 };
const world: WorldBlock = { ...freshWorldBlock(state), seq: 90, days: [[1, 20_000]], titles: [['club-0', 5, 'Inez & Dani', 4, 2], ['cup-open', 80, 'Santi & Clara', 4, 1]], mates: { 'cup-open': 'partner_mateo' } };
const roster = [{ id: 'a', name: 'Bruno & Alba' }, { id: 'b', name: 'Santi & Clara' }, { id: 'c', name: 'Mia & Leo' }];
const leg = (seq: number, rivalId: string, won: boolean, gamesFor: number, gamesAgainst: number) => ({ seq, rivalId, won, gamesFor, gamesAgainst });
const cup = (over: object) => ({ ordinal: 0, startedSeq: 78, qualifiedBy: 0, roster, ...over }) as unknown as RankedCupEvent;
const openWin = cup({ legs: [leg(79, 'a', true, 4, 2), leg(80, 'b', true, 4, 1)] });
const lostFinal = cup({ tier: 'regional', legs: [leg(83, 'c', true, 4, 2), leg(84, 'a', false, 2, 4)] });

describe('the personal album', () => {
  it('shows the whole cup run from the signed record, with the partner the save kept', () => {
    const page = titlePage('cup-open', { state, world, cups: [openWin], cupOpen: true });
    expect(page.sets.map(s => [s.label?.[0], s.rival, s.score, s.won])).toEqual([['Semi-final', 'Bruno & Alba', '4:2', true], ['Final', 'Santi & Clara', '4:1', true]]);
    expect(page).toMatchObject({ partner: 'Mateo Vega', unknown: [], next: { route: 'cup', tier: 'open' } });
  });
  it('names what an older career never saved instead of guessing it', () => {
    const old = titlePage('club-0', { state, world });
    expect(old).toMatchObject({ rival: 'Inez & Dani', unknown: ['partner'] }); expect(old.partner).toBeUndefined();
    const lost = titlePage('medal-glass', { state, world });
    expect(lost).toMatchObject({ sets: [], unknown: ['match'] }); expect(lost.rival).toBeUndefined(); expect(lost.next).toBeUndefined();
    const html = renderToStaticMarkup(<AlbumPage page={lost} art={null} state={state} world={world} onClose={() => {}} ru={false} />);
    expect(html).toContain('The match was not recorded'); expect(html).not.toMatch(/\d:\d|Set \d|watch-recorded-rally/);
  });
  it('offers no rematch while a match is prepared', () => {
    const page = albumPage({ id: 'title-club-0', kind: 'title', seq: 5, title: ['', ''] }, { state: { ...state, draft: {} } as never, world });
    expect(page.next).toBeUndefined();
  });
});

describe('the season as a road', () => {
  const x: SeasonSources = { titles: { open: 1 }, history: [openWin, lostFinal], can: ['league', 'open', 'regional'],
    access: { open: { ready: true, roster }, regional: { ready: true, roster }, national: { ready: false, reason: 'regional-champion-required' }, world: { ready: false, reason: 'national-champion-required' } } };
  it('repeats the decisions of the ranked layer and the real last run', () => {
    const by = Object.fromEntries(seasonEvents(x).map(e => [e.id, e]));
    expect(by.open).toMatchObject({ state: 'open', titles: 1, last: { place: ['Champions', 'Титул'], score: '4:1' } });
    expect(by.regional).toMatchObject({ state: 'open', field: roster.map(r => r.name), last: { place: ['Lost the final', 'Поражение в финале'], rival: 'Bruno & Alba', score: '2:4', won: false } });
    expect(by.national).toMatchObject({ state: 'locked', field: [], need: ['Win the Regional Cup', 'Выиграть Региональный кубок'] });
    const final = seasonEvents({ ...x, can: [], active: { id: 'regional', leg: 1, next: 'Mia & Leo' } }).find(e => e.id === 'regional')!;
    expect(final).toMatchObject({ state: 'playing', field: ['Mia & Leo'], now: ['The final', 'Финал'] }); expect(final.need).toBeUndefined();
  });
  it('leads a chosen cup through the cups that open it and stops once it is won', () => {
    expect(cupStep('world', { open: 1 }, ['open', 'regional'])).toBe('regional');
    expect(cupStep('regional', {}, [])).toBe('open');
    expect(cupStep('national', { open: 1, regional: 2 }, ['national'])).toBe('national');
    expect(cupStep('open', { open: 1 }, ['open'])).toBeUndefined();
  });
  it('saves only a known cup, and a damaged partner note is refused', () => {
    expect(isAmbitionId('cup:world')).toBe(true); expect(isAmbitionId('cup:moon')).toBe(false);
    const next = chooseAmbition(world, 'cup:national')!; expect(validWorld(next, 90)).toBe(true); expect(chooseAmbition(next, null)).not.toHaveProperty('ambition');
    expect(validWorld({ ...world, mates: { 'cup-open': 5 } }, 90)).toBe(false); expect(validWorld({ ...world, mates: { nope: 'partner_mateo' } }, 90)).toBe(false);
  });
});
