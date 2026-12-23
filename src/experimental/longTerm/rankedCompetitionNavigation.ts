/** Route focus only. An explicit competition browse reveals the existing Career
 * controls instead of leaving a player at the unrelated top of that tab. */
export function revealRankedCompetition(surface:HTMLElement|null, target:'all'|'cup'|'league', keyboard:boolean) {
  const disclosure=surface?.querySelector<HTMLDetailsElement>('details[data-testid="pv-career-competitions"]');
  if(!disclosure)return false;
  disclosure.open=true;
  const destination=target==='all'?disclosure.querySelector<HTMLElement>('summary'):
    disclosure.querySelector<HTMLElement>(target==='cup'?'[data-testid="ranked-cup-priority"]':'[data-testid="ranked-league-card"]')??
    disclosure.querySelector<HTMLElement>('summary');
  if(!destination)return false;
  destination.scrollIntoView({block:'start',behavior:'instant'});
  if(keyboard){
    const action=destination.querySelector<HTMLButtonElement>('button:not(:disabled)');
    if(action)action.focus({preventScroll:true});
    else {if(destination.tagName!=='SUMMARY')destination.tabIndex=-1;destination.focus({preventScroll:true});}
  }
  return true;
}
