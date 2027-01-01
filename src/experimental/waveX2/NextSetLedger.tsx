import { kitItems } from '../bplus/kitPoints';
import { rawKitPointsBalance, rawKitPointsV7 } from '../bplus/integerRarityPoolV7';
import { rawKitPointsV6 } from '../bplus/integerRarityPoolV6';
import { claimedMasteryCopies } from '../bplus/manualMerge';
import { careerWorldPage } from '../careerWorld/flag';
import { ordinaryKitBonus } from './gearCompare';
import { ChevronDown } from 'lucide-react';
import type { MatchPlan } from '../../core/match/rallyTrace';
import type { PrimaryAxisId } from '../../core/types';
import { permanentRank, type RpgState } from '../../lib/legacies/progression';
import { MASTERY_ROMAN, masteryLevel, masteryLoadoutBonus } from '../bplus/equipmentMastery';
import { archiveBonus, archiveModel, type ModelId } from '../bplus/archive';
import { outfitStyleLiveBonus } from '../liveSettlement/deltaAdapter';
import { archiveModelName } from '../bplus/archiveLabels';
import type { DeltaState } from '../w19/deltaEngine';
import { DEVELOPMENT_CAP, effortProgress, type EffortCurve } from '../v10c/development';
import { PLAN_LABELS } from './LivingPlans';
import type { T } from './waveX2Model';
import { changesThisSet, type PreparationKind, type PreparationOutcome, type PreparationPreview } from './setPreparation';

const AXES: readonly PrimaryAxisId[] = ['power', 'agility', 'control'];
const AXIS: Record<PrimaryAxisId, [string, string]> = { power: ['Power', 'Сила'], agility: ['Agility', 'Ловкость'], control: ['Control', 'Контроль'] };
const fmt = (n: number) => (Math.round(n * 100) / 100).toFixed(2).replace(/\.?0+$/, '');

type RankSession = Readonly<{ axis: PrimaryAxisId | 'endurance'; remainingMs: number }>;

export type NextSetLedgerRows = Readonly<{
  oneSet: { plan: MatchPlan; side?: 'left' | 'right' };
  base: Record<PrimaryAxisId, number>;
  kit: Record<PrimaryAxisId, number>;
  smoothGear?:number;
  mastery?: Record<PrimaryAxisId,number>;
  outfitStyle?: {agility:number;control:number};
  masteryItems?: readonly { id: ModelId; level: ReturnType<typeof masteryLevel> }[];
  ranks: { power: number; agility: number; control: number; endurance: number } | undefined;
  baseTrainingMaxed: boolean;
  rankSession?: RankSession;
  training?: { kind: 'home' | 'coach'; axis: PrimaryAxisId; remainingMs: number; paused: boolean; adds: number; effort: number; goal: number };
}>;

/** Read-only: what the next ordinary Live set will freeze, grouped by how long each part lasts. */
export function nextSetLedger(state: DeltaState, rpg: RpgState | undefined, plan: MatchPlan, side?: 'left' | 'right',
  curve?: EffortCurve, rankSession?: RankSession, ordinaryMastery=false): NextSetLedgerRows {
  const program = state.development?.home ?? state.development?.coach;
  const kind = state.development?.home ? 'home' : 'coach';
  const archive = state.archive;
  const kitLaw = careerWorldPage() && archive?.rarityOverlapV1 === 1; // The kit row already holds item levels and the outfit.
  const mastered = !kitLaw && ordinaryMastery && archive?.equipmentMastery === 1 && !state.draft &&
    !state.trialPartner && !state.tour?.active && !archive.racketChoiceV1?.selected ? archive : undefined;
  const mastery = mastered ? masteryLoadoutBonus(mastered, mastered.equipped, id => archiveModel(id).bonus) : undefined;
  const activeMastery = mastery && AXES.some(axis => mastery[axis] > 0) ? mastery : undefined;
  const copies = activeMastery && mastered ? claimedMasteryCopies(mastered) : undefined;
  const masteryItems = copies && mastered ? Object.values(mastered.equipped).flatMap(id => {
    const level = masteryLevel(copies.get(id) ?? 0);
    return level > 1 ? [{ id, level }] : [];
  }) : undefined;
  const style=mastered?outfitStyleLiveBonus(mastered):undefined;
  return {
    ...(style&&(style.agility>0||style.control>0)? {outfitStyle:style} : {}),
    ...(activeMastery ? { mastery: activeMastery, masteryItems } : {}),
    oneSet: { plan, ...(side ? { side } : {}) },
    base: { ...state.athlete.axes },
    baseTrainingMaxed: Boolean(state.development && AXES.every(axis => state.athlete.axes[axis] >= DEVELOPMENT_CAP)),
    ...(rankSession ? { rankSession } : {}),
    kit: kitLaw ? ordinaryKitBonus(archive, archive.equipped) : archiveBonus(state.archive?.equipped ?? {}),
    ...((archive?.rarityPoolV1===6||archive?.rarityPoolV1===7)?{smoothGear:(archive.equipmentBalanceV1===1?rawKitPointsBalance:archive.rarityPoolV1===7?rawKitPointsV7:rawKitPointsV6)(kitItems(archive)).endurance}:{}),
    ranks: rpg ? { power: permanentRank(rpg, 'power'), agility: permanentRank(rpg, 'agility'), control: permanentRank(rpg, 'control'),
      endurance: permanentRank(rpg, 'endurance') } : undefined,
    ...(program ? { training: { kind, axis: program.axis as PrimaryAxisId, remainingMs: program.remainingMs, paused: Boolean(program.paused),
      adds: program.effort, ...effortProgress(state, program.axis as PrimaryAxisId, curve) } } : {}),
  };
}

