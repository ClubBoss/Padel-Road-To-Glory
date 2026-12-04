import type { SkillId } from '../types';
import type { RallyContext } from './rallyTrace';
import type { MatchScoreEvent } from './contracts';

export const CONTEXT_SKILL: Readonly<Record<RallyContext, SkillId>> = {
  serve:'court_technique', lob:'tactical_iq', bandeja:'court_technique',
  vibora:'power_hitting', volley:'court_technique', chiquita:'tactical_iq',
  smash:'power_hitting', glass_return:'footwork_speed',
};
export type MatchSkillXp = Partial<Record<SkillId,number>>;
export const MATCH_SKILL_XP_CAP = 5;
const CONTEXTS_PER_XP = 3;
export function isLearningContext(raw: unknown): raw is RallyContext {
  return typeof raw==='string' && Object.prototype.hasOwnProperty.call(CONTEXT_SKILL,raw);
}

/** Credits evaluated contexts, including lost points, not illustrative trace strokes. */
export function matchSkillExperience(events: readonly MatchScoreEvent[]): MatchSkillXp {
  const counts: MatchSkillXp = {};
  const seen = new Set<number>();
  const add = (id:SkillId) => { counts[id]=(counts[id]??0)+1; };
  for(const event of events) {
    if(!isLearningContext(event.learningContext) || event.shotType==='unforced_error'
      || !Number.isSafeInteger(event.eventIndex) || event.eventIndex<0 || seen.has(event.eventIndex)) continue;
    seen.add(event.eventIndex);
    add(CONTEXT_SKILL[event.learningContext]);
    const c=event.coordination;
    if(c?.eventIndex===event.eventIndex && (
      (event.learningContext==='lob' && c.kind==='lob_reset')
      || (event.learningContext==='glass_return' && c.kind==='switch_cover')
      || (event.learningContext==='volley' && c.kind==='net_poach'))) add('partner_sync');
  }
  const gains: MatchSkillXp = {};
  for(const [id,count] of Object.entries(counts)) {
    const earned=Math.min(MATCH_SKILL_XP_CAP,Math.floor(count/CONTEXTS_PER_XP));
    if(earned>0) gains[id as SkillId]=earned;
  }
  return gains;
}

/** Legacy receipts remain valid without backfilling any reward. */
export function validMatchSkillXp(raw: unknown, events: readonly MatchScoreEvent[]): boolean {
  const hasContexts=events.some(e=>e.learningContext!==undefined);
  if(raw===undefined) return !hasContexts;
  if(!raw || typeof raw!=='object' || Array.isArray(raw)) return false;
  const expected=matchSkillExperience(events);
  const actual=Object.entries(raw);
  return actual.length===Object.keys(expected).length && actual.every(([id,value])=>
    Object.prototype.hasOwnProperty.call(expected,id) && value===expected[id as SkillId]);
}
