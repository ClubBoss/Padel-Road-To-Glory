import { EQUIPMENT_CATALOG } from '../../content/catalogs/gameCatalog';
import { getRacketTuningLevel, racketTuningMatchModifiers } from '../../core/progression/racketTuning';
import { effectiveAxes, equipDeltaEdition, type DeltaState } from '../w19/deltaEngine';
import { earnedFrames, equipClubFrame, type EarnedFrameId } from '../v9a/earnedFrames';
import { CARBON_REWARD_FRAMES, CLUB_FRAMES, careerAppearance, isClubFrame } from '../v9a/equipment';

export type RacketSelection = 'original' | EarnedFrameId;
export const racketNames = {
  original:['Career frame','Карьерная ракетка'],
  balanced:['Balanced','Баланс'], control:['Control','Контроль'], attack:['Attack','Атака'],
  common:['Common','Обычная'], uncommon:['Uncommon','Необычная'], rare:['Rare','Редкая'],
} as const;

export function racketAxes(s: DeltaState) {
  const axes = effectiveAxes(s);
  const racket = s.athlete.equippedItems.racket;
  const specs = EQUIPMENT_CATALOG[racket]?.racketSpecs;
  const tuning = racketTuningMatchModifiers(racket,getRacketTuningLevel(s.athlete,racket)).axes;
  return {
    power:axes.power + (specs?.powerMod ?? 0) / 10 + tuning.power,
    agility:axes.agility + (specs?.maneuverabilityMod ?? 0) / 10 + tuning.agility,
    control:axes.control + (specs?.controlMod ?? 0) / 10 + tuning.control,
  };
}

export function racketIdentity(id: RacketSelection) {
  if (id === 'original') return { name:racketNames.original, profile:'balanced', tier:'career' } as const;
  if (isClubFrame(id)) return {...CLUB_FRAMES[id],tier:'club'} as const;
  const frame = CARBON_REWARD_FRAMES[id];
  return {...frame,tier:'academy',visualStyle:EQUIPMENT_CATALOG[frame.racketId]?.racketSpecs?.visualStyle} as const;
}

export function equipVisibleRacket(state: DeltaState, id: RacketSelection) {
  return isClubFrame(id) ? equipClubFrame(state,id) : equipDeltaEdition(state,id);
}

/** The workshop controls Carbon entitlement. The settled award log controls Club entitlement.
 * Projection runs the same equip action on a disposable draft-free copy. */
export function projectRackets(state: DeltaState) {
  const current = state.clubFrame ?? state.workshop?.active ?? 'original';
  const clubs = earnedFrames(state)?.prizes.map(p=>p.item).filter(isClubFrame) ?? [];
  const owned = new Set<RacketSelection>(['original',...clubs]);
  if (state.workshop?.placement !== undefined) owned.add('placement');
  if (state.workshop?.overhead !== undefined) owned.add('overhead');
  const preview = {...state,draft:null};
  return [...owned].map(id=>{
    const projected = equipVisibleRacket(preview,id);
    return {id,current:id===current,identity:racketIdentity(id),
      look:careerAppearance(projected,1,false).racketStyle ?? 'starter', axes:racketAxes(projected)};
  });
}

export function axisDifference(current: number, candidate: number) {
  const cents = Math.round((candidate-current)*100) || 0;
  return {value:cents/100,text:(cents>0?'+':cents<0?'−':'')+(Math.abs(cents)/100).toFixed(2)};
}
