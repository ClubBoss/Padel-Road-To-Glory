import { beforeAll, describe, expect, it } from 'vitest';
import { playCareer } from '../../../scripts/economy-pilot/playable';
import { BASE_SEED } from '../../../scripts/economy-pilot/trace';
import type { IncSave } from '../incrementalV02/extension';
import { DELTA_ARENA_EVENTS, type DeltaState } from '../w19/deltaEngine';
import { careerGoals } from './ambition';
import { arenaStep, winsToGo } from './arenaStep';
import { outcomeWord } from './scouting';

let late: IncSave;
beforeAll(async () => {
  await playCareer(BASE_SEED, 'returning', 'rpg3', 150, 'mixed', s => { late = s; }, [150], .6, 'top', undefined, false, 2, true, false,
    { reputation: true, projects: true, clips: true, world: true, unified: true });
}, 90_000);
const cups = { titles: {}, open: [], league: true } as const;
const at = (extra: Partial<DeltaState>) => ({ ...late.delta, draft: null, tour: { ...late.delta.tour!, active: undefined }, ...extra }) as unknown as DeltaState;
const first = (state: DeltaState) => careerGoals(state, late.rpg, late.inc, undefined, true, cups).goals;

describe('the next set after the last club has one name', () => {
  it('names the first cup without a medal and the wins that open it', () => {
    expect(arenaStep(at({ arenaMedals: ['glass'], localWins: 1 }))).toMatchObject({ event: 'overhead', winsLeft: 1, line: '1 win to the Overhead Cup' });
    expect(arenaStep(at({ arenaMedals: ['glass'], localWins: 0 }))?.line).toBe('2 wins to the Overhead Cup');
    expect(arenaStep(at({ cleared: 2 }))).toBeUndefined();
    expect(winsToGo(1)).toBe('1 win');
  });
  it('leads Career to the Arena cups first and to the World League after the third medal', () => {
    const goals = first(at({ arenaMedals: ['glass'], localWins: 1 }));
    expect(goals[0]).toMatchObject({ route: 'match', have: 1, need: 3, title: ['1 win to the Overhead Cup (1/3)', expect.any(String)] });
    expect(goals.filter(g => g.id.startsWith('arena-'))).toHaveLength(1);
    expect(first(at({ arenaMedals: [...DELTA_ARENA_EVENTS] }))[0]).toMatchObject({ route: 'cup', tier: 'league' });
  });
});
it('never says "match" where every other screen says "set"', () => {
  const t = (en: string) => en;
  expect([outcomeWord(true, 'points3', t), outcomeWord(false, 'games2', t), outcomeWord(true, 'set', t)]).toEqual(['You won', 'You lost', 'Set won']);
});
