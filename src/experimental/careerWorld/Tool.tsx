import type { LucideIcon } from 'lucide-react';
import { createContext, useRef, type ReactNode } from 'react';
import { closeSheets, openSheet, Sheet } from './Sheet';

/** Opens the sheet and whatever is folded at its top level: one tap shows the thing, not a second closed row. */
function openTool(sheet: HTMLDialogElement | null | undefined) {
  if (!sheet) return;
  for (const fold of sheet.querySelectorAll<HTMLDetailsElement>(':scope > .cw-sheet-box > .cw-sheet-body > details')) fold.open = true;
  openSheet(sheet);
}

/** Leads to `node` when a tool holds it. Another open sheet makes room, so two never lie on each other. */
export function bringTool(node: Element | null | undefined) {
  const sheet = node?.closest<HTMLDialogElement>('dialog.cw-sheet');
  if (!sheet || sheet.open) return;
  closeSheets();
  openTool(sheet);
}

/** One round picture in a `cw-launch-row`; its section slides up over the page. The section stays mounted.
 * `ring`: 0 to 1, how full the picture's rim is. `badge`: a short number on the picture. */
export function Tool({ id, label, title = label, hint, icon: Icon, mark, badge, ring, face, children }: {
  id: string; label: string; title?: string; hint?: string; icon: LucideIcon; mark?: boolean; badge?: string; ring?: number; children: ReactNode;
  /** A readout that is itself the way into the sheet, in place of the round picture. */
  face?: Readonly<{ className: string; label: string; content: ReactNode }>;
}) {
  const sheet = useRef<HTMLDialogElement>(null);
  return <>
    {face ? <button type="button" className={face.className} data-testid={id} data-ready={badge ? true : undefined} aria-haspopup="dialog" aria-label={face.label} onClick={() => openTool(sheet.current)}>{face.content}</button> : <button type="button" data-testid={id} aria-haspopup="dialog" aria-label={hint ? `${label}, ${hint}` : undefined} data-mark={mark || undefined} onClick={() => openTool(sheet.current)}>
      <i data-ring={ring === undefined ? undefined : ''} style={ring === undefined ? undefined : { ['--ring' as string]: `${Math.round(Math.min(1, ring) * 360)}deg` }}><Icon size={22} aria-hidden="true" /></i>
      <span>{label}</span>
      {badge && <em data-calm={!badge.startsWith('+') || undefined}>{badge}</em>}
    </button>}
    <Sheet ref={sheet} id={`${id}-sheet`} title={title}>{children}</Sheet>
  </>;
}

/** Tools of the Athlete screen for the row a talents page draws itself, so there is one row, not two. */
export const MoreTools = createContext<ReactNode>(undefined);
