import { Compass, Footprints, GitMerge, Mountain, Shield, Sparkles, Star, Target, Zap } from 'lucide-react';
import { useContext, useState, type ReactNode } from 'react';
import { NoirDevelopment } from './noirDevelopmentContext';
import {
  availableSp,
  permanentRank,
  techniqueEquippedV1,
  techniqueLearnedV1,
  type Axis,
  type RpgState,
} from '../../lib/legacies/progression';
import { archiveBonus } from '../bplus/archive';
import {
  TECHNIQUE_ACTIVE_CAP_V1,
  techniqueCatalogue,
  TECHNIQUE_REQUIREMENTS_V1,
  techniqueAdmittedV1,
} from './techniqueRegistryV1';
import { usePremiumVisualPilot } from '../premiumVisualPilot/flag';
import { techniqueStand, useBodyLevels } from '../livingHome/body';
import { ordinaryTechniqueName } from '../talentV03/ordinaryTechniqueCopy';
import type { DeltaState } from '../w19/deltaEngine';
import { gearValue } from '../waveX2/gearCompare';
import type { T } from '../waveX2/waveX2Model';

interface BuildPathSpec {
  readonly id: 'fire' | 'air' | 'water' | 'hybrid';
  readonly axes: readonly Axis[];
  readonly techniques: readonly ('flat_drive' | 'net_rush' | 'soft_angle' | 'overhead_finish' | 'glass_counter')[];
  readonly enName: string;
  readonly ruName: string;
  readonly enStrength: string;
  readonly ruStrength: string;
}

const BUILD_PATHS: readonly BuildPathSpec[] = [
  {
    id: 'fire',
    axes: ['power'],
    techniques: ['flat_drive', 'overhead_finish'],
    enName: 'Power',
    ruName: 'Огонь · Сила',
    enStrength: 'Harder groundstroke pace & flatter drives from the back court.',
    ruStrength: 'Выше скорость ударов и плоские драйвы с задней линии.',
  },
  {
    id: 'air',
    axes: ['agility'],
    techniques: ['net_rush', 'overhead_finish', 'glass_counter'],
    enName: 'Agility',
    ruName: 'Воздух · Ловкость',
    enStrength: 'Faster court coverage, front-corner volleys & hybrid finishes.',
    ruStrength: 'Быстрее движение по корту, удары в передний угол и гибридные приёмы.',
  },
  {
    id: 'water',
    axes: ['control'],
    techniques: ['soft_angle'],
    enName: 'Control',
    ruName: 'Вода · Контроль',
    enStrength: 'Tighter shot placement & shorter diagonal volleys near the net.',
    ruStrength: 'Меньше разброс и более короткие диагональные удары с лёта.',
  },
  {
    id: 'hybrid',
    axes: ['power', 'agility', 'endurance'],
    techniques: ['overhead_finish', 'glass_counter'],
    enName: 'Hybrid · Cross-Branch',
    ruName: 'Гибрид · Межветоч.',
    enStrength: 'Combines two permanent ranks to unlock Overhead Finish or Glass Counter.',
    ruStrength: 'Сочетает два постоянных ранга для Добивания сверху или Контратаки от стекла.',
  },
];

const AXES_META: readonly {
  readonly axis: Axis;
  readonly enName: string;
  readonly ruName: string;
  readonly enRole: string;
  readonly ruRole: string;
}[] = [
  { axis: 'power', enName: 'Power', ruName: 'Сила', enRole: 'Drive', ruRole: 'Скорость' },
  { axis: 'agility', enName: 'Agility', ruName: 'Ловкость', enRole: 'Movement', ruRole: 'Движение' },
  { axis: 'control', enName: 'Control', ruName: 'Контроль', enRole: 'Accuracy', ruRole: 'Точность' },
  { axis: 'endurance', enName: 'Endurance', ruName: 'Выносл.', enRole: 'Stamina', ruRole: 'Стойкость' },
];

function AxisGlyph({ axis, size = 13 }: { axis: Axis; size?: number }) {
  if (axis === 'power') return <Zap size={size} aria-hidden="true" />;
  if (axis === 'agility') return <Footprints size={size} aria-hidden="true" />;
  if (axis === 'control') return <Target size={size} aria-hidden="true" />;
  return <Mountain size={size} aria-hidden="true" />;
}

function RankPips({ rank }: { rank: number }) {
  const count = Math.max(3, rank);
  return <span className="cn-rank-pips" aria-hidden="true">{Array.from({ length: count }, (_, i) => (
    <Star key={i} size={9} fill={i < rank ? 'currentColor' : 'none'} strokeWidth={2.2} data-filled={i < rank || undefined} />
  ))}</span>;
}

