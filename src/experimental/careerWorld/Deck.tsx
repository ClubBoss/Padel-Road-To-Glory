import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import './deck.css';
import './phoneFit.css';

/** `mark`: something in this section waits for the player. `off`: the career has not met this section yet. */
export type DeckCard = Readonly<{ id: string; label: string; icon: LucideIcon; panel: ReactNode; mark?: boolean; off?: boolean }>;
/** The section last opened on each screen, so coming back from a match does not lose the place. Kept until the page closes. */
const last = new Map<string, string>();
const SHOW = 'cw-deck-show';

/** Brings the section that holds `node` to the front. The others are hidden at once, so the caller can scroll right away. */
export function showDeckCard(node: Element) {
  const panel = node.closest<HTMLElement>('[data-deck-panel]');
  if (!panel || !panel.hidden) return;
  for (const other of panel.parentElement!.children) if (other instanceof HTMLElement && other.dataset.deckPanel) other.hidden = other !== panel;
  panel.dispatchEvent(new CustomEvent(SHOW, { bubbles: true, detail: panel.dataset.deckPanel }));
}

/** One row of tabs instead of a column of cards: a phone shows one section at a time, and every section is one tap away. */
export function Deck({ id, label, cards }: { id: string; label: string; cards: readonly DeckCard[] }) {
  const box = useRef<HTMLElement>(null), [picked, pick] = useState(() => last.get(id));
  const on = cards.filter(c => !c.off), now = on.find(c => c.id === picked) ?? on[0];
  const choose = (to: string) => { last.set(id, to); pick(to); };
  useEffect(() => {
    const node = box.current, show = (event: Event) => { const to = String((event as CustomEvent).detail); last.set(id, to); pick(to); };
    node?.addEventListener(SHOW, show);
    return () => node?.removeEventListener(SHOW, show);
  }, [id, Boolean(now)]);
  if (!now) return null;
  const keys = (event: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const next = on[(i + step + on.length) % on.length]!;
    choose(next.id);
    box.current?.querySelector<HTMLElement>(`#${id}-${next.id}-tab`)?.focus();
  };
  return <section ref={box} className="cw-deck" data-testid={id} aria-label={label}>
    {on.length > 1 && <div className="cw-deck-tabs" role="tablist" aria-label={label}>{on.map((c, i) => <button key={c.id} id={`${id}-${c.id}-tab`} type="button" role="tab" data-testid={`${id}-${c.id}`}
      aria-selected={c === now} aria-controls={`${id}-${c.id}-panel`} tabIndex={c === now ? 0 : -1} data-mark={c.mark || undefined} onKeyDown={e => keys(e, i)} onClick={() => choose(c.id)}>
      <c.icon size={20} aria-hidden="true" /><span>{c.label}</span>{c.mark && <span className="cw-sr">, new</span>}</button>)}</div>}
    <div className="cw-deck-panels">{on.map(c => <div key={c.id} id={`${id}-${c.id}-panel`} role="tabpanel" aria-labelledby={on.length > 1 ? `${id}-${c.id}-tab` : undefined} data-deck-panel={c.id} hidden={c !== now}>{c.panel}</div>)}</div>
  </section>;
}
