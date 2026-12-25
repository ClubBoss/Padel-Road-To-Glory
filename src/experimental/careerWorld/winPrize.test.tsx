import { renderToStaticMarkup } from 'react-dom/server';
import { beforeAll, expect, it } from 'vitest';
import { playCareer } from '../../../scripts/economy-pilot/playable';
import { BASE_SEED } from '../../../scripts/economy-pilot/trace';
import type { IncSave } from '../incrementalV02/extension';
import { canPlayChampion, cancelDeltaTour, DELTA_ARENA_EVENTS, DELTA_PLANS, lockDeltaTactic, prepareDeltaMatch, settleDeltaMatch, winPrize, type DeltaArenaEvent, type DeltaState } from '../w19/deltaEngine';
import { cancelHomeProgram } from '../v10c/development';
import { WinPrize } from './WinPrize';

const states: DeltaState[] = [], every = Array.from({ length: 90 }, (_, i) => i + 1);
beforeAll(async () => {
  await playCareer(BASE_SEED, 'returning', 'rpg3', 90, 'mixed', s => { states.push(cancelHomeProgram((s as IncSave).delta)); }, every, .6, 'collector', undefined, false, 2, true, false, { reputation: true, world: true, unified: true });
}, 60_000);

it('promises exactly the money and the item that a win then pays', () => {
  const seen = { career: 0, repeat: 0, gear: 0, cup: 0 };
  for (const played of states) for (const plan of DELTA_PLANS) {
    // A running tour allows a cup one plan only; without it any plan can be compared.
    const d = cancelDeltaTour(played), late = d.cleared === 4;
    const tries: (readonly [boolean, DeltaArenaEvent?])[] = [[false], ...(canPlayChampion(d) ? late ? DELTA_ARENA_EVENTS.map(e => [true, e] as const) : [[true] as const] : [])];
    for (const [champion, arenaEvent] of tries) {
      const ready = lockDeltaTactic(prepareDeltaMatch(d, champion, plan, arenaEvent), plan);
      if (!ready.draft) continue;
      const after = settleDeltaMatch(ready, plan);
      if (after.wins !== d.wins + 1 || after.last?.arenaMastered) continue;
      const prize = winPrize(d, { champion, rivalName: ready.draft.rivalName, ...(arenaEvent ? { arenaEvent } : {}) }, plan, 'set')!, cases = after.archive!.cases.length - d.archive!.cases.length;
      if (prize.about) { expect(after.last!.archiveReward).toBe('practice'); seen.repeat++; } else { expect(prize.cents).toBe(after.last!.cashCents); seen.career++; }
      expect(prize.gear).toBe(cases > 0);
      if (prize.gear) seen[arenaEvent ? 'cup' : 'gear']++;
    }
  }
  expect(Object.values(seen).every(n => n > 0), JSON.stringify(seen)).toBe(true);
});

it('shows the money, the item only where there is one, and a quieter sum for a repeat', () => {
  const text = (p: Parameters<typeof WinPrize>[0]['prize']) => renderToStaticMarkup(<WinPrize prize={p} />);
  expect(text({ cents: 16_500, about: false, gear: true })).toContain('aria-label="For a win: $165 and an item"');
  expect(text({ cents: 2_730, about: false, gear: false })).toContain('aria-label="For a win: $27.30"');
  expect(text({ cents: 4_000, about: true, gear: false })).toMatch(/data-about="true".*≈\$40/);
  expect(text(undefined)).toBe('');
});