export function deriveAthleteArchetype(rpg: RpgState, ru: boolean): { title: string; family: Axis | 'hybrid' | 'balanced' } {
  const ranks = {
    power: permanentRank(rpg, 'power'),
    agility: permanentRank(rpg, 'agility'),
    control: permanentRank(rpg, 'control'),
    endurance: permanentRank(rpg, 'endurance'),
  };
  const total = ranks.power + ranks.agility + ranks.control + ranks.endurance;
  if (total === 0) return { title: ru ? 'Стартовый универсал' : 'All-Court Rookie', family: 'balanced' };
  const hasHybrid =
    (rpg.techniqueProfileV1 === 'ordinary-techniques-v1' &&
      (techniqueEquippedV1(rpg, 'overhead_finish') || techniqueEquippedV1(rpg, 'glass_counter'))) ||
    (ranks.power >= 2 && ranks.agility >= 2) ||
    (ranks.agility >= 2 && ranks.endurance >= 2);
  if (hasHybrid) return { title: ru ? 'Гибридный мастер' : 'Hybrid Specialist', family: 'hybrid' };
  const entries = (Object.entries(ranks) as [Axis, number][]).sort((a, b) => b[1] - a[1]);
  const [topAxis, topVal] = entries[0]!;
  const secondVal = entries[1]![1];
  if (topVal === secondVal) return { title: ru ? 'Сбалансированный игрок' : 'Balanced Contender', family: 'balanced' };
  if (topAxis === 'power') return { title: ru ? 'Силовой нападающий (Огонь)' : 'Power Striker', family: 'power' };
  if (topAxis === 'agility') return { title: ru ? 'Мастер сетки (Воздух)' : 'Net-Rusher', family: 'agility' };
  if (topAxis === 'control') return { title: ru ? 'Тактик точности (Вода)' : 'Placement Tactician', family: 'control' };
  return { title: ru ? 'Стойкий защитник (Земля)' : 'Baseline Anchor', family: 'endurance' };
}

/**
 * Athlete Specialization & Permanent-vs-Gear Clarity Card (Priority 2).
 *
 * Strictly read-only projection of permanent ranks (`permanentRank`), worn gear (`archiveBonus`),
 * and admitted equipped techniques (`techniqueEquippedV1`). Never mixes gear into technique
 * eligibility and never invents unapproved multipliers.
 */
