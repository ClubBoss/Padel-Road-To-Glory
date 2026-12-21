import { validTechniqueLoadoutV1, type TechniqueIdV1 } from '../athleteMastery9/techniqueRegistryV1';

/** An equipped or eligible move is not proof. Require the stroke that actually
 * used it and the exact validated frozen loadout, never the current Athlete UI. */
export function ordinaryAppliedTechnique(
  event: { kind: string; actor?: unknown; technique?: unknown },
  setup: unknown,
): TechniqueIdV1 | undefined {
  const loadout = setup && typeof setup === 'object' && 'techniqueLoadoutV1' in setup ? setup.techniqueLoadoutV1 : undefined;
  if (event.kind !== 'stroke' || event.actor !== 'alex' || typeof event.technique !== 'string' ||
    !validTechniqueLoadoutV1(loadout)) return;
  return loadout.active.find(entry => entry.id === event.technique)?.id;
}
