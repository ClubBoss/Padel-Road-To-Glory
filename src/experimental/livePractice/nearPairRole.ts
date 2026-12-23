export type NearPairChaser = 'alex' | 'mateo';
export type NearPairRole = 'chase' | 'cover';

/** Only the local ordinary pilot, the real live point, and a current plan. */
export function nearPairRoleAtCourt({enabled,phase,currentFrame,chaser}:{
  enabled:boolean; phase:string; currentFrame:boolean; chaser?:NearPairChaser;
}): NearPairChaser | undefined {
  return enabled && phase === 'live' && currentFrame ? chaser : undefined;
}

/** Nameplate-only readout of the current interception plan, not a contact or
 * a new instruction. Keep the hero marker and shorten the partner's name
 * because both plates may converge at the net. */
export function nearPairRoleLabel(name:string,hero:boolean,role:NearPairRole,locale:'en'|'ru'){
  const who=hero ? (locale==='ru'?'ВЫ':'YOU') : name.trim().split(/\s+/u)[0] || name;
  const action = locale==='ru' ? (role==='chase'?'К мячу':'Страховка') : (role==='chase'?'Chase':'Cover');
  return `${who} · ${action}`;
}
