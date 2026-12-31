import { useState } from 'react';
import type { DeltaState } from '../w19/deltaEngine';
import type { HorizonGoal } from '../waveX2/careerHorizonPlan';
import { X3PairArt } from '../waveX3/X3PairArt';
import { AlbumPage } from './Album';
import { rivalPage } from './albumPage';
import type { WorldBlock } from './model';
import { rivalShown } from './rivalIdentity';

/** The history page of one pair, opened from wherever the pair is listed. `key` is the name their memory is kept under. */
export function useRivalPage(state: DeltaState, world: WorldBlock, onGo?: (goal: HorizonGoal, keyboard: boolean) => void) {
  const [selected, select] = useState<{ key: string; opener: HTMLButtonElement }>();
  const page = selected && rivalPage(selected.key, { state, world });
  return {
    open: (key: string, opener: HTMLButtonElement) => select({ key, opener }),
    page: page && <AlbumPage key={page.id} page={page} art={<X3PairArt name={rivalShown(selected.key)} />} state={state} world={world}
      returnFocus={selected.opener} onClose={() => select(undefined)} onNext={onGo} ru={false} />,
  };
}
