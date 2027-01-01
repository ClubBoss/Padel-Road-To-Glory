/** Developer-only matched catalogue comparison. The persisted three-slot plan stays valid in both arms. */
import { heroBuild, loadoutOf, type CourtAxes } from './courtHooks';
import { NODES } from './manifest';
import { costOf, grow, planProblems, type Athlete, type Plan } from './progression';

const foundations = ['fire','air','water','earth'].map(s => [`${s}_foundation`,3] as const);
const signatures = ['fire_flat_drive','air_net_rush','water_soft_angle','earth_reset_lob'] as const;
const shared = [...foundations, ...signatures.map(id => [id,2] as const), ['air_quick_recovery',2], ['earth_grounded_stance',2], ['hybrid_overhead_finish',2], ['hybrid_court_wall',2], ['hybrid_patient_bandeja',2]] as const;
const extra = [...['fire','air','water','earth'].map(s => [`${s}_foundation`,5] as const), ...signatures.map(id => [id,3] as const), ['hybrid_court_wall',3], ['hybrid_overhead_finish',3], ['hybrid_patient_bandeja',3]] as const;
const own = (n:number): CourtAxes => ({power:n, agility:n, control:n, endurance:n});
export const comparisonCases = [
  {name:'early-control', level:25, own:own(8), wanted:[['fire_foundation',3],['air_foundation',3],['fire_flat_drive',1],['air_net_rush',1],['fire_clean_transfer',1]] as const, preferred:['air_net_rush','fire_flat_drive']},
  {name:'mid-attack', level:55, own:own(15), wanted:[...shared,['fire_efficient_drive',1],['water_fine_touch',1],['fire_clean_transfer',2],['fire_heavy_contact',2]] as const, preferred:['air_net_rush','water_soft_angle','fire_flat_drive']},
  {name:'mid-defence', level:55, own:own(15), wanted:[...shared,['earth_economy_lob',1],['air_light_feet',1],['earth_rally_reserve',2],['water_calm_hands',2]] as const, preferred:['air_net_rush','water_soft_angle','hybrid_court_wall']},
  {name:'late-attack', level:100, own:own(20), wanted:[...shared,...extra,['fire_deep_pressure',1],['water_fine_touch',1],['fire_clean_transfer',3],['fire_heavy_contact',3]] as const, preferred:['air_net_rush','water_soft_angle','hybrid_overhead_finish']},
  {name:'late-defence', level:100, own:own(20), wanted:[...shared,...extra,['earth_economy_lob',1],['air_light_feet',1],['earth_rally_reserve',3],['water_calm_hands',3]] as const, preferred:['air_net_rush','water_soft_angle','earth_reset_lob']},
] as const;

export function matchedBuilds(c: typeof comparisonCases[number]) {
  const athlete: Athlete = {level:c.level,own:c.own};
  const grown = grow(c.wanted,athlete);
  const owned = NODES.filter(n=>n.active&&grown.ranks[n.id]).map(n=>n.id);
  const active = c.preferred.filter(id=>owned.includes(id));
  const plan: Plan = {ranks:grown.ranks,active};
  const problems = planProblems(plan,athlete);
  if (problems.length || active.length!==Math.min(3,owned.length)) throw new Error(`${c.name}: ${problems.join('; ')} invalid fixed slots`);
  const slots = heroBuild(plan,c.own);
  const all = loadoutOf({ranks:plan.ranks,active:owned}).active;
  const contextual = {...slots,skillTest:{...slots.skillTest!,contextualTechniques:()=>all}};
  return {plan,owned,spent:costOf(plan.ranks),slots,contextual};
}
