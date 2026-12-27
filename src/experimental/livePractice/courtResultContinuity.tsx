import type { LoadedSetup } from './careerSetup';

type Stage = 'pending' | 'ready';

/** Only identify the players who actually entered this ordinary recorded set. */
export function frozenScoreSides(eligible: boolean, loaded: LoadedSetup | null | undefined, you: string) {
  if (!eligible || loaded?.source !== 'career') return;
  const { setup } = loaded;
  if (setup.champion || setup.bo3Leg || setup.version !== 1 || setup.ruleset !== 'short-set-v1') return;
  const partner = setup.athletes[1];
  const rival = setup.rivalName?.trim();
  const partnerFirstName = partner?.name.trim().split(/\s+/, 1)[0];
  if (partner?.id !== 'partner' || !partnerFirstName || !rival) return;
  return { own: `${you} & ${partnerFirstName}`, opponent: rival };
}

/** Local end-of-set and a durable receipt are intentionally different states. */
export function courtResultStage(input: {
  eligible: boolean; winner: boolean; rewardReady: boolean; phase: string; recovering: boolean;
}): Stage | undefined {
  if (!input.eligible || !input.winner || input.phase !== 'ended' || input.recovering) return;
  return input.rewardReady ? 'ready' : 'pending';
}

export function SetResultAction({ stage, ru, onOpen, opening = false }: { stage: Stage; ru: boolean; opening?: boolean; onOpen: () => void }) {
  if (stage === 'pending') return <span data-testid="live-set-saving-result">
    {ru ? 'Сохраняем результат сета…' : 'Saving set result…'}
  </span>;
  return <button type="button" data-testid="live-set-open-result" disabled={opening} onClick={onOpen}>
    {ru ? 'Посмотреть результат' : opening ? 'Opening result…' : 'View result'}
  </button>;
}
