import { describe, expect, it } from 'vitest';
import { resolveTournamentPortraits, resolveTournamentPennant } from './tournamentIdentity';
import { resolveVenueAtmosphere } from './venueAtmosphere';

const near = { team: 'near' as const, displayName: 'Alex' };
const far = (displayName: string) => ({ team: 'far' as const, displayName });
describe('tournament event identity is derived only from the actual named far pair', () => {
  it('uses the same original named portraits as Matchday, with exact order', () => {
    expect(resolveTournamentPortraits([near, far('Mia'), far('Leo')])).toEqual([
      '/assets/wave-x3/busts/bust-mia-leo-a-192.webp',
      '/assets/wave-x3/busts/bust-mia-leo-b-192.webp',
    ]);
    expect(resolveTournamentPortraits([far('Leo'), far('Mia')])).toEqual([
      '/assets/wave-x3/busts/bust-mia-leo-b-192.webp',
      '/assets/wave-x3/busts/bust-mia-leo-a-192.webp',
    ]);
    expect(resolveTournamentPortraits([far('Bruno'),far('Alba')])).toEqual([
      '/assets/floors-art/bruno.webp','/assets/floors-art/alba.webp',
    ]);
  });
  it('never borrows another athlete portrait for generated, mixed or unknown pairs', () => {
    expect(resolveTournamentPortraits([far('Mia'),{...far('Leo'),generatedCast:{style:'power'}}])).toBeUndefined();
    expect(resolveTournamentPortraits([far('Mia'),far('Sam')])).toBeUndefined();
    expect(resolveTournamentPortraits([far('Mia Jones'),far('Leo')])).toBeUndefined();
    expect(resolveTournamentPortraits([far('Mia')])).toBeUndefined();
  });
  it('gives five real competition stages distinct insignia without changing host geometry or palette identity', () => {
    const stages = ['league','open','regional','national','world'] as const;
    expect(new Set(stages.map(s=>resolveTournamentPennant(s).emblem)).size).toBe(5);
    for (const rankedStage of stages) {
      const venue = resolveVenueAtmosphere({frontierIndex:3,rankedStage});
      expect(venue.id).toBe('champions_arena');
      expect(venue.eventPennant).toEqual(resolveTournamentPennant(rankedStage));
    }
    expect(resolveVenueAtmosphere({frontierIndex:3}).eventPennant).toBeUndefined();
  });
});
