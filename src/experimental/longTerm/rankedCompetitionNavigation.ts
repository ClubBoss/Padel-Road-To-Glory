import {showDeckCard} from '../careerWorld/Deck';
import {rankedEntryTestId,type RankedEntryTier} from './rankedEntryPreparation';
export type RankedBrowseTarget='all'|'cup'|RankedEntryTier;

/** Career World has one place for ranked events: the Season section. The asked event is picked there; nothing is entered. */
function revealSeason(surface:HTMLElement|null, target:RankedBrowseTarget, keyboard:boolean){
  const season=surface?.querySelector<HTMLElement>('[data-testid="cw-tour"]');
  if(!season)return false;
  showDeckCard(season);
  if(target!=='all'&&target!=='cup')season.querySelector<HTMLButtonElement>(`[data-testid="cw-event-${target}"]`)?.click();
  const card=season.querySelector<HTMLElement>('[data-testid="cw-event"]')??season;
  card.scrollIntoView({block:'nearest',behavior:'instant'});
  if(keyboard)card.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus({preventScroll:true});
  return true;
}

/** Route focus only. An explicit competition browse reveals the existing Career
 * controls instead of leaving a player at the unrelated top of that tab. */
export function revealRankedCompetition(surface:HTMLElement|null, target:RankedBrowseTarget, keyboard:boolean) {
  const disclosure=surface?.querySelector<HTMLDetailsElement>('[data-testid="pv-career-competitions"]');
  if(!disclosure)return revealSeason(surface,target,keyboard);
  // Career World keeps the competitions in a sheet of the Career deck, not in a fold.
  if(disclosure.tagName==='DIV')showDeckCard(disclosure);else disclosure.open=true;
  const exact=target!=='all'&&target!=='cup'?disclosure.querySelector<HTMLElement>(`[data-testid="${rankedEntryTestId(target)}"]:not(:disabled)`):null;
  // Returning from a build detour may target a lower eligible cup nested
  // inside the options disclosure; reveal only its ancestors.
  if(exact){
    for(let parent=exact.parentElement;parent&&parent!==disclosure;parent=parent.parentElement)
      if(parent.tagName==='DETAILS')(parent as HTMLDetailsElement).open=true;
    exact.scrollIntoView({block:'center',behavior:'instant'});
    if(keyboard)exact.focus({preventScroll:true});
    return true;
  }
  const destination=target==='all'?disclosure.querySelector<HTMLElement>('summary')??disclosure:
    disclosure.querySelector<HTMLElement>(target==='league'?'[data-testid="ranked-league-card"]':'[data-testid="ranked-cup-priority"]')??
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
