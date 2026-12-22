import { Award, Shield } from 'lucide-react';
import { athleteLevel, type RpgState } from '../../lib/legacies/progression';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import type { DeltaState } from '../w19/deltaEngine';
import type { AthleteKitColor } from '../waveX2/athleteDisplayName';
import { AthleteKitAccent } from '../waveX2/AthleteKitAccent';
import { venueName, type T } from '../waveX2/waveX2Model';
import { DUET_CLUB_EMBLEMS } from '../duetVisualExcellence/careerArt';
import { CareerArtImg } from '../duetVisualExcellence/CareerArtImg';
import { road7ExperienceEnabled } from './road7Flag';

/**
 * Central-character Hero Identity Ribbon displayed inside the Athlete Showcase Stage
 * (`wx-paperdoll`) strictly in validated Unified profiles.
 * Anchors the player's athlete as the central RPG character with their name,
 * kit color accent, club venue crest, and athlete level—zero new rules or mutations.
 */
export function AthleteShowcasePlate({
  state,
  displayName,
  kitColor,
  rpg,
  ru,
  t,
  forceEnabled,
}: {
  state: DeltaState;
  displayName?: string;
  kitColor?: AthleteKitColor;
  rpg?: RpgState;
  ru: boolean;
  t: T;
  forceEnabled?: boolean;
}) {
  if (!(forceEnabled ?? road7ExperienceEnabled())) return null;

  const stageIdx = Math.min(state.cleared, FRONTIERS.length - 1);
  const club = FRONTIERS[stageIdx];
  const emblem = DUET_CLUB_EMBLEMS[stageIdx];
  const level = rpg ? athleteLevel(rpg) : undefined;
  const name = displayName ?? state.athlete.athleteName;

  return (
    <header className="r7-hero-plate" data-testid="r7-athlete-hero-plate">
      <div className="r7-hero-identity">
        {emblem ? (
          <CareerArtImg
            className="r7-hero-crest"
            src={emblem}
            alt=""
            width={22}
            height={22}
            decoding="async"
            fallback={<Shield size={14} aria-hidden="true" />}
          />
        ) : (
          <Shield size={14} aria-hidden="true" />
        )}
        <div className="r7-hero-copy">
          <strong className="r7-hero-name">{name}</strong>
          {club && (
            <span className="r7-hero-club">
              {state.cleared >= FRONTIERS.length
                ? t('Champions Arena', 'Арена чемпионов')
                : venueName(club.name, ru)}
            </span>
          )}
        </div>
        <AthleteKitAccent color={kitColor} t={t} />
      </div>
      {level !== undefined && (
        <span className="r7-hero-level x2-num" data-testid="r7-athlete-level-pill">
          <Award size={12} aria-hidden="true" />
          {t(`Lv ${level}`, `Ур. ${level}`)}
        </span>
      )}
    </header>
  );
}
