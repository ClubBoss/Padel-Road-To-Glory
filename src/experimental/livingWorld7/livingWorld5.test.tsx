import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { createArchiveCareer } from '../v10g/sportFirst';
import { initializeFunctionalWorld } from '../v10d/career';
import { type DeltaState } from '../w19/deltaEngine';
import { WorldBook } from './LivingWorld';
import { SeasonCard } from './SeasonCard';
import { cleanSweep, clubLegacy, latestTwist, rivalBond, rivalStrength, seasonView } from './seasonModel';

const tEn = (en: string) => en;
const tRu = (_en: string, ru: string) => ru;
const base = initializeFunctionalWorld({ ...createArchiveCareer(1000, 'sport-stable'), cleared: 0, localWins: 0 });
const make = (over: Partial<DeltaState>, rivals: Record<string, { played: number; won: number }> = {}): DeltaState =>
  ({ ...base, ...over, world: { ...base.world!, rivals } } as DeltaState);
const fresh = make({ wins: 0 });
const mid = make({ wins: 2, localWins: 2 }, { 'Mia & Leo': { played: 2, won: 2 }, 'Nora & Sam': { played: 3, won: 0 } });
const goal = (s: DeltaState, id: string) => seasonView(s, false)!.goals.find(g => g.id === id);

