import { describe, expect, it } from 'vitest';
import { createInitialAthleteState } from '../../src/core/engine';
import { simulatePracticeMatch } from '../../src/core/match/practiceMatch';
import { LOCAL_FIXTURES } from '../../src/core/match/localLeague';
import type { MatchPlan } from '../../src/core/match/rallyTrace';

const base = createInitialAthleteState('cafe_runner', 1000);
const builds = [
  { name: 'power', axes: { power: 11, agility: 5, control: 5 }, plan: 'net_pressure' },
  { name: 'agility', axes: { power: 5, agility: 11, control: 5 }, plan: 'patient_defense' },
  { name: 'control', axes: { power: 5, agility: 5, control: 11 }, plan: 'balanced' },
] as const;
describe('Match diversity and coordination', () => {
  it('runs equal-budget builds through a reproducible three-rival matrix', () => {
    const plans: MatchPlan[] = ['balanced', 'net_pressure', 'patient_defense'];
    const table = [];
    for (const build of builds) {
      for (const plan of plans) {
        const rates = [];
        for (const fixture of LOCAL_FIXTURES) {
          let wins = 0;
          let points = 0;
          for (let i = 0; i < 120; i++) {
            const m = simulatePracticeMatch({ ...base, axes: build.axes }, 'matrix:' + i, { name: fixture.rival, axes: fixture.axes }, plan);
            wins += Number(m.winner === 'player_pair');
            points += m.events.filter(e => e.winningPair === 'player_pair').length / m.events.length;
          }
          console.log('MATCH CELL: ' + JSON.stringify({ build: build.name, plan, fixture: fixture.id, wins, points: Math.round(points / 1.2) }));
          expect(wins, build.name + '/' + plan + '/' + fixture.id).toBeGreaterThan(0);
          expect(wins, build.name + '/' + plan + '/' + fixture.id).toBeLessThan(120);
          rates.push(Math.round(wins / 1.2));
          expect(points / 120).toBeGreaterThan(0.25);
          expect(points / 120).toBeLessThan(0.75);
        }
        table.push({ build: build.name, plan, opening: rates[0], glass: rates[1], showcase: rates[2] });
      }
    }
    console.log('MATCH MATRIX: ' + JSON.stringify(table));
    const bestByFixture = ['opening', 'glass', 'showcase'] as const;
    const bestBuilds = new Set<string>();
    for (const key of bestByFixture) {
      const best = Math.max(...table.map(r => r[key] ?? 0));
      for (const row of table.filter(r => r[key] === best)) bestBuilds.add(row.build);
    }
    expect(bestBuilds.size, 'At least two builds should lead distinct matchups').toBeGreaterThan(1);
    for (const build of builds) {
      const rows = table.filter(r => r.build === build.name);
      expect(new Set(rows.map(r => JSON.stringify([r.opening, r.glass, r.showcase]))).size).toBeGreaterThan(1);
    }
  });
  it('better chemistry produces more coverage boosts, and natural split avoids side-gap penalties', () => {
    let weak = 0, strong = 0, gaps = 0;
    for (let i = 0; i < 100; i++) {
      const a = simulatePracticeMatch({ ...base, selectedPartnerId: 'partner_mateo', preferredSide: 'left', partnerChemistry: { partner_mateo: 0 } }, 'team-' + i);
      const b = simulatePracticeMatch({ ...base, selectedPartnerId: 'partner_mateo', preferredSide: 'right', partnerChemistry: { partner_mateo: 100 } }, 'team-' + i);
      const cover = (m: typeof a) => m.events.filter(e => e.coordination && e.coordination.kind !== 'side_gap').length / m.events.length;
      weak += cover(a); strong += cover(b);
      gaps += a.events.filter(e => e.coordination?.kind === 'side_gap').length;
      expect(b.events.some(e => e.coordination?.kind === 'side_gap')).toBe(false);
    }
    expect(strong).toBeGreaterThan(weak);
    expect(gaps).toBeGreaterThan(0);
  });
});
