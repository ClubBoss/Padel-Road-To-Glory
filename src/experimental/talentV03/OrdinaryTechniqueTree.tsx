import type { ReactNode } from 'react';
import type { RpgState } from '../../lib/legacies/progression';
import type { CandidateAction } from '../liveSettlement/candidateCareer';
import { InteractiveTalentTree } from '../athleteMastery9/InteractiveTalentTree';
import '../athleteMastery9/athleteMastery9.css';

export function OrdinaryTechniqueTree({ rpg, ru, locked, lockedUntil, act, showcase, sportingChoice }: {
  rpg: RpgState; ru: boolean; locked: boolean; lockedUntil?: string; act: (action: CandidateAction) => void; showcase?: ReactNode; sportingChoice?:boolean;
}) {
  return <InteractiveTalentTree sportingChoice={sportingChoice} rpg={rpg} ru={ru} locked={locked} lockedUntil={lockedUntil} act={act} showcase={showcase} />;
}
