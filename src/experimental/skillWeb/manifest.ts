/**
 * Skill web, developer TEST (docs/skill-web). One list of nodes: the design, the validator, the court hooks and the
 * file handed to the UI all read it. Nothing here is a game law: costs, gates and sizes are proposals until Elmar agrees.
 *
 * Status:
 *   existing  the effect is in the game today (the price and gate in this tree are still proposals);
 *   test      the effect works on court in the developer TEST only;
 *   proposal  no effect yet. It cannot be bought and nothing that can be bought depends on it.
 */
export type School = 'fire' | 'air' | 'water' | 'earth';
export type Axis = 'power' | 'agility' | 'control' | 'endurance';
export type Kind = 'foundation' | 'passive' | 'technique' | 'variant' | 'capstone' | 'hybrid';
export type Status = 'existing' | 'test' | 'proposal';
export type IconCategory = 'attribute' | 'accuracy' | 'pace' | 'energy' | 'movement' | 'technique' | 'defence';

export const SCHOOL_AXIS: Readonly<Record<School, Axis>> = { fire: 'power', air: 'agility', water: 'control', earth: 'endurance' };
export const SCHOOL_NAME: Readonly<Record<School, string>> = { fire: 'Fire', air: 'Air', water: 'Water', earth: 'Earth' };

/** What one rank asks before it can be bought. */
export type Gate = Readonly<{
  level: number;
  /** The athlete's own trained attributes. Equipment and bonuses from this tree never count. */
  own?: Readonly<Partial<Record<Axis, number>>>;
  nodes?: readonly Readonly<{ id: string; rank: number }>[];
}>;
export type SkillNode = Readonly<{
  id: string;
  name: string;
  schools: readonly School[];
  kind: Kind;
  status: Status;
  /** Point cost of each rank. */
  costs: readonly number[];
  gates: readonly Gate[];
  /** Only one of the two may be owned at a time. */
  exclusiveWith?: string;
  /** The technique of the court kernel this node is, or changes. */
  technique?: 'flat_drive' | 'net_rush' | 'soft_angle' | 'reset_lob' | 'overhead_finish' | 'glass_counter' | 'patient_bandeja';
  /** Takes one of the three active slots. */
  active: boolean;
  icon: IconCategory;
  short: string;
  /** What changes on court, rank by rank. */
  effect: string;
}>;

type Own = Partial<Record<Axis, number>>;
const need = (id: string, rank = 1) => ({ id, rank });
const ids = (school: School) => `${school}_foundation`;

const foundation = (school: School, name: string, effect: string): SkillNode => ({
  id: ids(school), name, schools: [school], kind: 'foundation', status: 'existing', costs: [1, 1, 2, 2, 3], active: false, icon: 'attribute',
  gates: [1, 4, 8, 15, 25].map(level => ({ level })), short: `+1 ${SCHOOL_AXIS[school]} on court per rank.`, effect,
});
/** Gates of a contextual passive: Lv 6/16/30, own attribute 5/10/15, foundation 1/3/4. */
const passive = (school: School, id: string, name: string, status: Status, icon: IconCategory, short: string, effect: string): SkillNode => ({
  id, name, schools: [school], kind: 'passive', status, costs: [1, 2, 3], active: false, icon, short, effect,
  gates: [[6, 5, 1], [16, 10, 3], [30, 15, 4]].map(([level, raw, core]) => ({
    level: level!, own: { [SCHOOL_AXIS[school]]: raw! } as Own, nodes: [need(ids(school), core!)] })),
});
/** Gates of a signature technique: Lv 5/20/45, own attribute 5/15/20, foundation 1/3/5. */
const signature = (school: School, id: string, name: string, status: Status, technique: NonNullable<SkillNode['technique']>, short: string, effect: string): SkillNode => ({
  id, name, schools: [school], kind: 'technique', status, technique, costs: [1, 2, 3], active: true, icon: 'technique', short, effect,
  gates: [[5, 5, 1], [20, 15, 3], [45, 20, 5]].map(([level, raw, core]) => ({
    level: level!, own: { [SCHOOL_AXIS[school]]: raw! } as Own, nodes: [need(ids(school), core!)] })),
});
/** An advanced version of a signature: Lv 30, own attribute 15, signature rank 2. The two versions exclude each other. */
const variant = (school: School, id: string, name: string, of: string, technique: NonNullable<SkillNode['technique']>, other: string,
  icon: IconCategory, short: string, effect: string): SkillNode => ({
  id, name, schools: [school], kind: 'variant', status: 'test', technique, costs: [3], active: false, exclusiveWith: other, icon, short, effect,
  gates: [{ level: 30, own: { [SCHOOL_AXIS[school]]: 15 } as Own, nodes: [need(of, 2)] }],
});
/** Gates of a capstone: Lv 60, own attribute 20, foundation 5, signature 3, one passive 2. */
const capstone = (school: School, id: string, name: string, signatureId: string, passiveId: string, active: boolean, short: string, effect: string): SkillNode => ({
  id, name, schools: [school], kind: 'capstone', status: 'proposal', costs: [3], active, icon: active ? 'technique' : 'movement', short, effect,
  gates: [{ level: 60, own: { [SCHOOL_AXIS[school]]: 20 } as Own, nodes: [need(ids(school), 5), need(signatureId, 3), need(passiveId, 2)] }],
});
/** Gates of a hybrid: Lv 12/30/55, own attribute 5/10/15 in both schools, both foundations 2/3/5, plus the named nodes. */
const hybrid = (pair: readonly [School, School], id: string, name: string, status: Status, named: readonly string[], active: boolean,
  icon: IconCategory, short: string, effect: string, technique?: NonNullable<SkillNode['technique']>): SkillNode => ({
  id, name, schools: pair, kind: 'hybrid', status, costs: [1, 2, 3], active, icon, short, effect, ...(technique ? { technique } : {}),
  gates: [[12, 5, 2], [30, 10, 3], [55, 15, 5]].map(([level, raw, core], i) => ({
    level: level!, own: Object.fromEntries(pair.map(s => [SCHOOL_AXIS[s], raw!])) as Own,
    nodes: [...pair.map(s => need(ids(s), core!)), ...(i === 0 ? named.map(n => need(n)) : [])] })),
});

