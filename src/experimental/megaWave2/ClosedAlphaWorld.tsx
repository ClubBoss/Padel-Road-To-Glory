import { Trophy } from 'lucide-react';
import { CareerArtImg } from '../duetVisualExcellence/CareerArtImg';
import { duetMatchdayBackdrop } from '../duetVisualExcellence/matchdayArt';
import './closedAlphaWorld.css';
import { DUET_CLUB_EMBLEMS, DUET_CUP_MEDALS } from '../duetVisualExcellence/careerArt';
import { DELTA_ARENA_EVENTS, type DeltaState } from '../w19/deltaEngine';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { ARENA_NAMES, venueName, type T } from '../waveX2/waveX2Model';

export type ClubBiomeId = 'municipal' | 'regional_clay' | 'coastal' | 'champions_arena';

/** Maps frontier stage (0..3+) to a distinct visual world biome token. */
export function clubBiomeForStage(stageIndex: number): ClubBiomeId {
  if (stageIndex <= 0) return 'municipal';
  if (stageIndex === 1) return 'regional_clay';
  if (stageIndex === 2) return 'coastal';
  return 'champions_arena';
}

/**
 * Living-room trophy shelf displaying ONLY earned club emblems and Arena Cup
 * medals. Renders nothing until the player has genuinely earned at least one.
 */
export function RoomTrophyShelf({
  state,
  ru,
  t,
}: {
  state: DeltaState;
  ru: boolean;
  t: T;
}) {
  const clearedClubs = FRONTIERS.slice(0, Math.max(0, Math.min(state.cleared, DUET_CLUB_EMBLEMS.length)));
  const earnedCups = DELTA_ARENA_EVENTS.filter(ev => state.arenaMedals?.includes(ev));
  if (clearedClubs.length === 0 && earnedCups.length === 0) return null;

  const lang = ru ? 'ru' : 'en';
  return (
    <div
      className="mw2-room-trophy-shelf"
      data-testid="mw2-room-trophy-shelf"
      role="group"
      aria-label={t('Earned trophies and medals', 'Завоёванные трофеи и медали')}
    >
      {clearedClubs.map(club => (
        <span
          key={club.index}
          className="mw2-shelf-crest"
          title={venueName(club.name, ru)}
          data-testid={`mw2-shelf-club-${club.index}`}
        >
          <CareerArtImg
            src={DUET_CLUB_EMBLEMS[club.index]!}
            alt={venueName(club.name, ru)}
            width={24}
            height={24}
            decoding="async"
            fallback={<Trophy size={14} />}
          />
        </span>
      ))}
      {earnedCups.map(ev => (
        <span
          key={ev}
          className="mw2-shelf-crest is-cup"
          title={ARENA_NAMES[lang][ev]}
          data-testid={`mw2-shelf-cup-${ev}`}
        >
          <CareerArtImg
            src={DUET_CUP_MEDALS[ev]}
            alt={ARENA_NAMES[lang][ev]}
            width={24}
            height={24}
            decoding="async"
            fallback={<Trophy size={14} />}
          />
        </span>
      ))}
    </div>
  );
}


/** A venue illustration for an already-disclosed journal chapter, not new story evidence. */
export function UnfinishedFinalVenueArt({ chapter }: { chapter: number }) {
  const stage = [0, 0, 1, 2, 3, 3, 3][chapter];
  const src = stage === undefined ? undefined : duetMatchdayBackdrop(stage, true);
  if (!src) return null;
  return <div className="mw2-journal-venue" data-testid="mw2-journal-venue" data-club-biome={clubBiomeForStage(stage)} aria-hidden="true">
    <CareerArtImg src={src} alt="" width={320} height={72} loading="lazy" decoding="async" fallback={null} />
  </div>;
}
