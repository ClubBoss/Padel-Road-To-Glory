import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PROJECTS } from '../careerReputation/model';
import { visualWorldClubStage } from '../visualWorld/visualWorldAssets';
import { clubLayers, PROJECT_PLACE, projectArt, projectsAt } from './clubs';
import { momentBetween } from './HomeMoment';

describe('clubs that grow', () => {
  it('draws one existing picture for each of the seven funded projects', () => {
    expect(PROJECT_PLACE).toHaveLength(PROJECTS.length);
    PROJECTS.forEach((_, i) => expect(existsSync(`public${projectArt(i + 1)}`)).toBe(true));
    // The first four stand in the club the project names; nothing is drawn twice.
    PROJECTS.slice(0, 4).forEach((p, i) => expect(PROJECT_PLACE[i]).toBe(p.club - 1));
    expect([0, 1, 2, 3].flatMap(c => projectsAt(c, 7)).sort()).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });
  it('changes only the club that was paid for', () => {
    const plain = (c: number) => `url("${visualWorldClubStage(c)}")`;
    for (const c of [0, 1, 2, 3]) expect(clubLayers(c, 0)).toBe(plain(c));
    expect(clubLayers(0, 1)).toBe(`url("${projectArt(1)}"), ${plain(0)}`);
    expect(clubLayers(1, 1)).toBe(plain(1));
    expect(clubLayers(3, 5)).toBe(`url("${projectArt(5)}"), url("${projectArt(4)}"), ${plain(3)}`);
  });
  it('celebrates only a real step up between two saved states', () => {
    const at = { tier: 4, wings: 0, projects: 2 };
    expect(momentBetween(at, at)).toBeUndefined();
    expect(momentBetween(at, { ...at, tier: 3 })).toBeUndefined();
    expect(momentBetween(at, { ...at, tier: 5 })).toEqual({ kind: 'move', tier: 5 });
    expect(momentBetween(at, { ...at, wings: 1 })).toEqual({ kind: 'wing', wing: 1 });
    expect(momentBetween(at, { ...at, projects: 3 })).toEqual({ kind: 'project', number: 3 });
  });
});
