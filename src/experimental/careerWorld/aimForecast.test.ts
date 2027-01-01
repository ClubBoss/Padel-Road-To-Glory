import { describe, expect, it } from 'vitest';
import { newGame, playCareer } from '../../../scripts/economy-pilot/playable';
import { BASE_SEED } from '../../../scripts/economy-pilot/trace';
import type { IncSave } from '../incrementalV02/extension';
import { MemoryAuthority } from '../liveSettlement/authority';
import type { CandidateAction } from '../liveSettlement/candidateCareer';
import { CANDIDATE_SLOT, encodeCandidate } from '../liveSettlement/candidateSave';
import { preparedLiveSetup } from '../liveSettlement/deltaAdapter';
import { LiveMatchRecorder } from '../liveSettlement/record';
import { CONVERGENCE_SCALE } from '../livePractice/sportingSetup';
import type { Build, RehearsalAimRisk } from '../livePractice/simulation';
import { courtHooks } from '../skillWeb/courtHooks';
import { aimSpread } from './aimForecast';

const risk = (more: Partial<RehearsalAimRisk> = {}): RehearsalAimRisk => ({ tick: 1, aim: { x: 0, z: -6 }, lateralHalfSpan: .5, depthHalfSpan: .5, overlapsSideWall: false, overlapsRearWall: false, ...more });

describe('aim forecast', () => {
  it('counts the shot rule and the part of the area beyond the walls', () => {
    expect(aimSpread(risk())).toEqual({ x: .5, z: .5, chance: 1 });
    expect(aimSpread(risk({ miss: .2 })).chance).toBeCloseTo(.8);
    expect([aimSpread(risk({ room: 1.4 })).open, aimSpread(risk({ room: .3 })).open]).toEqual([true, false]);
    expect(aimSpread(risk({ aim: { x: 4.97, z: -6 } })).chance).toBeCloseTo(.5, 1);
    expect(aimSpread(risk({ aim: { x: 4.97, z: -6 }, miss: .2 })).chance).toBeCloseTo(.4, 1);
  });

  it('shows before the stroke exactly the area the stroke gets, and changes nothing by looking', async () => {
    const saves: IncSave[] = [];
    await playCareer(BASE_SEED, 'returning', 'rpg3', 12, 'mixed', s => { saves.push(s); }, [12], .6, 'top', undefined, false, 2, true, false, { reputation: true, projects: true, clips: true, world: true, unified: true });
    const save = saves.at(-1)!, a = new MemoryAuthority(); await a.adopt(CANDIDATE_SLOT, encodeCandidate(save));
    const c = newGame(a, 'rpg3', false, false, 2, true, true, true, true), r = await c.writeSnapshot(await c.open(save.delta.athlete.createdAtMs), { type: 'prepare', args: [false, 'balanced', undefined, false] } as CandidateAction);
    if (r.status !== 'applied') throw new Error(r.status);
    const setup = preparedLiveSetup(r.snapshot.save.delta, r.snapshot.save.rpg)!;
    const play = (look: boolean, web = false) => {
      const set = new LiveMatchRecorder(setup, CONVERGENCE_SCALE), log: string[] = []; let same = 0, forecasts = 0;
      for (let n = 0; n < 12 && !set.finished; n++) {
        const p = set.newPoint();
        // A learned Skill Web gives the hero's build court hooks. They are functions; a web without ranks changes no shot.
        const hooks = web ? courtHooks({}) : undefined, hero = p.athletes[0] as { build: Build };
        if (hooks) hero.build = { ...hero.build, skillTest: hooks };
        let held = 0, seen: RehearsalAimRisk | undefined, events = 0;
        while (!p.result && set.withinBudget(p)) {
          held = p.ball.hitter === 'far' && !p.ready && p.hits > 0 ? held + 1 : 0;
          if (look && held > 15) seen = p.foreseeAim() ?? seen;
          p.step(held > 40 ? { x: .3, z: 0 } : null, held > 14 ? { x: n % 2 ? .8 : -.8, y: -.6 } : null, { held: held > 14 });
          for (; events < p.events.length; events++) { const e = p.events[events]!; if (e.kind !== 'stroke') continue;
            const real = e.actor === 'alex' ? p.lastRehearsalAimRisk() : undefined;
            if (seen && real?.tick === e.tick) { forecasts++; same += Number(JSON.stringify(seen) === JSON.stringify(real)); }
            seen = undefined; }
        }
        if (hooks) expect(hero.build.skillTest).toBe(hooks);
        log.push(JSON.stringify([p.result, p.tick, p.events, p.inputs])); set.complete(p);
      }
      return { log, same, forecasts };
    };
    const watched = play(true);
    expect(watched.forecasts).toBeGreaterThan(5);
    expect(watched.same).toBe(watched.forecasts);
    expect(play(false).log).toEqual(watched.log);
    const webbed = play(true, true);
    expect(webbed.log).toEqual(watched.log);
    expect([webbed.forecasts, webbed.same]).toEqual([watched.forecasts, watched.same]);
  }, 60_000);
});
