import { Coins, Dumbbell, Trophy } from 'lucide-react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Deck, type DeckCard } from './Deck';

const cards: DeckCard[] = [
  { id: 'train', label: 'Train', icon: Dumbbell, panel: <p>drills</p> },
  { id: 'invest', label: 'Invest', icon: Coins, mark: true, panel: <p>trainers</p> },
  { id: 'titles', label: 'Titles', icon: Trophy, off: true, panel: <p>cups</p> },
];

describe('one section at a time', () => {
  it('shows the first section, keeps the others in the page but hidden, and leaves out what is not met yet', () => {
    const html = renderToStaticMarkup(<Deck id="deck" label="Home" cards={cards} />);
    expect(html).toMatch(/data-deck-panel="train"><p>drills/);
    expect(html).toMatch(/data-deck-panel="invest" hidden=""><p>trainers/);
    expect(html).not.toContain('cups');
    expect(html.match(/role="tab"/g)).toHaveLength(2);
    expect(html).toMatch(/data-testid="deck-invest"[^>]*aria-selected="false"[^>]*data-mark="true"/);
  });
  it('needs no tabs for a single section and nothing at all for none', () => {
    const one = renderToStaticMarkup(<Deck id="deck" label="Home" cards={cards.slice(0, 1)} />);
    expect(one).not.toContain('role="tablist"'); expect(one).toContain('drills');
    expect(renderToStaticMarkup(<Deck id="deck" label="Home" cards={cards.slice(2)} />)).toBe('');
  });
});