export function AthleteSpecializationCard({
  rpg,
  delta,
  ru,
  t,
  poster = false,
  posterDetails,
}: {
  rpg: RpgState;
  delta: DeltaState;
  poster?: boolean;
  posterDetails?: ReactNode;
  ru: boolean;
  t: T;
}) {
  const visualPilot = usePremiumVisualPilot(), body = useBodyLevels();
  const noir = useContext(NoirDevelopment) && !ru;
  const [compareId, setCompareId] = useState<BuildPathSpec['id'] | undefined>(undefined);
  const archetype = deriveAthleteArchetype(rpg, ru);
  const gear = archiveBonus(delta.archive?.equipped ?? {});
  const free = availableSp(rpg);
  const isV1 = rpg.techniqueProfileV1 === 'ordinary-techniques-v1';

  const activeTechniques = isV1
    ? techniqueCatalogue(rpg).filter(id => techniqueEquippedV1(rpg, id)).map(id => ({
        id,
        name: ordinaryTechniqueName(id, ru),
        tier: techniqueStand(rpg, id, body).tier ?? 1,
      }))
    : [
        ...(rpg.learnedAngle && rpg.activeAngle ? [{ id: 'soft_angle' as const, name: ordinaryTechniqueName('soft_angle', ru), tier: 1 as const }] : []),
        ...(rpg.learnedNetRush && rpg.activeNetRush ? [{ id: 'net_rush' as const, name: ordinaryTechniqueName('net_rush', ru), tier: 1 as const }] : []),
      ];

  const compared = compareId ? BUILD_PATHS.find(p => p.id === compareId) : undefined;

  const comparison = <>
      <div className="am9-compare-bar" role="group" aria-label={t('Compare specializations', 'Сравнить специализации')}>
        {BUILD_PATHS.map(path => (
          <button
            key={path.id}
            type="button"
            className={`am9-compare-chip is-${path.id}`}
            data-testid={`am9-compare-path-${path.id}`}
            aria-pressed={compareId === path.id}
            onClick={() => setCompareId(compareId === path.id ? undefined : path.id)}
          >
            {path.id === 'hybrid' ? <GitMerge size={12} aria-hidden="true" /> : <AxisGlyph axis={path.axes[0]!} size={12} />}
            <span>{ru ? path.ruName.split(' · ')[0] : path.enName.split(' · ')[0]}</span>
          </button>
        ))}
      </div>

      {compared && (
        <div className={`am9-compare-detail is-${compared.id}`} data-testid="am9-compare-detail">
          <strong>{ru ? compared.ruName : compared.enName}</strong>
          <p>{ru ? compared.ruStrength : compared.enStrength}</p>
          <div className="am9-compare-techs">
            {compared.techniques.filter(id => techniqueAdmittedV1(id, rpg)).map(id => {
              const learned = isV1 && techniqueLearnedV1(rpg, id);
              const equipped = isV1 && techniqueEquippedV1(rpg, id);
              const needs = AXES_META.flatMap(axis => {
                const minimum = (TECHNIQUE_REQUIREMENTS_V1[id] as Partial<Record<Axis,number>>)[axis.axis];
                return minimum === undefined ? [] : [ru ? `${axis.ruName} ${minimum}` : `${axis.enName} rank ${minimum}`];
              }).join(' + ');
              return (
                <span key={id} className={`am9-compare-tech${equipped ? ' is-on' : learned ? ' is-learned' : ''}`}>
                  {ordinaryTechniqueName(id, ru)}: {needs}
                  {equipped ? ` · ${t('On', 'Акт.')}` : learned ? ` · ${t('Known', 'Изуч.')}` : ''}
                </span>
              );
            })}
          </div>
        </div>
      )}
  </>;
  const legend = <div className="am9-legend" data-testid="am9-rank-gear-legend">
    <span><i className="is-perm" aria-hidden="true" />{t('Permanent rank (unlocks techniques)', 'Постоянный ранг (открывает приёмы)')}</span>
    <span><i className="is-gear" aria-hidden="true" />{t('Worn item bonuses (do not unlock techniques)', 'Бонусы надетых вещей (не открывают приёмы)')}</span>
  </div>;
  return (
    <section
      className={`am9-spec-card${visualPilot ? ' am9-pv-spec pv-panel' : ''}`}
      data-testid="am9-specialization-card"
      data-noir-spec={noir || undefined}
      data-profile-poster={poster && noir || undefined}
      data-archetype={archetype.family}
      aria-label={t('Athlete specialization', 'Специализация спортсмена')}
    >
      <header className="am9-spec-head">
        <div>
          <span className="am9-spec-kicker">
            <Compass size={12} aria-hidden="true" />
            <span>{poster && noir ? 'Athlete stats' : noir ? 'Playing style · athlete stats' : t('Specialization by permanent ranks', 'Специализация по постоянным рангам')}</span>
          </span>
          {!(poster && noir) && <strong className="am9-spec-title" data-testid="am9-archetype-title">{archetype.title}</strong>}
        </div>
        <span className={`am9-sp-chip${free > 0 ? ' is-ready' : ''}`} data-testid="am9-spec-sp">
          <Sparkles size={11} aria-hidden="true" />
          <strong>{free}</strong>
          <small>{t('SP', 'ОЧК')}</small>
        </span>
      </header>

      {/* Permanent Ranks vs Gear Bonus clear visual distinction */}
      <div className={visualPilot ? 'am9-pv-rank-grid' : 'am9-pillar-list'} data-testid="am9-permanent-vs-gear"
        data-compact-ranks={visualPilot || undefined}>
        {AXES_META.map(meta => {
          const perm = permanentRank(rpg, meta.axis);
          const base = meta.axis === 'endurance' ? 0 : delta.athlete.axes[meta.axis];
          const gearBonus = meta.axis === 'endurance' ? 0 : gear[meta.axis];
          const permPct = Math.min(100, Math.round((perm / 5) * 100));
          const gearPct = gearBonus > 0 ? Math.min(40, Math.max(8, Math.round((gearBonus / 4) * 40))) : 0;
          const totalStat = base + perm;
          return (
            <div key={meta.axis} className={`am9-pillar-row is-${meta.axis}`} data-testid={`am9-pillar-${meta.axis}`}>
              <div className="am9-pillar-label">
                <AxisGlyph axis={meta.axis} size={13} />
                <span>{meta.axis === 'endurance' && visualPilot && ru ? 'Выносливость' : ru ? meta.ruName : meta.enName}</span>
                {(!visualPilot || noir) && <small>{ru ? meta.ruRole : meta.enRole}</small>}
              </div>
              {!visualPilot && <div className="am9-pillar-track" aria-hidden="true">
                <span className="am9-pillar-fill is-perm" style={{ width: `${permPct}%` }} />
                {gearPct > 0 && (
                  <span
                    className="am9-pillar-fill is-gear"
                    style={{ left: `${Math.min(100 - gearPct, permPct)}%`, width: `${gearPct}%` }}
                  />
                )}
              </div>}
              <div className="am9-pillar-nums x2-num">
                <strong title={noir ? t('Total athlete stat (base + permanent rank)', 'Итоговая характеристика') : t('Permanent rank (unlocks techniques)', 'Постоянный ранг (открывает приёмы)')}>
                  {noir ? totalStat : `${t('R', 'Р')}${perm}`}
                </strong>
                {!noir && meta.axis !== 'endurance' && (
                  <span className="am9-pillar-eff">
                    {visualPilot ? gearBonus > 0.01 && <em title={t('Worn item bonus','Бонус экипировки')}>+{gearValue(gearBonus)} {t('gear','экип.')}</em> : <>
                      {gearValue(totalStat)}{gearBonus > 0.01 && <em>+{gearValue(gearBonus)}</em>}
                    </>}
                  </span>
                )}
              </div>
              {noir && (
                <span className="cn-rank-sub" data-testid={`am9-pillar-rank-${meta.axis}`} title={t('Permanent rank (unlocks techniques)', 'Постоянный ранг (открывает приёмы)')}>
                  <span>Rank {perm}</span>
                  <RankPips rank={perm} />
                </span>
              )}
            </div>
          );
        })}
      </div>

      {!visualPilot && legend}

      {/* Active techniques summary */}
      <div className="am9-equipped-strip">
        <span className="am9-equipped-label">
          <Shield size={12} aria-hidden="true" />
          {t('Active techniques', 'Активные приёмы')}{' '}
          <strong className="x2-num">{activeTechniques.length}/{isV1 ? TECHNIQUE_ACTIVE_CAP_V1 : 2}</strong>
        </span>
        {activeTechniques.length > 0 ? (
          <div className="am9-tech-chips">
            {activeTechniques.map(item => (
              <span key={item.id} className={`am9-tech-pill is-${item.id}`}>
                {item.name} · {t('T', 'У')}{item.tier}
              </span>
            ))}
          </div>
        ) : (
          <small className="am9-muted">{t('None equipped yet', 'Пока не оснащены')}</small>
        )}
      </div>

      {/* Interactive specialization comparator */}
      {visualPilot ? <details className="am9-pv-build-detail pv-disclosure">
        <summary>{poster && noir ? 'Build & profile details' : t('Compare builds & ranks','Сравнить сборки и ранги')}</summary>
        {legend}
        {poster && noir && AXES_META.some(meta=>meta.axis!=='endurance'&&gear[meta.axis]>0.01) && <p className="x2-small" data-testid="cn-profile-worn-ranks">Worn gear: {AXES_META.filter(meta=>meta.axis!=='endurance'&&gear[meta.axis]>0.01).map(meta=>{const axis=meta.axis as Exclude<Axis,'endurance'>;return `${meta.enName} +${gearValue(gear[axis])}`;}).join(' · ')}</p>}
        {comparison}
        {poster && noir && posterDetails && <div className="cn-profile-extra-details">{posterDetails}</div>}
      </details> : comparison}
    </section>
  );
}

