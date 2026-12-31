import { careerWorldPage } from '../careerWorld/flag';
import { PlanCourt } from '../careerWorld/MiniCourt';
import { WORLD_PLAN } from '../careerWorld/planNames';
import { useRef, useState } from 'react';
import type { MatchPlan } from '../../core/match/rallyTrace';
import { techniqueTier, type RpgState } from '../../lib/legacies/progression';
import { archiveBonus,archiveModel, type ArchiveLoadout } from '../bplus/archive';
import { archiveModelName } from '../bplus/archiveLabels';
import { CONTROL_RACKET_V1, POWER_RACKET_V1, isLiveRacketVariantV1, racketVariantDelta } from '../bplus/racketChoiceV1';
import {deltaFrontier,type DeltaState} from '../w19/deltaEngine';
import {d23RivalPolicyForOrdinaryLive} from '../livePractice/d23RivalAdapter';
import {rivalPolicyRallyRead} from './matchupRead';
import { CollectionItemArt } from './CollectionItemIdentity';
import { kitLean } from './kitFocus';
import type { KitFitting } from './kitFitting';
import {
  readMatchRecipes, recipeRacketModel, recipeTechnique, projectMatchRecipe, reviewMatchRecipe, saveMatchRecipe, sameRecipe,
  type MatchRecipe, type RecipeSlot, type SpecializationFluency,
} from './careerBuild';
import { racketDepthCopy } from './racketDepthCopy';
import { displayGearPoints } from './statPointsDisplay';
import { gearValue, ordinaryKitBonus } from './gearCompare';
import { eligibleOrdinaryTechniqueNames } from '../talentV03/ordinaryTechniqueCopy';
import { TECHNIQUE_PROFILE_V1 } from '../athleteMastery9/techniqueRegistryV1';
import { AXIS, type T } from './waveX2Model';

const PLAN: Readonly<Record<MatchPlan, readonly [string, string]>> = careerWorldPage() ? WORLD_PLAN : {
  balanced: ['Balanced', 'Баланс'], net_pressure: ['Net pressure', 'Давление у сетки'], patient_defense: ['Defend', 'Защита'],
};

/**
 * The existing A/B match preparations. Saving stays local. In the full challenger
 * using one goes through a single career review for kit and talent before plan/side
 * can be staged. The historical kit-only action remains unchanged elsewhere.
 */
