import { Trophy } from 'lucide-react';
import { CareerArtImg } from '../duetVisualExcellence/CareerArtImg';
import { DUET_CUP_MEDALS } from '../duetVisualExcellence/careerArt';
import { DELTA_ARENA_EVENTS, type DeltaState } from '../w19/deltaEngine';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { ARENA_NAMES, venueName, type T } from '../waveX2/waveX2Model';
import { unifiedAlphaVisualWorldEnabled, visualWorldClubTrophy } from './visualWorldAssets';

/**
 * Earned Career Highlights Trophy Case.
 * Strictly projects genuinely earned club titles (`state.cleared`) and Arena Cup
 * medals (`state.arenaMedals`) using bespoke pixel-art championship trophies.
 * Renders nothing until at least one title or cup medal is genuinely earned.
 */
export function EarnedTrophyCase({
  state,
  ru,
  t,
  forceEnabled,
}: {
  state: DeltaState;
  ru: boolean;
  t: T;
  forceEnabled?: boolean;
}) {
  if (!(forceEnabled ?? unifiedAlphaVisualWorldEnabled())) return null;
  const earnedClubs = FRONTIERS.slice(0, Math.max(0, Math.min(state.cleared, FRONTIERS.length)));
  const earnedCups = DELTA_ARENA_EVENTS.filter(ev => state.arenaMedals?.includes(ev));
  if (earnedClubs.length === 0 && earnedCups.length === 0) return null;

  const lang = ru ? 'ru' : 'en';
  return (
    <section
      className="x2-card vw-trophy-case"
      data-testid="vw-earned-trophy-case"
      aria-label={t('Earned trophies & medals', 'Завоёванные трофеи и медали')}
    >
      <header className="vw-trophy-case-head">
        <span className="x2-eyebrow">{t('Earned highlights', 'Завоёванные трофеи')}</span>
        <strong className="x2-num">
          {earnedClubs.length}/{FRONTIERS.length} {t('titles', 'титул.')}
          {earnedCups.length > 0 && ` · ${earnedCups.length} ${t('cups', 'куб.')}`}
        </strong>
      </header>
      <div className="vw-trophy-grid">
        {earnedClubs.map(club => {
          const src = visualWorldClubTrophy(club.index);
          return (
            <div key={club.index} className="vw-trophy-tile" data-testid={`vw-trophy-club-${club.index}`}>
              {src ? (
                <CareerArtImg
                  className="vw-trophy-art"
                  src={src}
                  alt={venueName(club.name, ru)}
                  width={56}
                  height={56}
                  decoding="async"
                  fallback={<Trophy size={24} aria-hidden="true" />}
                />
              ) : (
                <Trophy size={24} aria-hidden="true" />
              )}
              <span>{venueName(club.name, ru)}</span>
            </div>
          );
        })}
        {earnedCups.map(ev => (
          <div key={ev} className="vw-trophy-tile is-cup" data-testid={`vw-trophy-cup-${ev}`}>
            <CareerArtImg
              className="vw-trophy-art"
              src={DUET_CUP_MEDALS[ev]}
              alt={ARENA_NAMES[lang][ev]}
              width={48}
              height={48}
              decoding="async"
              fallback={<Trophy size={24} aria-hidden="true" />}
            />
            <span>{ARENA_NAMES[lang][ev]}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