export const NODES: readonly SkillNode[] = [
  foundation('fire', 'Power Foundation', 'The existing Power skill rank: harder shots and faster smashes.'),
  passive('fire', 'fire_clean_transfer', 'Clean Transfer', 'test', 'accuracy', 'Prepared smashes miss less.',
    'Prepared smash, not fully stretched: +1/2/3 shot skill and 7/13/20% less landing scatter.'),
  passive('fire', 'fire_heavy_contact', 'Heavy Contact', 'test', 'pace', 'Comfortable bandejas and drives fly faster.',
    'Comfortable bandeja, smash or drive: flight 5/10/15% flatter, so faster, where the net and the speed limit allow (most on the bandeja). Energy follows the real pace.'),
  signature('fire', 'fire_flat_drive', 'Flat Drive', 'existing', 'flat_drive', 'A low fast drive into open space.',
    'The existing Flat Drive: a legal low fast ground stroke when a corner is open. Higher ranks accept harder balls.'),
  variant('fire', 'fire_deep_pressure', 'Deep Pressure', 'fire_flat_drive', 'flat_drive', 'fire_efficient_drive', 'pace',
    'More pressure for the same energy, harder to land.', 'The rivals read a landed Flat Drive 4 ticks later (9 to 13). Same flight and energy; -1.5 shot skill on it.'),
  variant('fire', 'fire_efficient_drive', 'Efficient Drive', 'fire_flat_drive', 'flat_drive', 'fire_deep_pressure', 'energy',
    'The same drive for less energy.', 'Flat Drive has the same flight and costs 30% less contact energy.'),
  capstone('fire', 'fire_vibora', 'Vibora Whip', 'fire_flat_drive', 'fire_clean_transfer', true, 'A sliced overhead that stays low off the glass.',
    'Not built: needs spin and bounce height in the ball model.'),

  foundation('air', 'Agility Foundation', 'The existing Agility skill rank: faster movement and longer reach.'),
  passive('air', 'air_split_step', 'Early Split-Step', 'proposal', 'movement', 'Quicker first step after the rivals strike.',
    'Not built: first lateral acceleration only, no teleport.'),
  passive('air', 'air_quick_recovery', 'Quick Recovery', 'test', 'movement', 'Back on your feet sooner after front-court shots.',
    'After a volley or bandeja the stroke recovery is 3/5/7 ticks shorter.'),
  signature('air', 'air_net_rush', 'Net Rush', 'existing', 'net_rush', 'Drive deep and take the net.',
    'The existing Net Rush: a deep attacking ball when the rivals are back, then the team follows it in.'),
  variant('air', 'air_first_step', 'First Step', 'air_net_rush', 'net_rush', 'air_light_feet', 'movement',
    'Net Rush from balls further away.', 'Net Rush accepts a ball stretched 10% further.'),
  variant('air', 'air_light_feet', 'Light Feet', 'air_net_rush', 'net_rush', 'air_first_step', 'energy',
    'Net Rush for less energy.', 'Net Rush has the same flight and costs 30% less contact energy.'),
  capstone('air', 'air_net_poach', 'Net Poach Timing', 'air_net_rush', 'air_quick_recovery', false, 'Recover faster after a clean interception.',
    'Not built: recovery after your own legal interception, never taking the partner\'s ball.'),

  foundation('water', 'Control Foundation', 'The existing Control skill rank: less scatter on every shot.'),
  passive('water', 'water_line_discipline', 'Line Discipline', 'test', 'accuracy', 'Cross-court shots stay where you aim them.',
    'Cross-court shots to the side: 7/13/20% less landing scatter. Your aim is never moved.'),
  passive('water', 'water_calm_hands', 'Calm Hands', 'test', 'accuracy', 'Volleys and bandejas miss less.',
    'Volley or bandeja, not fully stretched: +1/2/3 shot skill and 7/13/20% less landing scatter.'),
  signature('water', 'water_soft_angle', 'Soft Angle', 'existing', 'soft_angle', 'A short, low volley wide of the rivals.',
    'The existing Soft Angle: a short cross volley when it makes the reply harder.'),
  variant('water', 'water_fine_touch', 'Fine Touch', 'water_soft_angle', 'soft_angle', 'water_easy_touch', 'accuracy',
    'A surer Soft Angle.', 'Soft Angle: +2 shot skill and 20% less landing scatter. Same energy.'),
  variant('water', 'water_easy_touch', 'Easy Touch', 'water_soft_angle', 'soft_angle', 'water_fine_touch', 'energy',
    'The same Soft Angle for less energy.', 'Soft Angle costs 30% less contact energy.'),
  capstone('water', 'water_chiquita', 'Chiquita Dip', 'water_soft_angle', 'water_calm_hands', true, 'A soft ball dipping at their feet.',
    'Not built: needs its own flight and a rival step-in answer.'),

  foundation('earth', 'Endurance Foundation', 'The existing Endurance rank: every cost of energy is smaller.'),
  passive('earth', 'earth_grounded_stance', 'Grounded Stance', 'test', 'defence', 'Tired and stretched, still steady.',
    'Stretched return with less than 75% energy: +1/2/3 shot skill and 7/13/20% less landing scatter.'),
  passive('earth', 'earth_rally_reserve', 'Rally Reserve', 'test', 'energy', 'Long rallies drain less.',
    'Below 70% energy, running costs 8/14/20% less.'),
  signature('earth', 'earth_reset_lob', 'High Reset Lob', 'existing', 'reset_lob', 'A high safe lob that buys time.',
    'The existing Reset Lob: a stretched back-court groundstroke becomes a high lob that lands closer to the aim.'),
  variant('earth', 'earth_deep_reset', 'Deep Reset', 'earth_reset_lob', 'reset_lob', 'earth_economy_lob', 'defence',
    'A higher reset that is harder to cut off.', 'Reset Lob flies 0.7% longer, so a little higher, to the same target.'),
  variant('earth', 'earth_economy_lob', 'Economy Lob', 'earth_reset_lob', 'reset_lob', 'earth_deep_reset', 'energy',
    'The same lob for less energy.', 'Reset Lob costs 30% less contact energy.'),
  capstone('earth', 'earth_iron_rhythm', 'Iron Rhythm', 'earth_reset_lob', 'earth_grounded_stance', false, 'Steady late in the longest rallies.',
    'Not built: steadier ordinary return after a long exchange, never stacked with Grounded Stance.'),

  hybrid(['fire', 'air'], 'hybrid_overhead_finish', 'Overhead Finish', 'existing', ['fire_flat_drive', 'air_net_rush'], true, 'technique',
    'Turn a set-up high ball into a smash.', 'The existing Overhead Finish: a comfortable bandeja becomes an attacking smash.', 'overhead_finish'),
  hybrid(['air', 'earth'], 'hybrid_court_wall', 'Glass Counter', 'existing', ['air_quick_recovery', 'earth_grounded_stance'], true, 'technique',
    'Attack straight off your own back glass.', 'The existing Glass Counter: a driven counter instead of the high glass return.', 'glass_counter'),
  hybrid(['earth', 'water'], 'hybrid_patient_bandeja', 'Patient Bandeja', 'existing', ['earth_reset_lob', 'water_soft_angle'], true, 'technique',
    'A safer bandeja when you are stretched.', 'The existing Patient Bandeja: a stretched bandeja lands closer to the aim.', 'patient_bandeja'),
  hybrid(['water', 'fire'], 'hybrid_heavy_angle', 'Heavy Angle', 'proposal', ['fire_flat_drive', 'water_soft_angle'], true, 'technique',
    'A fast diagonal that drags them off court.', 'Not built: needs a new shot offer with a narrower safe window.'),
  hybrid(['fire', 'earth'], 'hybrid_sustained_attack', 'Sustained Attack', 'test', ['fire_clean_transfer', 'earth_rally_reserve'], false, 'pace',
    'Keep your pace when you are tired.', 'Below 70% energy, bandejas and drives fly 4/8/12% flatter, so faster, for the same energy.'),
  hybrid(['air', 'water'], 'hybrid_moving_placement', 'Moving Placement', 'test', ['air_quick_recovery', 'water_line_discipline'], false, 'accuracy',
    'Hit on the move without spraying it.', 'Volley or bandeja while moving: 7/13/20% less landing scatter. Your aim is never moved.'),
];

const BY_ID = new Map(NODES.map(n => [n.id, n]));
export const nodeOf = (id: string): SkillNode | undefined => BY_ID.get(id);
export const purchasable = (n: SkillNode) => n.status !== 'proposal';
export const fullCost = (n: SkillNode) => n.costs.reduce((a, b) => a + b, 0);