describe('season goals (world7, wave 5)', () => {
  it('starts a fresh career with optional goals for the current club and a live first step', () => {
    const view = seasonView(fresh, false)!;
    expect(view.venue).toBe('Municipal Club');
    expect(view.goals.map(g => g.id)).toEqual(['meet', 'beat']);
    expect(goal(fresh, 'meet')!.progress).toEqual({ value: 0, max: 3 });
    expect(goal(fresh, 'meet')!.pick).toEqual({ kind: 'ordinary', name: 'Mia & Leo' });
    expect(goal(fresh, 'meet')!.detail).toBe('Pairs with recorded sets 0/3');
  });

  it('turns the saved head-to-heads into relationships, identities and an answer goal', () => {
    expect(rivalBond(mid, 'Mia & Leo', false)!.kind).toBe('upper');
    expect(rivalBond(mid, 'Nora & Sam', false)!.kind).toBe('nemesis');
    expect(rivalBond(mid, 'Inez & Dani', false)).toBeUndefined();
    expect(rivalBond(make({}, { 'Mia & Leo': { played: 1, won: 0 } }), 'Mia & Leo', false)).toMatchObject({kind:'first',label:'First recorded meeting'});
    expect(rivalBond(make({}, { 'Mia & Leo': { played: 4, won: 3 } }), 'Mia & Leo', true)!.line).toContain('вы ведёте 3–1');
    expect(rivalStrength('Nora & Sam', false)).toBe('Agility');
    expect(rivalStrength('Nora & Sam', true)).toBe('Ловкость');
    expect(rivalStrength('Nobody & Else', false)).toBeUndefined();
    expect(goal(mid, 'beat')!.pick).toEqual({ kind: 'ordinary', name: 'Nora & Sam' });
    expect(goal(mid, 'answer')).toMatchObject({ title: 'Even the score with Nora & Sam', pick: { kind: 'ordinary', name: 'Nora & Sam' } });
    expect(goal(mid, 'meet')!.progress).toEqual({ value: 2, max: 3 });
  });

  it('offers no action while a set is prepared, and never invents eligibility', () => {
    const drafted = { ...mid, draft: { champion: false, rivalName: 'Mia & Leo' } } as unknown as DeltaState;
    expect(seasonView(drafted, false)!.goals.every(g => !g.pick)).toBe(true);
    const notReady = make({ wins: 1, localWins: 1 }, { 'Mia & Leo': { played: 1, won: 1 } });
    expect(goal(notReady, 'meet')!.pick).toEqual({ kind: 'ordinary', name: 'Nora & Sam' });
  });

  it('remembers clean sweeps and hands over to After the Crown', () => {
    const swept = make({ wins: 4, cleared: 1 }, { 'Mia & Leo': { played: 1, won: 1 }, 'Nora & Sam': { played: 2, won: 1 }, 'Inez & Dani': { played: 1, won: 1 } });
    expect(cleanSweep(swept, 0)).toBe(true);
    expect(cleanSweep(mid, 0)).toBe(false);
    expect(cleanSweep(swept, 2)).toBe(false);
    // A third pair counts while it can still be met; once the title is won it leaves the club.
    const three = { clubRatingV1: { points: 0, open: false, pairs: 3 as const } };
    expect(cleanSweep({ ...swept, ...three }, 0)).toBe(true);
    expect(cleanSweep({ ...swept, ...three, cleared: 0 }, 0)).toBe(false);
    expect(seasonView(make({ wins: 9, cleared: 4 }), false)).toBeUndefined();
  });

  it('renders the season inside the World Book with live preparation and RU copy', () => {
    const html = renderToStaticMarkup(<WorldBook state={mid} ru={false} t={tEn} onPreparePair={() => {}} />);
    expect(html).toContain('data-testid="lw-season"');
    expect(html).not.toMatch(/is watching|lw-season-lesson|lw-season-story|lw-season-pair/);
    expect(html).toContain('data-testid="lw-season-prepare-meet"');
    expect(html).toContain('Prepare match vs Nora &amp; Sam');
    // The same pick is offered once, on the first goal that needs it.
    expect(html.match(/data-testid="lw-season-prepare-/g)!.length).toBe(2);
    expect(html).toContain('data-bond="nemesis"');
    const ru = renderToStaticMarkup(<SeasonCard state={mid} ru t={tRu} onPreparePair={() => {}} />);
    expect(ru).toContain('Ваши цели здесь');
    expect(ru).toContain('Сравнять счёт с Nora &amp; Sam');
    const off = renderToStaticMarkup(<SeasonCard state={mid} ru={false} t={tEn} onPreparePair={() => {}} disabled />);
    expect(off).not.toContain('lw-season-prepare');
  });

  it('names what the saved set just changed, only for the current receipt', () => {
    const withLast = (s: DeltaState, name: string, won: boolean, seq = s.matchSeq) => ({ ...s, last: { match: {
      opponentName: name, winner: won ? 'player_pair' : 'opponent_pair', seed: `${s.athlete.createdAtMs}:delta:${seq}`,
      finalScore: won ? { gamesPlayer: 6, gamesOpponent: 4 } : { gamesPlayer: 3, gamesOpponent: 6 } } } } as unknown as DeltaState);
    const broke = withLast(make({ matchSeq: 3 }, { 'Nora & Sam': { played: 3, won: 1 } }), 'Nora & Sam', true);
    expect(latestTwist(broke, false)).toMatchObject({ kind: 'breakthrough', text: 'First recorded win over Nora & Sam · prior recorded losses: 2' });
    expect(seasonView(broke, false)!.twist?.kind).toBe('breakthrough');
    expect(latestTwist(withLast(make({ matchSeq: 5 }, { 'Mia & Leo': { played: 5, won: 3 } }), 'Mia & Leo', true), false)!.kind).toBe('lead');
    expect(latestTwist(withLast(make({ matchSeq: 4 }, { 'Mia & Leo': { played: 4, won: 2 } }), 'Mia & Leo', false), true)!.text).toBe('Mia & Leo сравняли счёт: 2–2');
    expect(latestTwist(withLast(make({ matchSeq: 3 }, { 'Mia & Leo': { played: 3, won: 3 } }), 'Mia & Leo', true), false)!.kind).toBe('streak');
    // An older receipt, a title set or an ordinary result changes nothing.
    expect(latestTwist(withLast(make({ matchSeq: 4 }, { 'Nora & Sam': { played: 3, won: 1 } }), 'Nora & Sam', true, 3), false)).toBeUndefined();
    expect(latestTwist(withLast(make({ matchSeq: 3 }, { 'Inez & Dani': { played: 3, won: 1 } }), 'Inez & Dani', true), false)).toBeUndefined();
    expect(latestTwist(withLast(make({ matchSeq: 4 }, { 'Mia & Leo': { played: 4, won: 3 } }), 'Mia & Leo', true), false)).toBeUndefined();
  });

  it('explains when the champions remain the final meeting', () => {
    const allButChamps = make({ wins: 2, localWins: 1 }, { 'Mia & Leo': { played: 1, won: 1 }, 'Nora & Sam': { played: 1, won: 0 } });
    expect(goal(allButChamps, 'meet')!.detail).toBe('Pairs with recorded sets 2/3 · the champions play only the title set');
  });

  it('remembers the recorded wins of each closed club', () => {
    const won = make({ wins: 4, cleared: 1 }, { 'Mia & Leo': { played: 2, won: 2 }, 'Nora & Sam': { played: 1, won: 0 }, 'Inez & Dani': { played: 1, won: 1 } });
    expect(clubLegacy(won, 0)).toEqual({ beaten: 2, total: 3, unbeaten: ['Nora & Sam'] });
    expect(clubLegacy(won, 1)).toBeUndefined();
    const html = renderToStaticMarkup(<WorldBook state={won} ru={false} t={tEn} onPreparePair={() => {}} />);
    // Won clubs start collapsed; the legacy line shows once the player opens that club (browser tour covers the click).
    expect(html).not.toContain('lw-legacy-0');
    expect(html).toContain('data-testid="lw-club-0"');
    // After the crown the Arena club is open by default and is a won club, so its legacy renders.
    const crowned = make({ wins: 12, cleared: 4 }, { 'Bruno & Alba': { played: 2, won: 1 }, 'Helena & Marco': { played: 1, won: 1 } });
    const crownHtml = renderToStaticMarkup(<WorldBook state={crowned} ru={false} t={tEn} />);
    expect(crownHtml).toContain('data-testid="lw-legacy-3"');
    expect(crownHtml).toContain('none recorded against: Santi &amp; Clara');
    const swept = make({ wins: 4, cleared: 1 }, { 'Mia & Leo': { played: 1, won: 1 }, 'Nora & Sam': { played: 1, won: 1 }, 'Inez & Dani': { played: 1, won: 1 } });
    expect(renderToStaticMarkup(<WorldBook state={swept} ru={false} t={tEn} />)).toContain('clean sweeps 1 of 4');
  });
});

it('only offers explicit following of the clean-sweep goal when the career supports it', () => {
  const noop = () => {};
  const markup = renderToStaticMarkup(<SeasonCard state={base} ru={false} t={(en) => en}
    onPreparePair={noop} followSweep={noop} />);
  expect(markup).toContain('data-testid="lw-follow-sweep"');
  expect(markup).toMatch(/data-goal="beat"[\s\S]*data-testid="lw-follow-sweep"/);
  const followed = renderToStaticMarkup(<SeasonCard state={base} ru={false} t={(en) => en}
    onPreparePair={noop} followSweep={noop} following />);
  expect(followed).toContain('lw-season-prepare-beat');
  expect(followed).not.toContain('lw-season-prepare-meet');
  expect(renderToStaticMarkup(<SeasonCard state={base} ru={false} t={(en) => en}
    onPreparePair={noop} />)).not.toContain('lw-follow-sweep');
});

it('reports genuinely lopsided head-to-heads as dominance only in the RPG3 presentation',()=>{
  const archive={...base.archive!,incremental3V1:1 as const,economyPilotV1:1 as const};
  const name='Mia & Leo',lead={[name]:{played:300,won:296}},trail={[name]:{played:300,won:4}};
  expect(rivalBond(make({archive},lead),name,false)?.label).toBe('You dominate this pairing');
  expect(rivalBond(make({archive},trail),name,true)?.label).toBe('Они доминируют в этой паре');
  expect(rivalBond(make({},lead),name,false)?.label).toBe('A real rivalry');
  expect(rivalBond(make({archive},{[name]:{played:10,won:6}}),name,false)?.label).toBe('A real rivalry');
});
