import { createContext } from 'react';
import type { RpgState } from '../../lib/legacies/progression';

/** What the training sheet needs to say what a level changes on court. Absent (Home sheet), it shows levels only. */
export type TrainingCourt = Readonly<{ rpg: RpgState; match?: Readonly<{ rival: string; open: (keyboard: boolean) => void }> }>;
export const TrainingCourtContext = createContext<TrainingCourt | undefined>(undefined);
