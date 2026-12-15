// Minimal immutable versioned architecture for the V0.3 four-school talent system.
// Grounded in Atlas §§47.361–364, §47.367, D19, and D31:
// - Four sport-first specialization families (Fire/Power, Air/Agility, Water/Control, Earth/Endurance)
// - Permanent attribute prerequisites (gear bonuses never satisfy prerequisites)
// - Separate talent-point budget (previewed alongside preserved live SP allocation)
// - Once-learned techniques & limited active loadout
// - Strict separation between existing live sporting effects and concept previews (zero invented physics)

import type { Axis } from '../../lib/legacies/progression';

export const TALENT_SCHEMA_VERSION = 1 as const;
export const ACTIVE_LOADOUT_CAP = 3 as const;

export type FamilyId = Axis;
export type TalentTabId = FamilyId | 'hybrid';
export type TalentNodeKind = 'passive' | 'technique' | 'capstone';
export type TalentEffectKind = 'live_working' | 'concept_preview';

export interface LocalizedText {
  readonly en: string;
  readonly ru: string;
}

export interface FamilySpec {
  readonly id: FamilyId;
  readonly element: LocalizedText;
  readonly axisName: LocalizedText;
  readonly shortName: LocalizedText;
  readonly accent: string;
  readonly liveCourtRole: LocalizedText;
}

export interface TalentNodeDef {
  readonly id: string;
  readonly family: FamilyId | 'hybrid';
  readonly tier: 1 | 2 | 3;
  readonly kind: TalentNodeKind;
  readonly effectKind: TalentEffectKind;
  readonly name: LocalizedText;
  readonly shortSummary: LocalizedText;
  readonly detailCopy: LocalizedText;
  /** Permanent attribute minimums required (base + allocated + drill ranks; temporary gear excluded). */
  readonly minPermanent: Readonly<Partial<Record<FamilyId, number>>>;
  /** Parent talent IDs that must already be unlocked/learned before this node. */
  readonly requiresNodes: readonly string[];
  /** Talent point cost in the separate V0.3 budget (0 for the live Soft Angle bridge, which uses live SP rules). */
  readonly talentPointCost: number;
  /** Loadout slot cost when equipped as an active technique (0 for passive nodes). */
  readonly loadoutSlots: 0 | 1;
  /** True when this node binds directly to the live on-court Soft Angle technique. */
  readonly liveBinding?: 'soft_angle';
}

export interface TalentGraphConfigV1 {
  readonly version: typeof TALENT_SCHEMA_VERSION;
  readonly loadoutCap: typeof ACTIVE_LOADOUT_CAP;
  readonly families: readonly FamilySpec[];
  readonly nodes: readonly TalentNodeDef[];
}

export const FAMILY_SPECS: readonly FamilySpec[] = [
  {
    id: 'power',
    element: { en: 'Fire', ru: 'Огонь' },
    axisName: { en: 'Power', ru: 'Сила' },
    shortName: { en: 'PWR', ru: 'СИЛ' },
    accent: '#ff9b79',
    liveCourtRole: {
      en: 'Working now: pace on harder shots.',
      ru: 'Работает сейчас: скорость сильных ударов.',
    },
  },
  {
    id: 'agility',
    element: { en: 'Air', ru: 'Воздух' },
    axisName: { en: 'Agility', ru: 'Ловкость' },
    shortName: { en: 'AGI', ru: 'ЛОВ' },
    accent: '#91eadb',
    liveCourtRole: {
      en: 'Working now: movement and reach.',
      ru: 'Работает сейчас: движение и радиус.',
    },
  },
  {
    id: 'control',
    element: { en: 'Water', ru: 'Вода' },
    axisName: { en: 'Control', ru: 'Контроль' },
    shortName: { en: 'CTR', ru: 'КОН' },
    accent: '#8accff',
    liveCourtRole: {
      en: 'Working now: less shot scatter & Soft Angle access.',
      ru: 'Работает сейчас: меньше разброс и доступ к «Мягкому углу».',
    },
  },
  {
    id: 'endurance',
    element: { en: 'Earth', ru: 'Земля' },
    axisName: { en: 'Endurance', ru: 'Выносливость' },
    shortName: { en: 'END', ru: 'ВЫН' },
    accent: '#efcb8a',
    liveCourtRole: {
      en: 'Working now: may steady demanding returns after sustained movement.',
      ru: 'Работает сейчас: может снизить разброс сложных возвратов после долгого движения.',
    },
  },
] as const;

