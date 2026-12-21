import { describe, expect, it } from 'vitest';
import { careerResultReaction } from './careerResultReaction';

const en = (e: string) => e;
const ru = (_e: string, r: string) => r;

describe('careerResultReaction', () => {
  it('prioritizes earned club title and title-set unlock milestones over generic rival lines', () => {
    const title = careerResultReaction({
      won: true,
      rival: 'Nora & Sam',
      titleClubName: 'Municipal Club',
      t: en,
    });
    expect(title?.kind).toBe('title');
    expect(title?.text).toContain('Municipal Club');

    const unlocked = careerResultReaction({
      won: true,
      rival: 'Mia & Leo',
      titleUnlockedNextRival: 'Nora & Sam',
      t: ru,
    });
    expect(unlocked?.kind).toBe('title-unlocked');
    expect(unlocked?.text).toContain('Nora & Sam');
  });

  it('recognizes first career win and known rival reactions in EN and RU', () => {
    const first = careerResultReaction({
      won: true,
      rival: 'Mia & Leo',
      firstCareerWin: true,
      t: en,
    });
    expect(first?.kind).toBe('first-win');
    expect(first?.text).toContain('Mia & Leo');

    const loss = careerResultReaction({
      won: false,
      rival: 'Nora & Sam',
      t: ru,
    });
    expect(loss?.kind).toBe('rival');
    expect(loss?.text).toContain('стекла');
  });

  it('returns undefined for unknown rivals without inventing lore', () => {
    expect(careerResultReaction({ won: false, rival: 'Unknown Pair', t: en })).toBeUndefined();
    expect(careerResultReaction({ won: false, rival: 'constructor', t: en })).toBeUndefined();
  });
});