export type SetPreparationProps = Readonly<{
  rival: string;
  choices?: { coach?: PreparationPreview; home?: PreparationPreview };
  outcome?: PreparationOutcome;
  busy?: boolean;
  onPrepare?: (kind: PreparationKind, axis: PrimaryAxisId) => void;
}>;

export function NextSetLedger({ rows, ru, t, prepare, compact = false }: { rows: NextSetLedgerRows; ru: boolean; t: T; prepare?: SetPreparationProps; compact?: boolean }) {
  const l = (pair: [string, string]) => t(pair[0], pair[1]);
  const side = rows.oneSet.side === 'left' ? t('receive left', 'приём слева') : rows.oneSet.side === 'right' ? t('receive right', 'приём справа')
    : t('default side', 'обычная сторона');
  const kit = [...AXES.filter(axis => rows.kit[axis] > 0).map(axis => `${l(AXIS[axis])} +${fmt(rows.kit[axis]*(rows.smoothGear===undefined?1:2))}`),...(rows.smoothGear?[`Endurance +${rows.smoothGear}`]:[])].join(' · ');
  const base = AXES.map(axis => `${l(AXIS[axis])} ${fmt(rows.base[axis])}`).join(' · ');
  const r = rows.ranks;
  const seconds = rows.training ? Math.ceil(rows.training.remainingMs / 1000) : 0;
  const rankSession = rows.rankSession;
  const rankSeconds = rankSession ? Math.ceil(rankSession.remainingMs / 1000) : 0;
  const rankSessionName = rankSession?.axis === 'endurance' ? t('Endurance training', 'Тренировка выносливости')
    : rankSession ? t(`Element training: ${l(AXIS[rankSession.axis])}`, `Тренировка стихии: ${l(AXIS[rankSession.axis])}`) : undefined;
  const canOfferPreparation = !rows.training && !rankSession && !rows.baseTrainingMaxed;
  const prepChangesNow = Boolean(canOfferPreparation && prepare?.choices &&
    [prepare.choices.coach, prepare.choices.home].some(p => p && changesThisSet(p)));
  const planLabel = PLAN_LABELS[ru ? 'ru' : 'en'][rows.oneSet.plan];
  const Surface = compact ? 'details' : 'section';
  return <Surface className={compact ? "x2-inset ad-ledger-drawer" : "x2-inset"} data-testid="next-set-ledger" aria-label={t('What this set uses', 'Что войдёт в этот сет')}>
    {compact && <summary className="ad-ledger-summary" data-testid="next-set-ledger-summary">
      <span>{t('Match breakdown', 'Состав сета')}</span>
      <span className="ad-ledger-chips">
        <span className="ad-ledger-chip">{planLabel}</span>
        {kit && <span className="ad-ledger-chip">{t('Kit active', 'Снаряж.')}</span>}
        {rows.outfitStyle && <span className="ad-ledger-chip is-gold">{t('Outfit', 'Комплект')}</span>}
        {prepChangesNow && <span className="ad-ledger-chip is-gold">{t('Prep ready', 'Есть усиление')}</span>}
        <ChevronDown className="ad-ledger-chevron" size={15} aria-hidden="true" />
      </span>
    </summary>}
    <div className="ad-ledger-body">
    <p className="x2-eyebrow">{t('What this Live set uses', 'Что войдёт в этот сет')}</p>
    <ul className="x2-small x2-num">
      <li data-testid="next-set-one">{t('Only this set: ', 'Только этот сет: ')}{PLAN_LABELS[ru ? 'ru' : 'en'][rows.oneSet.plan]} · {side}</li>
      <li data-testid="next-set-kit">{careerWorldPage() ? t('Worn gear: ', 'Надетая экипировка: ') : t('Base bonuses from worn gear: ', 'Базовые бонусы надетой экипировки: ')}
        {kit || t('no bonuses', 'без бонусов')}{rows.smoothGear===undefined?'':' gear points'}. {t('Active racket tuning is shown separately.', 'Действующая настройка ракетки показана отдельно.')}</li>
      {rows.mastery&&<li data-testid="next-set-mastery">{t('Worn item upgrades for this ordinary Live set: ', 'Улучшения надетых предметов для этого обычного Live: ')}
        {Object.entries(rows.mastery).filter(([,n])=>n>0).map(([axis,n])=>l(AXIS[axis as PrimaryAxisId])+' +'+(n/100).toLocaleString(ru?'ru-RU':'en-US')).join(' · ')}
        {!!rows.masteryItems?.length && <small data-testid="next-set-mastery-items" style={{display:'block'}}>
          {t('Upgraded items worn: ', 'Надетые улучшенные предметы: ')}
          {rows.masteryItems.map(({ id, level }) => `${archiveModelName(t,id,true)} · ${t('Level', 'Уровень')} ${t(String(level), MASTERY_ROMAN[level - 1]!)}`).join('; ')}
        </small>}
      </li>}
      {rows.outfitStyle&&<li data-testid="next-set-outfit-style">
        {t('Worn outfit for this ordinary Live set: ', 'Бонус полного комплекта в этом обычном Live: ')}
        {Object.entries(rows.outfitStyle).filter(([,n])=>n>0).map(([axis,n])=>l(AXIS[axis as PrimaryAxisId])+' +'+n.toLocaleString(ru?'ru-RU':'en-US')).join(' · ')}
      </li>}
      <li data-testid="next-set-base">{t('Base attributes, permanent: ', 'Базовые характеристики, навсегда: ')}{base}</li>
      {r && <li data-testid="next-set-ranks">{t('Development ranks, permanent: ', 'Ранги развития, навсегда: ')}
        {t(`Power ${r.power} · Agility ${r.agility} · Control ${r.control} · Endurance ${r.endurance}`,
          `Сила ${r.power} · Ловкость ${r.agility} · Контроль ${r.control} · Выносливость ${r.endurance}`)}</li>}
      {prepare?.outcome && prepare.outcome.phase !== 'running' && <SetPreparationOutcome outcome={prepare.outcome} t={t} />}
      <li data-testid="next-set-training">{rankSession
        ? t(`${rankSessionName} · ${rankSeconds}s left. Unfinished training adds nothing to this set. The session pauses during play; on completion it earns effort toward a permanent development rank.`,
          `${rankSessionName} · осталось ${rankSeconds} с. Незавершённая тренировка не даёт бонуса в этом сете. Во время игры занятие на паузе; по завершении усилия пойдут к постоянному рангу развития.`)
        : rows.training
        ? t(`${rows.training.kind === 'coach' ? 'Coach session' : 'Home drill'} for ${l(AXIS[rows.training.axis])}: ${rows.training.paused ? 'paused' : `${seconds}s left`}, then +${rows.training.adds} effort (now ${rows.training.effort}/${rows.training.goal}). The base point rises only when effort reaches the goal. Training pauses during a set, so only a rise before you start counts here.`,
          `${rows.training.kind === 'coach' ? 'Занятие с тренером' : 'Домашняя тренировка'}: ${l(AXIS[rows.training.axis])}, ${rows.training.paused ? 'на паузе' : `осталось ${seconds} с`}, затем +${rows.training.adds} усилия (сейчас ${rows.training.effort}/${rows.training.goal}). Базовое очко растёт, только когда усилие достигнет цели. Во время сета тренировка стоит на паузе, поэтому здесь учтётся только рост до начала.`)
        : rows.baseTrainingMaxed
          ? t('Base attributes are at their training limit. Your completed development ranks are listed above.',
            'Базовые характеристики достигли предела тренировок. Полученные ранги развития показаны выше.')
          : prepare?.choices && (prepare.choices.coach || prepare.choices.home)
          ? [prepare.choices.coach, prepare.choices.home].some(p => p && changesThisSet(p))
            ? t(`Before you play ${prepare.rival}: play now, or prepare first. Play stays available; unfinished training is not included.`,
              `Перед сетом против ${prepare.rival}: играйте сразу или сначала подготовьтесь. Игра доступна всегда; незавершённая тренировка не учитывается.`)
            : t(`Before you play ${prepare.rival}: neither preparation below changes this set, so playing now loses nothing. Training still builds toward later points.`,
              `Перед сетом против ${prepare.rival}: ни одна подготовка ниже не меняет этот сет, так что можно играть сразу. Тренировка всё равно копит усилие на будущие очки.`)
          : t('No training running. A free Home drill adds effort toward the next permanent base point.',
            'Тренировка не идёт. Бесплатная домашняя тренировка добавляет усилие к следующему постоянному базовому очку.')}</li>
    </ul>
    {canOfferPreparation && prepare?.choices && <ul className="x2-small x2-num" data-testid="next-set-prepare">
      {([prepare.choices.coach, prepare.choices.home].filter(Boolean) as PreparationPreview[]).map(p => {
        const name = l(AXIS[p.axis]);
        const how = p.kind === 'coach'
          ? p.appointments === 1
            ? t(`Coach session · ${name} · ${p.durationMs / 1000} s · uses your last appointment (it recharges over time)`,
              `Занятие с тренером · ${name} · ${p.durationMs / 1000} с · последняя запись (восстанавливается со временем)`)
            : t(`Coach session · ${name} · ${p.durationMs / 1000} s · uses 1 of ${p.appointments} appointments`,
              `Занятие с тренером · ${name} · ${p.durationMs / 1000} с · тратит 1 из ${p.appointments} записей`)
          : t(`Free Home drill · ${name} · ${p.durationMs / 1000} s`, `Бесплатная домашняя тренировка · ${name} · ${p.durationMs / 1000} с`);
        const effect = changesThisSet(p)
          ? t(`${name} ${p.from} → ${p.to} for this set and every later one.`, `${name} ${p.from} → ${p.to} в этом сете и во всех следующих.`)
          : t(`Effort ${p.effortAfter}/${p.goal}. No change for this set; it pays off when effort reaches the goal.`,
            `Усилие ${p.effortAfter}/${p.goal}. В этом сете без изменений; окупится, когда усилие достигнет цели.`);
        const label = p.kind === 'coach' ? t(`Coach ${name} first`, `Сначала тренер: ${name}`) : t(`Home drill ${name} first`, `Сначала дома: ${name}`);
        return <li key={p.kind} data-testid={`next-set-prepare-${p.kind}`} data-changes={changesThisSet(p) ? 'this-set' : 'later'}>
          {how}. {effect}{' '}
          {prepare.onPrepare && <button type="button" className="x2-btn is-small is-quiet" style={{ minHeight: 44 }} disabled={prepare.busy}
            data-testid={`next-set-prepare-${p.kind}-start`} onClick={() => prepare.onPrepare?.(p.kind, p.axis)}>{label}</button>}
        </li>;
      })}
    </ul>}
    </div>
  </Surface>;
}

