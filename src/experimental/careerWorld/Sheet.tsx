import { X } from 'lucide-react';
import { useId, type ReactNode, type Ref } from 'react';
import './sheet.css';

/** Opens the sheet that holds `node`, at once, so the caller can scroll to the node right away. Nothing when it is not in one. */
export function openSheet(node: Element | null | undefined) {
  const sheet = node?.closest<HTMLDialogElement>('dialog.cw-sheet');
  if (!sheet || sheet.open) return;
  if (sheet.showModal) sheet.showModal(); else sheet.open = true;
}

/** Going somewhere else leaves the sheets behind. */
export const closeSheets = () => { if (typeof document !== 'undefined') for (const sheet of document.querySelectorAll<HTMLDialogElement>('dialog.cw-sheet[open]')) sheet.close?.(); };

/** What a screen keeps for a tap: it slides up over the page, and a tap beside it, the cross or Back closes it. Its contents always stay in the page. */
export function Sheet({ id, title, children, footer, ref }: { id: string; title: string; children: ReactNode; footer?: ReactNode; ref?: Ref<HTMLDialogElement> }) {
  const name = useId();
  return <dialog ref={ref} className="cw-sheet" data-testid={id} aria-labelledby={name} onClick={e => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
    <div className="cw-sheet-box">
      <header><h2 id={name}>{title}</h2><button type="button" className="cw-sheet-close" data-testid={`${id}-close`} aria-label="Close" onClick={e => e.currentTarget.closest('dialog')?.close()}><X size={22} aria-hidden="true" /></button></header>
      <div className="cw-sheet-body">{children}</div>
      {footer && <footer className="cw-sheet-footer">{footer}</footer>}
    </div>
  </dialog>;
}
