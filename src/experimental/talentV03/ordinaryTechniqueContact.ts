import { validTechniqueLoadoutV1, type TechniqueIdV1 } from '../athleteMastery9/techniqueRegistryV1';

type ContactWitness = {
  kind: string;
  actor?: unknown;
  technique?: unknown;
  action?: unknown;
  incoming?: unknown;
  offGlass?: unknown;
  requested?: unknown;
  resolved?: unknown;
  tendency?: unknown;
  softAngle?: unknown;
};

/** An equipped move is not proof. Read the actual stroke and validate its
 * exact frozen loadout. The two older execution branches retain their own
 * recorded fields even under a versioned loadout; normalize only at readout,
 * never by altering a sporting event, record or saved technique. */
export function ordinaryAppliedTechnique(event: ContactWitness, setup: unknown): TechniqueIdV1 | undefined {
  const frozen = setup && typeof setup === 'object' ? setup : undefined;
  const loadout = frozen && 'techniqueLoadoutV1' in frozen ? frozen.techniqueLoadoutV1 : undefined;
  if (event.kind !== 'stroke' || event.actor !== 'alex' || !validTechniqueLoadoutV1(loadout)) return;
  if (event.requested !== undefined) {
    // Second catalogue: the player's own lob or bandeja, played steadier.
    if ((event.technique==='reset_lob' && event.action==='lob' || event.technique==='patient_bandeja' && event.action==='bandeja') &&
        loadout.active.some(entry=>entry.id===event.technique)) return event.technique;
    const version=frozen && 'manualServiceCareerV1' in frozen ? frozen.manualServiceCareerV1 : undefined;
    if ((version!==4 && version!==5 && version!==6) || event.requested!=='pressure' || event.resolved!=='pressure' ||
        typeof event.incoming!=='number' || !Number.isFinite(event.incoming) || event.incoming<=0 ||
        !loadout.active.some(entry=>entry.id===event.technique)) return;
    if(event.technique==='glass_counter' && event.offGlass===true) return 'glass_counter';
    if((version!==5 && version!==6) || event.offGlass!==false) return;
    if(version===6 && event.technique==='soft_angle' && (event.action==='volley_fh'||event.action==='volley_bh')) return 'soft_angle';
    if(event.technique==='flat_drive' && (event.action==='forehand'||event.action==='backhand')) return 'flat_drive';
    if(event.technique==='overhead_finish' && event.action==='smash') return 'overhead_finish';
    return;
  }
  if (event.technique !== undefined) return loadout.active.find(entry => entry.id === event.technique)?.id;

  const legacy = frozen && 'progression' in frozen ? frozen.progression : undefined;
  if (typeof event.incoming !== 'number' || !Number.isFinite(event.incoming) || event.incoming <= 0 ||
      !legacy || typeof legacy !== 'object') return;
  const volley = event.action === 'volley_fh' || event.action === 'volley_bh';
  const angle = event.softAngle;
  // Angle applies after a possible Rush target, so name the final alteration
  // if the real contact contains both accepted markers.
  if (volley && angle && typeof angle === 'object' && 'fromDepth' in angle && 'toDepth' in angle &&
      typeof angle.fromDepth === 'number' && typeof angle.toDepth === 'number' &&
      Number.isFinite(angle.fromDepth) && Number.isFinite(angle.toDepth) && angle.fromDepth > angle.toDepth && angle.toDepth > 0) {
    return 'angle' in legacy && legacy.angle === true && loadout.active.some(entry => entry.id === 'soft_angle')
      ? 'soft_angle' : undefined;
  }
  if ((volley || event.offGlass === true) && event.tendency === 'net_attacker' && 'tendency' in legacy &&
      legacy.tendency === 'net_attacker' && loadout.active.some(entry => entry.id === 'net_rush')) return 'net_rush';
}