function SetPreparationOutcome({ outcome, t }: { outcome: Exclude<PreparationOutcome, { phase: 'running' }>; t: T }) {
  const name = t(AXIS[outcome.mark.axis][0], AXIS[outcome.mark.axis][1]);
  const raised = outcome.base > outcome.mark.from;
  if (outcome.phase === 'ready') return <li data-testid="next-set-prepared" data-changes={raised ? 'this-set' : 'later'}>
    {raised ? t(`Current base: ${name} ${fmt(outcome.base)} (was ${outcome.mark.from} when you chose preparation). This set will use it.`,
      `Текущая база: ${name} ${fmt(outcome.base)} (при выборе подготовки — ${outcome.mark.from}). Этот сет её учтёт.`)
      : t(`${name} is still ${fmt(outcome.base)} for this set. Saved effort counts toward a later point.`,
        `${name} остаётся ${fmt(outcome.base)} в этом сете. Сохранённое усилие пойдёт на следующее очко.`)}
  </li>;
  return <li data-testid="next-set-last-prepared" data-changes={raised ? 'this-set' : 'later'}>
    {t(`Last set vs ${outcome.rival}: ${outcome.won ? 'won' : 'lost'} ${outcome.score}. It used ${name} ${fmt(outcome.base)}`,
      `Прошлый сет против ${outcome.rival}: ${outcome.won ? 'победа' : 'поражение'} ${outcome.score}. В нём: ${name} ${fmt(outcome.base)}`)}
    {raised ? t(` (was ${outcome.mark.from} when you chose preparation). The score alone does not show what decided the set.`,
      ` (при выборе подготовки — ${outcome.mark.from}). Один счёт не доказывает, что решило сет.`)
      : t(`, unchanged since you chose preparation.`, `, без изменения с момента выбора подготовки.`)}
  </li>;
}
