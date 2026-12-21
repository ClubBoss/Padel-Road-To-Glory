import type { RpgState } from '../../lib/legacies/progression';
import type { CandidateAction } from '../liveSettlement/candidateCareer';
import { InteractiveTalentTree } from '../athleteMastery9/InteractiveTalentTree';
import '../athleteMastery9/athleteMastery9.css';

export function OrdinaryTechniqueTree({ rpg, ru, locked, act }: {
  rpg: RpgState; ru: boolean; locked: boolean; act: (action: CandidateAction) => void;
}) {
  return <InteractiveTalentTree rpg={rpg} ru={ru} locked={locked} act={act} />;
}
