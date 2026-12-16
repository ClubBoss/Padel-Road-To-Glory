import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createArchiveCareer } from '../v10g/sportFirst';
import { prepareDeltaMatch, type DeltaState } from '../w19/deltaEngine';
import { WaveX2Home } from '../waveX2/WaveX2Home';
import { cupEditionRunway } from './cupRoad';

const en = (text: string) => text;
const ru = (_: string, text: string) => text;
const noop = () => {};
// Presentation fixtures only; they do not prove a sporting result or eligibility.
const stateAt = (changes: Partial<DeltaState> = {}) => ({ ...createArchiveCareer(1797000000000, 'sport-stable'), ...changes });
const home = (state: DeltaState, search = '?cupRoad5=1', isRu = false) => {
  vi.stubGlobal('location', { search });
  return renderToStaticMarkup(<WaveX2Home state={state} ru={isRu} t={isRu ? ru : en} experience playtest
    disabled={false} busyPlay={false} onPlay={noop} onOpenMatchday={noop} onOpenWardrobe={noop}
    onOpenTraining={noop} onUpgradeHome={noop} onCollect={noop} />);
};
afterEach(() => vi.unstubAllGlobals());

type Edition = { season: number; round: 'glass' | 'overhead'; titles: number;
  terminal?: 'near' | 'far'; previous?: 'near' | 'far'; fresh: boolean };
const guidance = (input: Edition, t: typeof ru) => cupEditionRunway(input, t);

describe('post-title championship journey', () => {
  it('shows the long runway after an earned club stage without making it a new play action', () => {
    const afterTitle = stateAt({ cleared: 1, titles: 1 });
    const html = home(afterTitle);
    expect(html).toContain('data-testid="club-runway"');
    expect(html).toContain('Club titles · 1/4');
    expect(html).toContain('Regional Clay Circuit');
    expect(html).not.toContain('href="/convergence/cup');
    expect(home(afterTitle, '?cupRoad5=0')).not.toContain('data-testid="club-runway"');
  });

  it('does not show earned stages for fresh, impossible or in-flight career states', () => {
    expect(home(stateAt())).not.toContain('data-testid="club-runway"');
    expect(home(stateAt({ cleared: 3, titles: 1 }))).not.toContain('data-testid="club-runway"');
    const draft = prepareDeltaMatch(stateAt(), false, 'balanced').draft;
    expect(draft).toBeTruthy();
    expect(home(stateAt({ cleared: 1, titles: 1, draft }))).not.toContain('data-testid="club-runway"');
  });

  it('makes the post-fourth-title destination discoverable, not force-open or a Cup-ready claim', () => {
    const fourthTitle = stateAt({ cleared: 4, titles: 4 });
    const html = home(fourthTitle, '?cupRoad5=1', true);
    expect(html).toContain('Титулы клубов · 4/4');
    expect(html).toContain('Проверьте доступ к Кубку наследия в карьере');
    expect(html).not.toContain('href="/convergence/cup');
    expect(html).not.toContain('Кубок доступен');
  });

  it('does not recognize an unfinished claim as a new edition or trophy', () => {
    expect(guidance({ season: 2, round: 'overhead', titles: 0, terminal: 'near', previous: 'near', fresh: false }, en))
      .toEqual({ stage: 'Claim pending', detail: 'Claim this final to record the trophy and start a new edition.' });
    expect(guidance({ season: 2, round: 'glass', titles: 0, terminal: 'near', previous: 'far', fresh: false }, en))
      .toEqual({ stage: 'Final not opened yet', detail: 'Confirm the semifinal result to continue to the final in this edition.' });
    expect(guidance({ season: 2, round: 'overhead', titles: 0, terminal: 'far', previous: 'near', fresh: false }, en)?.stage)
      .toBe('Result pending');
  });

  it('opens the reusable next-stage message only on a committed new edition', () => {
    const committed = { season: 3, round: 'glass', titles: 1, previous: 'near', fresh: true } as const;
    expect(guidance(committed, en))
      .toEqual({ stage: 'New edition', detail: 'Start again in the semifinal. Cup trophies from earlier editions stay on record.' });
    expect(guidance(committed, ru)?.stage).toBe('Новый розыгрыш');
    expect(guidance({ ...committed, previous: undefined }, en)).toBeUndefined();
    expect(guidance({ ...committed, titles: 3 }, en)).toBeUndefined();
  });
});
