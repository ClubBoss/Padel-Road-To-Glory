/** Persistent text mutation for ordinary Live; the visual result can mount and disappear separately. */
export function OrdinaryLiveAnnouncement({ outcome, score }: { outcome?: string; score: string }) {
  return <span className="live-court-announcement" role="status" aria-atomic="true">
    {outcome ? [outcome, score].join('. ') : ''}
  </span>;
}
