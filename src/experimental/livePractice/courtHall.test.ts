import { expect, it } from 'vitest';
import { computeCourtStageRect } from '../integratedMatch/courtProjection';
import { courtFirstStage, courtHallStage } from './LivePractice';

const base = (w: number, h: number) => courtFirstStage(w, h, computeCourtStageRect(w, h, 'Cplus'));
it('grows only in height, inside the free portrait space, and leaves wide screens alone', () => {
  for (const [w, h] of [[320, 568], [375, 667], [390, 844], [393, 852], [430, 932]] as const) {
    const old = base(w, h), hall = courtHallStage(h, old);
    expect([hall.x, hall.width]).toEqual([old.x, old.width]);
    expect(hall.height).toBeGreaterThanOrEqual(old.height);
    expect(hall.height).toBeLessThanOrEqual(old.height * 1.2 + 1e-9);
    expect(hall.y + hall.height).toBeLessThanOrEqual(h);
  }
  expect(courtHallStage(844, base(390, 844)).height / base(390, 844).height).toBeCloseTo(1.2, 5);
  expect(courtHallStage(800, base(1280, 800))).toEqual(base(1280, 800));
});