/**
 * Immutable v1 four-school + hybrid talent graph.
 * ONLY `water_soft_angle` is `live_working` and affects live sets.
 * Every other node is explicitly labeled `concept_preview` with zero invented court physics.
 */
export const TALENT_GRAPH_V1: TalentGraphConfigV1 = {
  version: TALENT_SCHEMA_VERSION,
  loadoutCap: ACTIVE_LOADOUT_CAP,
  families: FAMILY_SPECS,
  nodes: [
    // ---------- WATER / CONTROL ----------
    {
      id: 'water_soft_angle',
      family: 'control',
      tier: 1,
      kind: 'technique',
      effectKind: 'live_working',
      name: { en: 'Soft Angle', ru: 'Мягкий угол' },
      shortSummary: {
        en: 'Prepared short diagonal volley aims closer.',
        ru: 'Подготовленный короткий удар с лёта по диагонали целится ближе.',
      },
      detailCopy: {
        en: 'Live on-court technique. Uses your real progression: finish 1 set and raise permanent Control to learn free, then toggle equip with 1 live point. It can still miss or be returned.',
        ru: 'Рабочий приём на корте. Подключён к реальному прогрессу: завершите 1 сет и поднимите постоянный Контроль, чтобы изучить бесплатно, затем оснащайте за 1 живое очко. Возможны ошибка или ответ соперника.',
      },
      minPermanent: { control: 1 },
      requiresNodes: [],
      talentPointCost: 0,
      loadoutSlots: 1,
      liveBinding: 'soft_angle',
    },
    {
      id: 'water_line_discipline',
      family: 'control',
      tier: 2,
      kind: 'passive',
      effectKind: 'concept_preview',
      name: { en: 'Line Discipline', ru: 'Точность линий' },
      shortSummary: {
        en: 'Concept: steadier cross-court placement windows.',
        ru: 'Концепт: стабильнее окна кросс-ударов.',
      },
      detailCopy: {
        en: 'Future Water passive concept. Shows the unlock path from Soft Angle with permanent Control prerequisites. No court effect yet.',
        ru: 'Концепт пассивки школы Воды. Показывает путь развития от «Мягкого угла» через постоянный Контроль. Пока без эффекта на корте.',
      },
      minPermanent: { control: 6 },
      requiresNodes: ['water_soft_angle'],
      talentPointCost: 1,
      loadoutSlots: 0,
    },
    {
      id: 'water_tempo_chiquita',
      family: 'control',
      tier: 3,
      kind: 'capstone',
      effectKind: 'concept_preview',
      name: { en: 'Chiquita Dip', ru: 'Чикита в ноги' },
      shortSummary: {
        en: 'Concept technique: soft dipping ball below net height.',
        ru: 'Концепт-приём: мягкий опускающийся мяч под сетку.',
      },
      detailCopy: {
        en: 'Future Water specialization technique concept. Once learned, stays known permanently and equips into a limited active loadout slot. No court effect yet.',
        ru: 'Концепт приёма специализации Воды. После изучения остаётся навсегда и занимает слот активного набора. Пока без эффекта на корте.',
      },
      minPermanent: { control: 9 },
      requiresNodes: ['water_line_discipline'],
      talentPointCost: 2,
      loadoutSlots: 1,
    },

    // ---------- FIRE / POWER ----------
    {
      id: 'fire_heavy_contact',
      family: 'power',
      tier: 1,
      kind: 'passive',
      effectKind: 'concept_preview',
      name: { en: 'Clean Transfer', ru: 'Чистый перенос' },
      shortSummary: {
        en: 'Concept: sharper drive setup on chest-high balls.',
        ru: 'Концепт: острее подготовка драйва по высоким мячам.',
      },
      detailCopy: {
        en: 'Future Fire foundation passive. Requires permanent Power (gear bonuses do not count). No court effect yet.',
        ru: 'Концепт базовой пассивки школы Огня. Требует постоянную Силу (бонусы экипировки не учитываются). Пока без эффекта на корте.',
      },
      minPermanent: { power: 4 },
      requiresNodes: [],
      talentPointCost: 1,
      loadoutSlots: 0,
    },
    {
      id: 'fire_bandeja_bite',
      family: 'power',
      tier: 2,
      kind: 'technique',
      effectKind: 'concept_preview',
      name: { en: 'Bandeja Bite', ru: 'Резаная бандеха' },
      shortSummary: {
        en: 'Concept technique: heavy low-skidding overhead pressure.',
        ru: 'Концепт-приём: тяжёлый низкий смэш-контроль сверху.',
      },
      detailCopy: {
        en: 'Future Fire active technique concept. Once learned, stays known across respecs and occupies 1 active loadout slot when equipped. No court effect yet.',
        ru: 'Концепт активного приёма Огня. После изучения не теряется при сбросе и занимает 1 слот активного набора. Пока без эффекта на корте.',
      },
      minPermanent: { power: 6 },
      requiresNodes: ['fire_heavy_contact'],
      talentPointCost: 1,
      loadoutSlots: 1,
    },
    {
      id: 'fire_vibora_finish',
      family: 'power',
      tier: 3,
      kind: 'capstone',
      effectKind: 'concept_preview',
      name: { en: 'Vibora Whip', ru: 'Хлёсткая вибора' },
      shortSummary: {
        en: 'Concept capstone: high-pressure corner finisher.',
        ru: 'Концепт-вершина: силовой перевод в угол.',
      },
      detailCopy: {
        en: 'Future Fire specialization capstone. Deep investment in permanent Power and Fire path. No court effect yet.',
        ru: 'Концепт вершины ветки Огня. Требует глубокой специализации в постоянной Силе. Пока без эффекта на корте.',
      },
      minPermanent: { power: 9 },
      requiresNodes: ['fire_bandeja_bite'],
      talentPointCost: 2,
      loadoutSlots: 1,
    },

    // ---------- AIR / AGILITY ----------
    {
      id: 'air_split_step',
      family: 'agility',
      tier: 1,
      kind: 'passive',
      effectKind: 'concept_preview',
      name: { en: 'Early Split-Step', ru: 'Ранний сплит-степ' },
      shortSummary: {
        en: 'Concept: quicker first read off opponent contact.',
        ru: 'Концепт: быстрее первый шаг после удара соперника.',
      },
      detailCopy: {
        en: 'Future Air foundation passive. Requires permanent Agility (kit excluded). No court effect yet.',
        ru: 'Концепт базовой пассивки Воздуха. Требует постоянную Ловкость (без экипировки). Пока без эффекта на корте.',
      },
      minPermanent: { agility: 4 },
      requiresNodes: [],
      talentPointCost: 1,
      loadoutSlots: 0,
    },
    {
      id: 'air_glass_counter',
      family: 'agility',
      tier: 2,
      kind: 'technique',
      effectKind: 'concept_preview',
      name: { en: 'Boast Counter', ru: 'Контра от стекла' },
      shortSummary: {
        en: 'Concept technique: quick transition after back-glass rescue.',
        ru: 'Концепт-приём: быстрый переход после спасения от стекла.',
      },
      detailCopy: {
        en: 'Future Air active technique concept. Once learned, remains in your library and can be slotted between matches. No court effect yet.',
        ru: 'Концепт активного приёма Воздуха. После изучения остаётся в арсенале и ставится в слот между матчами. Пока без эффекта на корте.',
      },
      minPermanent: { agility: 6 },
      requiresNodes: ['air_split_step'],
      talentPointCost: 1,
      loadoutSlots: 1,
    },
    {
      id: 'air_net_flash',
      family: 'agility',
      tier: 3,
      kind: 'capstone',
      effectKind: 'concept_preview',
      name: { en: 'Net Rush Poach', ru: 'Перехват на выходе' },
      shortSummary: {
        en: 'Concept capstone: aggressive mid-court intercept step.',
        ru: 'Концепт-вершина: резкий перехват в средней зоне.',
      },
      detailCopy: {
        en: 'Future Air specialization capstone. Deep Agility build preview. No court effect yet.',
        ru: 'Концепт вершины школы Воздуха для быстрой специализации. Пока без эффекта на корте.',
      },
      minPermanent: { agility: 9 },
      requiresNodes: ['air_glass_counter'],
      talentPointCost: 2,
      loadoutSlots: 1,
    },

    // ---------- EARTH / ENDURANCE ----------
    {
      id: 'earth_steady_base',
      family: 'endurance',
      tier: 1,
      kind: 'passive',
      effectKind: 'concept_preview',
      name: { en: 'Grounded Stance', ru: 'Устойчивая стойка' },
      shortSummary: {
        en: 'Concept: calm balance under extended lateral chases.',
        ru: 'Концепт: устойчивый баланс в затяжных розыгрышах.',
      },
      detailCopy: {
        en: 'Future Earth foundation passive. Uses your real permanent Earth rank from drills/points. Does not alter current Endurance behavior yet.',
        ru: 'Концепт базовой пассивки Земли. Проверяет реальный постоянный ранг Земли от тренировок/очков. Текущую механику Выносливости не меняет.',
      },
      minPermanent: { endurance: 1 },
      requiresNodes: [],
      talentPointCost: 1,
      loadoutSlots: 0,
    },
    {
      id: 'earth_deep_reset',
      family: 'endurance',
      tier: 2,
      kind: 'technique',
      effectKind: 'concept_preview',
      name: { en: 'High Reset Lob', ru: 'Сброс высокой свечой' },
      shortSummary: {
        en: 'Concept technique: patient defensive lob to reclaim time.',
        ru: 'Концепт-приём: терпеливая защитная свеча для перестройки.',
      },
      detailCopy: {
        en: 'Future Earth active technique concept. Once learned, stays known permanently and uses 1 loadout slot when active. No court effect yet.',
        ru: 'Концепт активного приёма Земли. После изучения остаётся навсегда и занимает 1 слот при оснащении. Пока без эффекта на корте.',
      },
      minPermanent: { endurance: 2 },
      requiresNodes: ['earth_steady_base'],
      talentPointCost: 1,
      loadoutSlots: 1,
    },
    {
      id: 'earth_long_rally',
      family: 'endurance',
      tier: 3,
      kind: 'capstone',
      effectKind: 'concept_preview',
      name: { en: 'Iron Rhythm', ru: 'Железный ритм' },
      shortSummary: {
        en: 'Concept capstone: sustained poise in marathon rallies.',
        ru: 'Концепт-вершина: выдержка в самых длинных розыгрышах.',
      },
      detailCopy: {
        en: 'Future Earth capstone concept. Awaits approved V0.3 Endurance mechanics; zero physics changes in this prototype.',
        ru: 'Концепт вершины Земли. Ждёт утверждения механики Выносливости V0.3; физика в этом прототипе не меняется.',
      },
      minPermanent: { endurance: 3 },
      requiresNodes: ['earth_deep_reset'],
      talentPointCost: 2,
      loadoutSlots: 1,
    },

    // ---------- HYBRID CROSS-SCHOOL BRIDGES ----------
    {
      id: 'hybrid_heavy_angle',
      family: 'hybrid',
      tier: 2,
      kind: 'technique',
      effectKind: 'concept_preview',
      name: { en: 'Heavy Angle · Fire × Water', ru: 'Тяжёлый угол · Огонь × Вода' },
      shortSummary: {
        en: 'Hybrid concept: blends Fire pace with Water angle setup.',
        ru: 'Гибридный концепт: сочетает темп Огня и угол Воды.',
      },
      detailCopy: {
        en: 'Cross-school hybrid technique preview requiring permanent Power + Control and both starter paths. Demonstrates non-class hybrid builds (D19/D31). No court effect yet.',
        ru: 'Межшкольный гибридный приём: требует постоянные Силу и Контроль и оба базовых узла. Показывает бесклассовые гибриды (D19/D31). Пока без эффекта на корте.',
      },
      minPermanent: { power: 6, control: 6 },
      requiresNodes: ['fire_heavy_contact', 'water_soft_angle'],
      talentPointCost: 1,
      loadoutSlots: 1,
    },
    {
      id: 'hybrid_court_wall',
      family: 'hybrid',
      tier: 2,
      kind: 'technique',
      effectKind: 'concept_preview',
      name: { en: 'Court Wall · Air × Earth', ru: 'Стена корта · Воздух × Земля' },
      shortSummary: {
        en: 'Hybrid concept: pairs Air recovery with Earth poise.',
        ru: 'Гибридный концепт: связывает возврат Воздуха и стойкость Земли.',
      },
      detailCopy: {
        en: 'Cross-school defensive hybrid preview requiring permanent Agility + Endurance and both starter paths. No court effect yet.',
        ru: 'Защитный гибрид Воздуха и Земли: требует постоянные Ловкость и Выносливость и оба базовых узла. Пока без эффекта на корте.',
      },
      minPermanent: { agility: 6, endurance: 2 },
      requiresNodes: ['air_split_step', 'earth_steady_base'],
      talentPointCost: 1,
      loadoutSlots: 1,
    },
  ],
} as const;

export function findTalentNode(id: string, graph: TalentGraphConfigV1 = TALENT_GRAPH_V1): TalentNodeDef | undefined {
  return graph.nodes.find(n => n.id === id);
}

export function familySpecOf(id: FamilyId, graph: TalentGraphConfigV1 = TALENT_GRAPH_V1): FamilySpec {
  return graph.families.find(f => f.id === id)!;
}
