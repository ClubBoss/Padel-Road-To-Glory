import { describe, expect, it } from 'vitest';
import {
  resolveVenueAtmosphere,
  serviceBoxCorners,
  venueCourtLabel,
  venueIsIndoor,
} from './venueAtmosphere';
import { COURT_WORLD } from './courtProjection';

describe('venueAtmosphere', () => {
  it('resolves distinct atmosphere palettes for all four career clubs', () => {
    const palettes = [0, 1, 2, 3].map((frontierIndex) => resolveVenueAtmosphere({ frontierIndex }));
    expect(palettes.map((p) => p.id)).toEqual([
      'municipal',
      'regional_clay',
      'coastal',
      'champions_arena',
    ]);
    expect(new Set(palettes.map((p) => p.backdropFill)).size).toBe(4);
    expect(venueIsIndoor({ frontierIndex: 0 })).toBe(true);
    expect(venueIsIndoor({ frontierIndex: 1 })).toBe(false);
    expect(venueIsIndoor({ frontierIndex: 2 })).toBe(false);
    expect(venueIsIndoor({ frontierIndex: 3 })).toBe(true);
  });

  it('adds stadium spotlight and gold net accent for title and arena cup matches without changing club id', () => {
    const base = resolveVenueAtmosphere({ frontierIndex: 1 });
    const title = resolveVenueAtmosphere({ frontierIndex: 1, champion: true });
    const cup = resolveVenueAtmosphere({ frontierIndex: 2, arenaEvent: 'glass' });
    expect(base.spotlightBeams).toBe(false);
    expect(title.id).toBe('regional_clay');
    expect(title.spotlightBeams).toBe(true);
    expect(title.netPostAccent).toBeTruthy();
    expect(cup.id).toBe('coastal');
    expect(cup.spotlightBeams).toBe(true);
  });

  it('distinguishes earned local competition atmosphere without pretending the home club changed', () => {
    const club = {frontierIndex:0};
    const base = resolveVenueAtmosphere(club);
    const events = (['league','open','regional'] as const).map(rankedStage => resolveVenueAtmosphere({...club,rankedStage}));
    expect(events.every(p=>p.id===base.id&&p.indoor===base.indoor)).toBe(true);
    expect(new Set(events.map(p=>p.netPostAccent)).size).toBe(3);
    expect(events.every(p=>p.netPostAccent!==base.netPostAccent)).toBe(true);
    expect(events.every(p=>p.eventPennant!==undefined)).toBe(true);
    expect(base.eventPennant).toBeUndefined();
  });

  it('computes diagonal FIP service box corners on the receiving half for near and far servers', () => {
    const nearDeuce = serviceBoxCorners({ server: 'alex', deuce: true });
    expect(nearDeuce.every((p) => p.x <= 0 && p.x >= -COURT_WORLD.HALF_W)).toBe(true);
    expect(nearDeuce.every((p) => p.z <= 0 && p.z >= -COURT_WORLD.SERVICE_LINE_Z)).toBe(true);

    const nearAd = serviceBoxCorners({ server: 'mateo', deuce: false });
    expect(nearAd.every((p) => p.x >= 0 && p.x <= COURT_WORLD.HALF_W)).toBe(true);
    expect(nearAd.every((p) => p.z <= 0 && p.z >= -COURT_WORLD.SERVICE_LINE_Z)).toBe(true);

    const farDeuce = serviceBoxCorners({ server: 'mia', deuce: true });
    expect(farDeuce.every((p) => p.x <= 0 && p.x >= -COURT_WORLD.HALF_W)).toBe(true);
    expect(farDeuce.every((p) => p.z >= 0 && p.z <= COURT_WORLD.SERVICE_LINE_Z)).toBe(true);

    const farAd = serviceBoxCorners({ server: 'leo', deuce: false });
    expect(farAd.every((p) => p.x >= 0 && p.x <= COURT_WORLD.HALF_W)).toBe(true);
    expect(farAd.every((p) => p.z >= 0 && p.z <= COURT_WORLD.SERVICE_LINE_Z)).toBe(true);
  });

  it('produces localized EN and RU venue labels for ordinary, title, cup, and exhibition courts', () => {
    expect(venueCourtLabel({ frontierIndex: 0 }, 'en')).toBe('Municipal Club');
    expect(venueCourtLabel({ frontierIndex: 1, champion: true }, 'en')).toBe('Regional Clay Circuit · Title');
    expect(venueCourtLabel({ frontierIndex: 2 }, 'en', true)).toBe('Coastal Masters · Exhibition');
    expect(venueCourtLabel({ frontierIndex: 3, arenaEvent: 'overhead' }, 'ru')).toBe('Арена чемпионов · Кубок над головой');
  });
});
