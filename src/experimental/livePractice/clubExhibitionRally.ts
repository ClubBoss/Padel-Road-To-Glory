import { liveSeed } from '../liveSettlement/digest';
import type { LoadedSetup } from './careerSetup';
import { CONVERGENCE_SCALE, executionForSetup, validStaminaCareerSetup, setupBuilds } from './sportingSetup';
import { fullStamina, staminaAfterAttempt } from './unifiedStamina';
import type { LiveSet } from './liveSet';
import { PracticePoint, RACKET_CONVERGENCE_V1, RACKET_D23_STAMINA_TECHNIQUES, RACKET_SPORTING_CHOICE_CAREER_V1 } from './simulation';

/** The normal convergence kernel on the existing detached LiveSet. No recorder, save or reward. */
export function clubExhibitionRally(loaded: LoadedSetup, set: LiveSet, attemptIndex: number, rivalChoices = false, previous?:PracticePoint): PracticePoint {
  const serve = set.next();
  if(loaded.quickMatchV1===1){
    const setup=loaded.setup;
    if(!setup.seed.includes(':quick-match:')||executionForSetup(setup,CONVERGENCE_SCALE)!==RACKET_SPORTING_CHOICE_CAREER_V1||
      !validStaminaCareerSetup(setup,CONVERGENCE_SCALE)||setup.champion)throw new Error('Invalid detached quick match');
    const stamina=previous?.result?staminaAfterAttempt(previous.athletes,previous.result.reason!=='service_fault'||previous.serve?.attempt===2,
      setup.primeSportV1===3?{alex:setup.primeRecoveryV1}:undefined):fullStamina();
    return new PracticePoint('serve',liveSeed(setup.seed,attemptIndex),setup.styles,setupBuilds(setup,CONVERGENCE_SCALE,set.history.length),'near',
      {server:serve.server,attempt:serve.attempt,deuce:serve.deuce},RACKET_SPORTING_CHOICE_CAREER_V1,undefined,setup.opponentPolicyV1,stamina);
  }
  if(loaded.veteranClubExhibitionV1===1){
    const setup=loaded.setup;
    if(!setup.seed.includes(':exhibition:veteran-v1:')||executionForSetup(setup,CONVERGENCE_SCALE)!==RACKET_D23_STAMINA_TECHNIQUES||
      !validStaminaCareerSetup(setup,CONVERGENCE_SCALE)) throw new Error('Invalid veteran exhibition');
    const stamina=previous?.result ? staminaAfterAttempt(previous.athletes,previous.result.reason!=='service_fault'||previous.serve?.attempt===2) : fullStamina();
    return new PracticePoint('serve',16+attemptIndex*7,setup.styles,loaded.builds,'near',
      {server:serve.server,attempt:serve.attempt,deuce:serve.deuce},RACKET_D23_STAMINA_TECHNIQUES,undefined,setup.opponentPolicyV1,stamina);
  }
  const lift = rivalChoices && loaded.source === 'career' && !loaded.setup.champion &&
    !loaded.setup.bo3Leg && loaded.setup.rivalStyleKind === 'glass_retrievers' ? 'lift' : undefined;
  return new PracticePoint('serve', 16 + attemptIndex * 7, loaded.setup.styles, loaded.builds, 'near',
    { server: serve.server, attempt: serve.attempt, deuce: serve.deuce }, RACKET_CONVERGENCE_V1, lift);
}
