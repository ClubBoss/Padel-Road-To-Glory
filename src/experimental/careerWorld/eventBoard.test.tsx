import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { EventSet, EventTicket, stageName, type EventNow } from './EventBoard';
import { ItemPick } from './ItemPick';
import { drawShare } from '../collectionMastery/rules';
import { revealRankedCompetition } from '../longTerm/rankedCompetitionNavigation';

const t = (en: string) => en;
const cup = (x: Partial<EventNow> = {}): EventNow => ({ id: 'open', name: 'Open Cup', next: 'Santi & Clara', leg: 1, of: 2, played: [{ rival: 'Bruno & Alba', won: true, gamesFor: 5, gamesAgainst: 4 }], ...x });
const set = (x: Partial<Parameters<typeof EventSet>[0]> = {}) => renderToStaticMarkup(<EventSet event={cup()} you="Alex" partner="mateo" plan="balanced" onPlan={() => {}} resume={false} pending={false} disabled={false}
  canLeave onPlay={() => {}} onLeave={() => {}} t={t} {...x} />);

describe('A ranked event on the ordinary screens', () => {
  it('names the step of a cup and of a league', () => {
    expect([stageName(cup({ leg: 0 })), stageName(cup()), stageName(cup({ id: 'league', leg: 0 }))]).toEqual(['Semi-final', 'Final', 'Set 1 of 2']);
  });
  it('shows the played score and the step that is next', () => {
    const html = set();
    expect(html).toContain('5–4');
    expect(html).toContain('Next');
  });
  it('leads from Home to the set of the event', () => {
    const html = renderToStaticMarkup(<EventTicket event={cup()} disabled={false} onGo={() => {}} />);
    expect(html).toContain('Santi &amp; Clara');
    expect(html).toContain('data-testid="cw-event-go"');
  });
  it('has one button to play, and none to leave where the event cannot be left', () => {
    expect(set()).toContain('data-testid="ranked-cup-play"');
    expect(set()).toContain('data-testid="cw-event-leave"');
    expect(set({ canLeave: false })).not.toContain('data-testid="cw-event-leave"');
    expect(set({ event: cup({ id: 'league' }) })).toContain('data-testid="ranked-league-play"');
  });
});

it('finds the event on the Season card where the old list of competitions is gone', () => {
  const pick = { click: vi.fn() }, card = { scrollIntoView: vi.fn() };
  const season = { closest: () => null, querySelector: (key: string) => key.includes('"cw-event-regional"') ? pick : key.includes('"cw-event"') ? card : null };
  const surface = { querySelector: (key: string) => key.includes('"cw-tour"') ? season : null } as unknown as HTMLElement;
  expect(revealRankedCompetition(surface, 'regional', false)).toBe(true);
  expect(pick.click).toHaveBeenCalledOnce();
  expect(card.scrollIntoView).toHaveBeenCalledOnce();
});

it('picks an owned thing by its picture and says which one is chosen', () => {
  const html = renderToStaticMarkup(<ItemPick label="Racket" testId="pick" t={t} disabled={false} picked="1:racket:common:drive" onPick={() => {}} items={[{ id: '1:racket:common:drive', note: 'Worn' }, { id: '1:racket:rare:drive' }]} />);
  expect(html.match(/aria-pressed="true"/g)).toHaveLength(1);
  expect(html).toContain('Worn');
});

it('shows odds that add up, and a legendary thing only from the third series', () => {
  for (const tier of [1, 2, 3, 4] as const) expect(drawShare(tier).reduce((sum, [, percent]) => sum + percent, 0)).toBe(100);
  expect(([1, 2, 3, 4] as const).map(tier => drawShare(tier).some(([grade]) => grade === 'legendary'))).toEqual([false, false, true, true]);
});
