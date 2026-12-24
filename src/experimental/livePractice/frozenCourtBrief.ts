import { planWord } from '../careerWorld/planNames';
import { PARTNERS_CATALOG } from '../../content/catalogs/gameCatalog';
import { partnerPortrait } from '../waveX2/PlaytestKit';
import type { LoadedSetup } from './careerSetup';

type T = (en: string, ru: string) => string;

/** Read only the already-loaded court setup. No preferred-side, current
 * Matchday selection, draft inference, or fallback to a practice profile. */
export function frozenCourtBrief(eligible: boolean, loaded: LoadedSetup | null | undefined, t: T) {
  if (!eligible || loaded?.source !== 'career') return;
  const { setup, builds } = loaded;
  if (setup.ruleset !== 'short-set-v1' || setup.version !== 1 || setup.bo3Leg) return;
  let plan: string;
  switch (setup.styles.near) {
    case 'attacking': plan = t('Net pressure', 'У сетки'); break;
    case 'balanced': plan = t('Balanced', 'Баланс'); break;
    case 'defensive': plan = t('Defend', 'Защита'); break;
    default: return;
  }
  plan = planWord(setup.styles.near, t, plan);
  const side = setup.courtSideV1;
  const receiving = side && side === builds.alex?.courtSideV1
    ? side === 'left' ? t('Receive left', 'Приём слева')
      : side === 'right' ? t('Receive right', 'Приём справа') : undefined
    : undefined;
  return [t('Set plan', 'План сета'), plan, receiving].filter(Boolean).join(' · ');
}

/** Keep identity anchored to the pair that actually entered this court. */
export function frozenCourtPartner(eligible: boolean, loaded: LoadedSetup | null | undefined) {
  if (!eligible || loaded?.source !== 'career') return;
  const { setup } = loaded;
  if (setup.ruleset !== 'short-set-v1' || setup.version !== 1 || setup.bo3Leg) return;
  const id = setup.partnerId;
  const actor = setup.athletes[1];
  if (!id || !Object.hasOwn(PARTNERS_CATALOG, id) || actor?.id !== 'partner' ||
      actor.name !== PARTNERS_CATALOG[id]?.name) return;
  return { name: actor.name, src: partnerPortrait(id, true) };
}
