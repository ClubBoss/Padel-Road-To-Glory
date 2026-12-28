import { ChevronDown } from 'lucide-react';
import type { ReactNode } from 'react';
import './matchDisclosure.css';

/** Keep specialist detail one tap away, with native keyboard/focus behaviour. */
export function MatchDisclosure({ title, id, children }: { title: string; id: string; children: ReactNode }) {
  // The shared sheet deliberately suppresses summaries on direct-child legacy panels.
  return <div className="match-disclosure-row"><details className="match-disclosure" data-testid={id}>
    <summary>{title}<ChevronDown size={16} aria-hidden="true" /></summary>
    <div>{children}</div>
  </details></div>;
}

/** A receipt link may point into a closed disclosure inside a modal. */
export function revealMatchDetail(target: HTMLElement) {
  for (let at: HTMLElement | null = target; at; at = at.parentElement) {
    if (at instanceof HTMLDetailsElement) at.open = true;
  }
}
