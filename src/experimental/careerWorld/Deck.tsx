import { useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { openSheet, Sheet } from './Sheet';
import './deck.css';
import './phoneFit.css';

/** `mark`: something in this section waits for the player. `off`: the career has not met this section yet. */
export type DeckCard = Readonly<{ id: string; label: string; icon: LucideIcon; panel: ReactNode; mark?: boolean; /** Has just appeared and has not been opened yet. */ fresh?: boolean; off?: boolean }>;
/** The section last opened on each screen, so coming back from a match does not lose the place. Kept until the page closes. */
const last = new Map<string, string>();
const SHOW = 'cw-deck-show';

/** Brings the section that holds `node` to the front. The others are hidden at once, so the caller can scroll right away. */
export function showDeckCard(node: Element) {
  const panel = node.closest<HTMLElement>('[data-deck-panel]');
  if (!panel) return;
  openSheet(panel);
  if (!panel.hidden) { panel.dispatchEvent(new CustomEvent(SHOW, { bubbles: true, detail: panel.dataset.deckPanel })); return; }
  for (const other of panel.parentElement!.children) if (other instanceof HTMLElement && other.dataset.deckPanel) other.hidden = other !== panel;
  panel.dispatchEvent(new CustomEvent(SHOW, { bubbles: true, detail: panel.dataset.deckPanel }));
}

/** Opens one section of a row that is drawn without its pictures. False when the career has not met it yet. */
export function openDeck(id: string, card: string): boolean {
  const panel = typeof document === 'undefined' ? null : document.getElementById(`${id}-${card}-panel`);
  if (panel) showDeckCard(panel);
  return Boolean(panel);
}

/** One row of tabs instead of a column of cards: a phone shows one section at a time, and every section is one tap away.
 * `sheet`: the page shows the pictures only, and a section slides up over it. */
export function Deck({ id, label, cards, sheet = false, bare = false, onLook }: { /** Living Home TEST: the objects of the room open the sections, so the row of pictures is not drawn. */ bare?: boolean; id: string; label: string; cards: readonly DeckCard[]; sheet?: boolean; onLook?: (card: string) => void }) {
  const box = useRef<HTMLElement>(null), [picked, pick] = useState(() => sheet ? undefined : last.get(id));
  const onLookRef = useRef(onLook);
  onLookRef.current = onLook;
  const on = cards.filter(c => !c.off), now = on.find(c => c.id === picked) ?? on[0];
  const choose = (to: string) => { last.set(id, to); pick(to); };
  // Before paint: a link from another screen shows its card in the same step in which this row appears.
  useLayoutEffect(() => {
    const node = box.current, show = (event: Event) => { const to = String((event as CustomEvent).detail); last.set(id, to); pick(to); onLookRef.current?.(to); };
    node?.addEventListener(SHOW, show);
    return () => node?.removeEventListener(SHOW, show);
  }, [id, Boolean(now)]);
  if (!now) return null;
  const panels = on.map(c => <div key={c.id} id={`${id}-${c.id}-panel`} {...(sheet ? {} : { role: 'tabpanel', 'aria-labelledby': on.length > 1 ? `${id}-${c.id}-tab` : undefined })} data-deck-panel={c.id} hidden={c !== now}>{c.panel}</div>);
  if (sheet) return <section ref={box} className="cw-deck cw-launch" data-testid={id} aria-label={label}>
    {!bare && <div className="cw-launch-row" data-count={on.length}>{on.map(c => <button key={c.id} type="button" data-testid={`${id}-${c.id}`} aria-haspopup="dialog" data-mark={c.mark || undefined} data-fresh={c.fresh || undefined} onClick={() => { choose(c.id); onLook?.(c.id); openSheet(box.current?.querySelector('.cw-deck-panels')); }}>
      <i><c.icon size={24} aria-hidden="true" /></i><span>{c.label}</span>{c.fresh ? <em>New</em> : c.mark && <span className="cw-sr">, new</span>}</button>)}</div>}
    <Sheet id={`${id}-sheet`} title={now.label}><div className="cw-deck-panels">{panels}</div></Sheet>
  </section>;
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
    <div className="cw-deck-panels">{panels}</div>
  </section>;
}
