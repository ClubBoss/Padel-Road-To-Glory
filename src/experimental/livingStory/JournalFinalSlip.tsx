/** Chapter-local visual callback to StoryOpening's pinned score slip. It
 * illustrates only facts the selected chapter has already revealed. */
export function JournalFinalSlip({chapter,ru}:{chapter:number;ru:boolean}) {
  const stage = chapter === 0 ? 'score' : chapter === 2 ? 'clue'
    : chapter === 4 ? 'answer' : chapter === 5 ? 'signed' : undefined;
  if (!stage) return null;
  const title = stage === 'score'
    ? ru ? 'Счёт финала' : 'Final score'
    : ru ? 'Приглашение на финал' : 'Final invitation';
  const marco = ru ? 'Марко' : 'Marco';
  const elena = ru ? 'Елена' : 'Elena';
  return <figure className="living-story-final-slip" data-invitation-stage={stage}>
    <figcaption>{title}</figcaption>
    <div className="living-story-final-lines" aria-hidden="true"/>
    {stage === 'score'
      ? <span className="living-story-final-score" aria-label={ru ? 'Счёт не записан' : 'No score recorded'}/>
      : <div className="living-story-final-signatures">
          <span data-signature="marco">{marco}</span>
          {stage === 'signed' ? <span data-signature="elena">{elena}</span> : <span aria-hidden="true"/>}
        </div>}
    {stage === 'answer' && <p>{ru ? 'Финал не сыграли.' : 'The final was never played.'}</p>}
  </figure>;
}