/**
 * Compact read-only equipped techniques bar for Matchday preparation (Priority 5).
 * Connects the Talent Tree directly to the upcoming ordinary Live set without altering authority.
 */
export function MatchdayTechniqueStrip({
  rpg,
  ru,
  t,
}: {
  rpg?: RpgState;
  ru: boolean;
  t: T;
}) {
  const body = useBodyLevels();
  if (!rpg || rpg.techniqueProfileV1 !== 'ordinary-techniques-v1') return null;
  const active = techniqueCatalogue(rpg).filter(id => techniqueEquippedV1(rpg, id));

  return (
    <div className="am9-matchday-strip" data-testid="am9-matchday-techniques">
      <div className="am9-matchday-strip-copy">
        <span className="am9-matchday-strip-kicker">
          <Sparkles size={12} aria-hidden="true" />
          <span>
            {t('Live techniques', 'Приёмы на Live')} · {active.length}/{TECHNIQUE_ACTIVE_CAP_V1}
          </span>
        </span>
        {active.length > 0 ? (
          <div className="am9-tech-chips">
            {active.map(id => {
              const tier = techniqueStand(rpg, id, body).tier ?? 1;
              return (
                <span key={id} className={`am9-tech-pill is-${id}`}>
                  {ordinaryTechniqueName(id, ru)} · {t('T', 'У')}{tier}
                </span>
              );
            })}
          </div>
        ) : (
          <small className="am9-muted">
            {t('No techniques equipped for this set', 'Приёмы на этот сет не выбраны')}
          </small>
        )}
      </div>
    </div>
  );
}
