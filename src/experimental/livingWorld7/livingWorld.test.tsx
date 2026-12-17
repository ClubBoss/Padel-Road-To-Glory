import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { createArchiveCareer } from '../v10g/sportFirst';
import { initializeFunctionalWorld, recordCareerWorld } from '../v10d/career';
import type { DeltaState } from '../w19/deltaEngine';
import { AfterCrown, MeetingLine, WorldBook } from './LivingWorld';
import { afterCrown, livingWorldEnabled, meeting, recordedSets, worldBook } from './worldModel';

const tRu = (_en: string, ru: string) => ru;
const tEn = (en: string) => en;
const base = initializeFunctionalWorld({ ...createArchiveCareer(1000, 'sport-stable'), cleared: 0, localWins: 0 });
const play = (s: DeltaState, name: string, won: boolean): DeltaState =>
  ({ ...s, world: recordCareerWorld(s, name, false, won), matchSeq: s.matchSeq + 1 });
const lastSet = (s: DeltaState, name: string, won: boolean): DeltaState =>
  ({ ...s, last: { match: { opponentName: name, winner: won ? 'player_pair' : 'opponent_pair' } } as unknown as DeltaState['last'] });

describe('Living World flag', () => {
  it('is default-off and opens only on world7=1', () => {
    expect(livingWorldEnabled('')).toBe(false);
    expect(livingWorldEnabled('?world7=0&universe4=1')).toBe(false);
    expect(livingWorldEnabled('?living5=1&world7=1')).toBe(true);
  });
});

describe('head-to-head', () => {
  it('reads only saved sets and never invents a first meeting', () => {
    expect(recordedSets(base, 'Mia & Leo')).toBeUndefined();
    expect(meeting(base, 'Mia & Leo', false)).toMatchObject({ tone: 'none', text: 'No recorded sets yet' });
    expect(meeting(base, undefined, false)).toBeUndefined();
    expect(meeting({ ...base, world: undefined }, 'Mia & Leo', false)?.tone).toBe('none');
  });

  it('frames lead, trail and level from the real record', () => {
    const one = play(base, 'Mia & Leo', true);
    expect(meeting(one, 'Mia & Leo', false)).toMatchObject({ tone: 'lead', label: 'Rematch', text: 'You lead 1–0 in recorded sets' });
    const two = play(one, 'Mia & Leo', false);
    expect(meeting(two, 'Mia & Leo', true)?.text).toBe('Счёт равный: 1–1 по учтённым сетам');
    const three = play(two, 'Mia & Leo', false);
    expect(meeting(three, 'Mia & Leo', false)).toMatchObject({ tone: 'trail', text: 'They lead 2–1 in recorded sets' });
  });

  it('marks a rematch only when the saved last set was lost to that same pair', () => {
    const s = play(base, 'Nora & Sam', false);
    expect(meeting(lastSet(s, 'Nora & Sam', false), 'Nora & Sam', false)?.answer).toBe('They took your last set');
    expect(meeting(lastSet(s, 'Nora & Sam', true), 'Nora & Sam', false)?.answer).toBeUndefined();
    expect(meeting(lastSet(s, 'Mia & Leo', false), 'Nora & Sam', false)?.answer).toBeUndefined();
  });

  it('rejects malformed rows instead of showing them', () => {
    const bad = { ...base, world: { ...base.world!, rivals: { 'Mia & Leo': { played: 1, won: 2 } } } };
    expect(recordedSets(bad, 'Mia & Leo')).toBeUndefined();
  });

  it('renders the meeting line', () => {
    const html = renderToStaticMarkup(<MeetingLine state={play(base, 'Mia & Leo', true)} name="Mia & Leo" ru={false} />);
    expect(html).toContain('data-testid="lw-meeting"');
    expect(html).toContain('You lead 1–0');
  });
});

describe('world book', () => {
  it('keeps clubs ahead unseen and shows the current club pairs with schools', () => {
    const clubs = worldBook(base, false);
    expect(clubs.map(c => c.status)).toEqual(['current', 'locked', 'locked', 'locked']);
    expect(clubs.map(c => c.school.id)).toEqual(['tide', 'slipstream', 'kiln', 'bedrock']);
    expect(clubs[0]!.pairs.map(p => p.name)).toEqual(['Mia & Leo', 'Nora & Sam', 'Inez & Dani']);
    expect(clubs[0]!.pairs.at(-1)!.champion).toBe(true);
    expect(clubs[1]!.pairs).toEqual([]);
    const html = renderToStaticMarkup(<WorldBook state={play(base, 'Mia & Leo', true)} ru={false} t={tEn} />);
    expect(html).toContain('Pairs with recorded sets: 1 of 3 you have reached');
    expect(html).toContain('Three pairs wait here');
    expect(html).not.toContain('Camila &amp; Diego');
  });

  it('opens a won club with its champions after the title', () => {
    const s = { ...base, cleared: 1 } as DeltaState;
    const clubs = worldBook(s, true);
    expect(clubs[0]!.status).toBe('won');
    expect(clubs[1]!.status).toBe('current');
    const html = renderToStaticMarkup(<WorldBook state={s} ru t={tRu} />);
    expect(html).toContain('Титул взят');
    expect(html).toContain('Прилив');
  });
});

describe('after the Crown (P06)', () => {
  it('stays absent before four club titles', () => {
    expect(afterCrown(base, false)).toBeUndefined();
    expect(renderToStaticMarkup(<AfterCrown state={base} ru={false} t={tEn} />)).toBe('');
  });

  it('lists only real unfinished history and adds no rewards', () => {
    let s = { ...base, cleared: 4, arenaMedals: ['glass'], arenaMastery: ['glass'] } as DeltaState;
    s = play(play(s, 'Bruno & Alba', false), 'Bruno & Alba', false);
    s = play(s, 'Mia & Leo', false);
    const items = afterCrown(s, false)!;
    expect(items.find(i => i.kind === 'rival')).toMatchObject({ title: 'Even the score with Bruno & Alba', done: false });
    expect(items.some(i => i.title.includes('Mia & Leo'))).toBe(false);
    expect(worldBook(s, false)[0]!.pairs.find(p => p.name === 'Mia & Leo')?.record?.lost).toBe(1);
    expect(items.find(i => i.id === 'cup:overhead')?.detail).toBe('Locked · Arena entry unavailable');
    expect(items.filter(i => i.kind === 'cup').map(i => [i.id, i.done])).toEqual([['cup:glass', true], ['cup:overhead', false], ['cup:precision', false]]);
    expect(items.some(i => i.kind === 'tour')).toBe(false);
    const html = renderToStaticMarkup(<AfterCrown state={s} ru={false} t={tEn} />);
    expect(html).toContain('They add no new rewards.');
    expect(html).not.toMatch(/<button/);
  });
});