export function MatchBuildsPanel({ state, namespace, plan, side, sideAvailable, disabled, onStage, confirmKit, rpg, fluency, confirmRecipe, ordinaryComparison, ru, t }: {
  state: DeltaState;
  namespace: string;
  plan: MatchPlan;
  side?: 'left' | 'right';
  sideAvailable: boolean;
  disabled: boolean;
  onStage: (plan: MatchPlan, side: 'left' | 'right' | undefined) => void;
  confirmKit: (fitting: KitFitting) => Promise<boolean>;
  rpg?: RpgState;
  fluency?: SpecializationFluency;
  /** One authorized atomic kit + technique check for ordinary Live challenger. */
  confirmRecipe?: (recipe: MatchRecipe) => Promise<boolean>;
  ordinaryComparison?: Readonly<{rival:string;apply:(recipe:MatchRecipe)=>Promise<boolean>}>;
  ru: boolean;
  t: T;
}) {
  const career = state.athlete.createdAtMs;
  const [version, setVersion] = useState(0);
  const [message, setMessage] = useState<{ slot: RecipeSlot; kind: 'saved' | 'used' | 'stale' | 'failed' | 'unavailable' }>();
  const busy = useRef(false);
  const [saving, setSaving] = useState(false);
  const recipes = readMatchRecipes(namespace, career);
  void version;
  const worn: ArchiveLoadout = { ...(state.archive?.equipped ?? {}) };
  const recipeRpg = confirmRecipe ? rpg : undefined;
  const racketModel = recipeRpg && recipeRacketModel(state, recipeRpg, worn);
  const current: MatchRecipe = { plan, ...(side ? { side } : {}), kit: worn,
    ...(recipeRpg ? {technique:recipeTechnique(recipeRpg)} : {}), ...(racketModel ? {racketModel} : {}) };
  const lang = ru ? 'ru' : 'en';
  const policy = ordinaryComparison && d23RivalPolicyForOrdinaryLive({
    champion:false,rivalName:ordinaryComparison.rival,frontierIndex:deltaFrontier(state).index,
  },true);
  const mastery = state.archive?.equipmentMastery===1;
  const kitTradeoff=(r:MatchRecipe)=>{
    if (!Object.keys(r.kit).length) return;
    const bonus=(kit:ArchiveLoadout)=>mastery?ordinaryKitBonus(state.archive,kit):archiveBonus(kit);
    const before=bonus(worn),after=bonus(r.kit);
    return (['power','agility','control'] as const).flatMap(axis=>{
      const delta=displayGearPoints(after[axis]-before[axis],state.archive);
      return Number(delta) ? [`${AXIS[lang][axis]} ${Number(delta)>0 ? '+' : ''}${delta}`] : [];
    }).join(' · ');
  };
  const describe = (r: MatchRecipe) => {
    const lean = kitLean(r.kit).lean;
    const kit = !Object.keys(r.kit).length ? t('keeps worn kit', 'комплект без изменений')
      : lean === 'empty' ? t('starter kit', 'стартовый комплект') : lean === 'balanced' ? t('balanced kit', 'сбалансированный комплект')
      : t(`${AXIS.en[lean]} kit`, `комплект · ${AXIS.ru[lean]}`);
    const where = r.side ? (r.side === 'left' ? t('receive left', 'приём слева') : t('receive right', 'приём справа')) : t('default side', 'обычная сторона');
    return `${PLAN[r.plan][ru ? 1 : 0]} · ${where} · ${kit}`;
  };
  const details = (r: MatchRecipe) => {
    const tuning = racketDepthCopy(r.racketModel, t);
    const racket = tuning?.name ?? (r.racketModel === CONTROL_RACKET_V1 ? t('Backyard Control','Backyard «Контроль»')
      : r.racketModel === POWER_RACKET_V1 ? t('Backyard Power','Backyard «Сила»')
      : r.kit.racket ? archiveModelName(t,r.kit.racket,true) : undefined);
    const rush = recipeRpg && (r.technique === 'rush' || r.technique === 'both')
      ? `${t('Net Rush','Атака у сетки')} ${techniqueTier(recipeRpg,'rush')}/3` : undefined;
    const angle = recipeRpg && (r.technique === 'angle' || r.technique === 'both')
      ? `${t('Soft Angle','Мягкий угол')} ${techniqueTier(recipeRpg,'angle')}/3` : undefined;
    const bonus = r.kit.racket ? (state.archive?.rarityPoolV1===4||(state.archive?.rarityPoolV1===5||(state.archive?.rarityPoolV1===6||state.archive?.rarityPoolV1===7)))?ordinaryKitBonus(state.archive,{racket:r.kit.racket}):archiveModel(r.kit.racket).bonus : undefined;
    const offset = isLiveRacketVariantV1(r.racketModel,true,true) ? racketVariantDelta(r.racketModel) : undefined;
    const stats = bonus ? (['power','agility','control'] as const)
      .map(axis => (state.archive?.rarityPoolV1===4||(state.archive?.rarityPoolV1===5||(state.archive?.rarityPoolV1===6||state.archive?.rarityPoolV1===7)))?displayGearPoints(bonus[axis],state.archive):gearValue(bonus[axis] + (offset?.[axis] ?? 0) / 100)).join(' / ') : undefined;
    const modern=recipeRpg?.techniqueProfileV1===TECHNIQUE_PROFILE_V1;
    const projected=modern&&projectMatchRecipe(state,recipeRpg,r,sideAvailable,fluency);
    const equipped=projected?eligibleOrdinaryTechniqueNames(projected.rpg,ru):undefined;
    return [racket, stats ? (state.archive?.rarityPoolV1===4||(state.archive?.rarityPoolV1===5||(state.archive?.rarityPoolV1===6||state.archive?.rarityPoolV1===7)))?'Racket gear points P/A/C '+stats:mastery?t(`Base racket P/A/C ${stats}`,`База ракетки С/Л/К ${stats}`):t(`Racket P/A/C ${stats}`,`Ракетка С/Л/К ${stats}`) : undefined,
      modern ? equipped===undefined ? undefined : t('Live techniques: ','Приёмы Live: ')+(equipped.join(' · ')||t('None equipped','Не выбраны')) :
      r.technique === 'none' ? t('Ordinary shots only','Только обычные удары') :
        r.technique === undefined ? t('Keeps current techniques','Приёмы без изменений') : [rush,angle].filter(Boolean).join(' + ')]
      .filter(Boolean).join(' · ');
  };
  const save = (slot: RecipeSlot) => {
    if (disabled || busy.current) return;
    const ok = ((!recipeRpg && !ordinaryComparison) || reviewMatchRecipe(state,current,sideAvailable,recipeRpg,fluency).kind === 'ready') &&
      saveMatchRecipe(namespace, career, slot, current);
    setMessage({ slot, kind: ok ? 'saved' : 'unavailable' });
    setVersion(v => v + 1);
  };
  const use = async (slot: RecipeSlot) => {
    const recipe = recipes[slot];
    if (disabled || busy.current || !recipe) return;
    const review = reviewMatchRecipe(state, recipe, sideAvailable, recipeRpg, fluency);
    if (review.kind === 'stale') { setMessage({ slot, kind: 'stale' }); return; }
    busy.current = true;
    setSaving(true);
    try {
      const saved = ordinaryComparison ? await ordinaryComparison.apply(recipe)
        : recipeRpg && confirmRecipe ? await confirmRecipe(recipe)
        : review.kit === 'current' || await confirmKit(review.fitting.fitting);
      if (!saved) { setMessage({ slot, kind: 'failed' }); return; }
      if (!ordinaryComparison) onStage(recipe.plan, sideAvailable ? recipe.side : undefined);
      setMessage({ slot, kind: 'used' });
    } catch { setMessage({ slot, kind: 'failed' }); }
    finally { busy.current = false; setSaving(false); }
  };
  const outcome = (note: 'saved' | 'used' | 'stale' | 'failed' | 'unavailable') => note === 'saved' ? t('Saved', 'Сохранено') : note === 'used' ? t('Ready to play', 'Готово к игре')
    : note === 'stale' ? t('This kit is no longer yours to wear', 'Этот комплект уже не надеть') : note === 'failed' ? t('Not changed. Try again', 'Не изменилось. Попробуйте ещё раз') : t('Could not save here', 'Здесь не сохранить');
  // Career World: two cards side by side, one tap each. The full review stays behind the same checks.
  if (careerWorldPage()) return <section className="x2-card cw-builds" data-testid="wx-match-builds" lang={lang} aria-busy={saving}>
    <h3 className="x2-h3">{t('My builds', 'Мои сборки')}</h3>
    <div>{(['A', 'B'] as const).map(slot => {
      const recipe = recipes[slot], review = recipe && reviewMatchRecipe(state, recipe, sideAvailable, recipeRpg, fluency), ready = review?.kind === 'ready';
      const active = ready && sameRecipe(recipe, current), trade = recipe && ready && !active ? kitTradeoff(recipe) : undefined, note = message?.slot === slot ? message.kind : undefined;
      return <div key={slot} data-testid={`wx-match-build-${slot}`} data-state={!recipe ? 'empty' : !ready ? 'stale' : active ? 'active' : 'ready'}>
        <strong>{slot}{active && <small>{t(' · on', ' · надета')}</small>}</strong>
        {recipe && <span className="cw-build-plan"><PlanCourt plan={recipe.plan} />{PLAN[recipe.plan][ru ? 1 : 0]}</span>}
        {recipe && <span className="cw-build-kit" aria-hidden="true">{Object.values(recipe.kit).filter(Boolean).map(id => <CollectionItemArt key={id} id={id!} compact />)}</span>}
        {trade && <small className="x2-num">{trade}</small>}
        {recipe && ready && !active && <button type="button" className="x2-btn is-small" disabled={disabled || saving} data-testid={`wx-match-build-use-${slot}`} onClick={() => void use(slot)}>{t('Use', 'Взять')}<span className="cw-sr"> {slot}</span></button>}
        {!active && <button type="button" className="x2-btn is-small is-quiet" disabled={disabled || saving} data-testid={`wx-match-build-save-${slot}`} onClick={() => save(slot)}>{recipe ? t('Replace', 'Заменить') : t('Save', 'Сохранить')}<span className="cw-sr"> {slot}</span></button>}
        {(note || recipe && !ready) && <small role="status" className={active ? 'cw-sr' : undefined}>{outcome(note ?? 'stale')}</small>}
      </div>;
    })}</div></section>;
  return <section className="x2-card" data-testid="wx-match-builds" lang={lang} aria-busy={saving}>
    <p className="x2-eyebrow">{t('Match builds', 'Сборки на матч')}</p>
    <p className="x2-small">{ordinaryComparison
      ? t(`Compare your saved kit and openings for ${ordinaryComparison.rival}. Techniques stay equipped. Each option changes preparation, not your result.`,
          `Сравните свои комплекты и тактики против ${ordinaryComparison.rival}. Приёмы остаются оснащёнными. Выбор меняет подготовку, а не результат.`)
      : recipeRpg
      ? t('Save two preparations for ordinary Live. Using one checks the kit and technique together; the match does not start.',
        'Сохраните две подготовки для обычного Live. Применение проверяет комплект и приём вместе; матч не начинается.')
      : t('Keep two contrasting preparations and use either against any rival. Using one re-checks your owned kit first; no match starts.',
        'Держите две разные подготовки и применяйте любую против любого соперника. Перед применением комплект проверяется; матч не начинается.')}</p>
    <div className="x2-list">
      {(['A', 'B'] as const).map(slot => {
        const recipe = recipes[slot];
        const review = recipe && reviewMatchRecipe(state, recipe, sideAvailable, recipeRpg, fluency);
        const cue=review?.kind==='ready' && policy ? rivalPolicyRallyRead(recipe!.plan,policy,t) : undefined;
        const trade=(ordinaryComparison || (mastery && recipeRpg)) && recipe && review?.kind==='ready' ? kitTradeoff(recipe) : undefined;
        const active = review?.kind === 'ready' && sameRecipe(recipe, current);
        const mayReplace = !active || (recipeRpg && (recipe?.technique === undefined ||
          (racketModel !== undefined && recipe?.racketModel === undefined)));
        const note = message?.slot === slot ? message.kind : undefined;
        return <div key={slot} className="x2-row" data-testid={`wx-match-build-${slot}`} data-state={!recipe ? 'empty' : review?.kind === 'stale' ? 'stale' : active ? 'active' : 'ready'}
          data-technique={recipeRpg ? recipe?.technique : undefined}
          data-racket={recipeRpg ? recipe?.racketModel ?? recipe?.kit.racket : undefined}
          style={{ display: 'grid', gap: 6 }}>
          <strong>{t(`Build ${slot}`, `Сборка ${slot}`)}{active && <small>{t(' · in use', ' · выбрана')}</small>}</strong>
          <small>{recipe ? describe(recipe) : t('Empty', 'Пусто')}</small>
          {recipeRpg && recipe && <small>{details(recipe)}</small>}
          {cue && <small data-testid={`wx-match-build-opening-${slot}`}>{cue}</small>}
          {trade && <small data-testid={`wx-match-build-kit-tradeoff-${slot}`}>
            {mastery ? t(`Ordinary Live kit: ${trade} (upgrades and outfit included).`,
              `Комплект для обычного Live: ${trade} (с Merge и бонусом формы).`) :
              t(`Worn kit difference: ${trade}. Existing tuning follows its own model.`,
              `Разница с надетым комплектом: ${trade}. Настройка относится к своей модели ракетки.`)}
          </small>}
          {review?.kind === 'stale' && <small>{ordinaryComparison && (recipe?.technique !== undefined || recipe?.racketModel !== undefined)
            ? t('This saved build needs its original technique or tuning review. It cannot be applied here.',
                'Для этой сборки нужен исходный допуск к приёму или настройке. Здесь применить её нельзя.')
            : recipeRpg ? t('The saved kit, side or technique cannot be restored here. Replace it with the current setup.',
            'Сохранённые комплект, сторону или приём здесь восстановить нельзя. Замените сборку текущей подготовкой.')
            : t('Its kit is no longer owned or wearable. Save the current setup to replace it.',
              'Её комплект больше недоступен. Сохраните текущую подготовку вместо неё.')}</small>}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {recipe && review?.kind === 'ready' && !active && <button type="button" className="x2-btn is-small" style={{ minHeight: 44 }}
              disabled={disabled || saving} data-testid={`wx-match-build-use-${slot}`} onClick={() => void use(slot)}>
              {!recipeRpg && review.kit === 'review' ? t(`Wear kit and use Build ${slot}`, `Надеть комплект и выбрать ${slot}`) : t(`Use Build ${slot}`, `Выбрать сборку ${slot}`)}</button>}
            {mayReplace && <button type="button" className="x2-btn is-small is-quiet" style={{ minHeight: 44 }}
              disabled={disabled || saving} data-testid={`wx-match-build-save-${slot}`} onClick={() => save(slot)}>
              {recipe ? t(`Replace with current`, 'Заменить текущей') : t(`Save current as ${slot}`, `Сохранить текущую как ${slot}`)}</button>}
          </div>
          {note && <p role="status" className="x2-small">{note === 'saved' ? t('Saved on this device.', 'Сохранено на этом устройстве.')
            : note === 'used' ? recipeRpg ? t('Preparation applied. Press Play when ready.', 'Подготовка применена. Нажмите «Играть», когда будете готовы.')
              : t('Plan, side and kit are set. Press Play when ready.', 'План, сторона и комплект выбраны. Нажмите «Играть», когда будете готовы.')
            : note === 'stale' ? recipeRpg ? t('Not applied: this preparation is no longer available.', 'Не применено: эта подготовка больше недоступна.')
              : t('Not applied: this build no longer fits your current kit or side options.', 'Не применено: сборка больше не подходит к комплекту или стороне.')
            : note === 'failed' ? (recipeRpg || ordinaryComparison) ? t('Preparation was not applied. Reopen and try again.', 'Подготовка не применена. Откройте снова и повторите.')
              : t('Not applied: the kit could not be saved. Nothing changed.', 'Не применено: комплект не сохранён. Ничего не изменилось.')
            : t('Could not save on this device.', 'Не удалось сохранить на этом устройстве.')}</p>}
        </div>;
      })}
    </div>
  </section>;
}
