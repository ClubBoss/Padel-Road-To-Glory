import { useRef, useState } from 'react';
import type { MatchPlan } from '../../core/match/rallyTrace';
import type { ArchiveLoadout } from '../bplus/archive';
import type { DeltaState } from '../w19/deltaEngine';
import { kitLean } from './kitFocus';
import type { KitFitting } from './kitFitting';
import { readMatchRecipes, reviewMatchRecipe, saveMatchRecipe, sameRecipe, type MatchRecipe, type RecipeSlot } from './careerBuild';
import { AXIS, type T } from './waveX2Model';

const PLAN: Record<MatchPlan, [string, string]> = {
  balanced: ['Balanced', 'Баланс'], net_pressure: ['Net pressure', 'Давление у сетки'], patient_defense: ['Defend', 'Защита'],
};

/**
 * Two portable match builds (plan, receiving side, owned worn kit) that can be staged against any ordinary
 * Live rival. Saving is a local UI preference. Using a build revalidates it first; a changed kit goes through
 * the existing atomic fitting commit, and plan/side are staged only after that commit succeeds. Nothing
 * starts a match: Play stays the player's own action.
 */
export function MatchBuildsPanel({ state, namespace, plan, side, sideAvailable, disabled, onStage, confirmKit, ru, t }: {
  state: DeltaState;
  namespace: string;
  plan: MatchPlan;
  side?: 'left' | 'right';
  sideAvailable: boolean;
  disabled: boolean;
  onStage: (plan: MatchPlan, side: 'left' | 'right' | undefined) => void;
  confirmKit: (fitting: KitFitting) => Promise<boolean>;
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
  const current: MatchRecipe = { plan, ...(side ? { side } : {}), kit: worn };
  const lang = ru ? 'ru' : 'en';
  const describe = (r: MatchRecipe) => {
    const lean = kitLean(r.kit).lean;
    const kit = !Object.keys(r.kit).length ? t('keeps worn kit', 'комплект без изменений')
      : lean === 'empty' ? t('starter kit', 'стартовый комплект') : lean === 'balanced' ? t('balanced kit', 'сбалансированный комплект')
      : t(`${AXIS.en[lean]} kit`, `комплект · ${AXIS.ru[lean]}`);
    const where = r.side ? (r.side === 'left' ? t('receive left', 'приём слева') : t('receive right', 'приём справа')) : t('default side', 'обычная сторона');
    return `${PLAN[r.plan][ru ? 1 : 0]} · ${where} · ${kit}`;
  };
  const save = (slot: RecipeSlot) => {
    if (disabled || busy.current) return;
    const ok = saveMatchRecipe(namespace, career, slot, current);
    setMessage({ slot, kind: ok ? 'saved' : 'unavailable' });
    setVersion(v => v + 1);
  };
  const use = async (slot: RecipeSlot) => {
    const recipe = recipes[slot];
    if (disabled || busy.current || !recipe) return;
    const review = reviewMatchRecipe(state, recipe, sideAvailable);
    if (review.kind === 'stale') { setMessage({ slot, kind: 'stale' }); return; }
    busy.current = true;
    setSaving(true);
    try {
      if (review.kit === 'review' && !(await confirmKit(review.fitting.fitting))) { setMessage({ slot, kind: 'failed' }); return; }
      onStage(recipe.plan, sideAvailable ? recipe.side : undefined);
      setMessage({ slot, kind: 'used' });
    } catch { setMessage({ slot, kind: 'failed' }); }
    finally { busy.current = false; setSaving(false); }
  };
  return <section className="x2-card" data-testid="wx-match-builds" lang={lang} aria-busy={saving}>
    <p className="x2-eyebrow">{t('Match builds', 'Сборки на матч')}</p>
    <p className="x2-small">{t('Keep two contrasting preparations and use either against any rival. Using one re-checks your owned kit first; no match starts.',
      'Держите две разные подготовки и применяйте любую против любого соперника. Перед применением комплект проверяется; матч не начинается.')}</p>
    <div className="x2-list">
      {(['A', 'B'] as const).map(slot => {
        const recipe = recipes[slot];
        const review = recipe && reviewMatchRecipe(state, recipe, sideAvailable);
        const active = sameRecipe(recipe, current);
        const note = message?.slot === slot ? message.kind : undefined;
        return <div key={slot} className="x2-row" data-testid={`wx-match-build-${slot}`} data-state={!recipe ? 'empty' : review?.kind === 'stale' ? 'stale' : active ? 'active' : 'ready'}
          style={{ display: 'grid', gap: 6 }}>
          <strong>{t(`Build ${slot}`, `Сборка ${slot}`)}{active && <small>{t(' · in use', ' · выбрана')}</small>}</strong>
          <small>{recipe ? describe(recipe) : t('Empty', 'Пусто')}</small>
          {review?.kind === 'stale' && <small>{t('Its kit is no longer owned or wearable. Save the current setup to replace it.',
            'Её комплект больше недоступен. Сохраните текущую подготовку вместо неё.')}</small>}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {recipe && review?.kind === 'ready' && !active && <button type="button" className="x2-btn is-small" style={{ minHeight: 44 }}
              disabled={disabled || saving} data-testid={`wx-match-build-use-${slot}`} onClick={() => void use(slot)}>
              {review.kit === 'review' ? t(`Wear kit and use Build ${slot}`, `Надеть комплект и выбрать ${slot}`) : t(`Use Build ${slot}`, `Выбрать сборку ${slot}`)}</button>}
            {!active && <button type="button" className="x2-btn is-small is-quiet" style={{ minHeight: 44 }}
              disabled={disabled || saving} data-testid={`wx-match-build-save-${slot}`} onClick={() => save(slot)}>
              {recipe ? t(`Replace with current`, 'Заменить текущей') : t(`Save current as ${slot}`, `Сохранить текущую как ${slot}`)}</button>}
          </div>
          {note && <p role="status" className="x2-small">{note === 'saved' ? t('Saved on this device.', 'Сохранено на этом устройстве.')
            : note === 'used' ? t('Plan, side and kit are set. Press Play when ready.', 'План, сторона и комплект выбраны. Нажмите «Играть», когда будете готовы.')
            : note === 'stale' ? t('Not applied: this build no longer fits your current kit or side options.', 'Не применено: сборка больше не подходит к комплекту или стороне.')
            : note === 'failed' ? t('Not applied: the kit could not be saved. Nothing changed.', 'Не применено: комплект не сохранён. Ничего не изменилось.')
            : t('Could not save on this device.', 'Не удалось сохранить на этом устройстве.')}</p>}
        </div>;
      })}
    </div>
  </section>;
}
