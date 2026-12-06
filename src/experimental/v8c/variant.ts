import { DELTA_SAVE_KEY } from '../w19/deltaStorage';
import { V8A_SAVE_KEY } from '../v8a/progression';
import { lootMode, lootSaveKey, type LootMode } from '../v8b/earnedLoot';

export function careerVariant(search: string) {
  const p = new URLSearchParams(search);
  const candidate = p.get('v8d') === '1';
  const integrated = candidate || p.get('v8c') === '1';
  const guided = integrated ? p.get('guided') !== '0' : p.get('v8a') === '1' && !lootMode(search);
  const requested = p.get('reward');
  const mode: LootMode | undefined = integrated ? requested === 'cash' ? undefined : requested === 'direct' || requested === 'bag' ? requested : 'choice' : lootMode(search);
  const key = integrated ? 'padel_road_to_glory_experiment_' + (candidate ? 'v8d' : 'v8c') + '_v1_' + (guided?'guided':'manual') + '_' + (mode ?? 'cash') : guided ? V8A_SAVE_KEY : mode ? lootSaveKey(mode) : DELTA_SAVE_KEY;
  const languageHref = (russian: boolean) => {
    const q = new URLSearchParams();
    if (integrated) { q.set(candidate ? 'v8d' : 'v8c','1'); if (!guided) q.set('guided','0'); if (mode !== 'choice') q.set('reward', mode ?? 'cash'); }
    else if (guided) q.set('v8a','1');
    else if (mode) q.set('loot', mode);
    if (!russian) q.set('lang','ru');
    return '/delta' + (q.size ? '?' + q.toString() : '');
  };
  return { integrated, guided, mode, key, languageHref };
}
