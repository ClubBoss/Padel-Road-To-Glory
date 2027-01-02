import { arenaCopy } from '../careerWorld/alphaArenaLabels';
import { Gem, Medal, Trophy } from 'lucide-react';
import { ARCHIVE_GRADES, archiveModel } from '../bplus/archive';
import { CareerArtImg } from '../duetVisualExcellence/CareerArtImg';
import { DUET_CUP_MEDALS } from '../duetVisualExcellence/careerArt';
import { road7ExperienceEnabled } from '../road7Experience/road7Flag';
import { visualWorldClubTrophy } from '../visualWorld/visualWorldAssets';
import { HOME_NAMES, mult } from '../incrementalV02/IncHomePanel';
import { audienceCentsH, configOf, sponsorCentsH, uniqueMilestones, type IncState } from '../incrementalV02/state';
import { famePermille } from '../incrementalV02/economy';
import { formatCashCents } from '../../core/economy/ledger';
import { athleteLevel, type RpgState } from '../../lib/legacies/progression';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { DELTA_ARENA_EVENTS, type DeltaState } from '../w19/deltaEngine';
import { venueName, type T } from './waveX2Model';
import { athleteRank, careerPhase, careerStory, PHASE_COPY } from './careerLegacy';
import { CareerPath } from './CareerPath';
import type { ClubRevisitWin } from '../road8/clubRevisit';
import { CareerAmbitions } from '../collectionMastery/CareerAmbitions';

const CUP = { glass: ['Glass Cup', 'Стеклянный кубок'], overhead: ['Overhead Cup', 'Кубок смэша'], precision: ['Precision Cup', 'Кубок точности'] } as const;
const GRADE = { common: ['Common', 'Обычная'], rare: ['Rare', 'Редкая'], epic: ['Epic', 'Эпическая'], legendary: ['Legendary', 'Легендарная'] } as const;

/** What the shelf shows, from persisted records only: won titles, Arena medals, best owned grade. */
export function trophyShelf(state: DeltaState) {
  const titles = FRONTIERS.map((frontier, i) => ({ id: frontier.id, name: frontier.name, won: i < state.cleared }));
  const medals = DELTA_ARENA_EVENTS.map(event => ({ event, won: Boolean(state.arenaMedals?.includes(event)), mastered: Boolean(state.arenaMastery?.includes(event)) }));
  const grades = (state.archive?.owned ?? []).map(id => ARCHIVE_GRADES.indexOf(archiveModel(id).grade));
  const best = grades.length ? ARCHIVE_GRADES[Math.max(...grades)] : undefined;
  return { titles, medals, best, crowned: state.cleared >= FRONTIERS.length };
}

/**
 * Home trophy shelf for the Unified career: success made visible in the room. Empty places stay visible so
 * the next title reads as a place to fill. Display only.
 */
export function TrophyShelf({ state, rpg, inc, veteranWins, t, ru, mantel = false }: { state: DeltaState; rpg?: RpgState; inc?: IncState; veteranWins?: readonly ClubRevisitWin[]; t: T; ru: boolean; mantel?: boolean }) {
  const { titles, medals, best, crowned } = trophyShelf(state);
  const phase = careerPhase(state, rpg), rank = athleteRank(rpg), story = careerStory(state);
  const l = (pair: readonly [string, string]) => ru ? pair[1] : arenaCopy(pair[0]);
  const won = titles.filter(x => x.won).length;
  const road7 = road7ExperienceEnabled();
  const cell = { display: 'grid', justifyItems: 'center', gap: 2, minWidth: 0, textAlign: 'center' as const };
  return <section className="x2-card" data-testid="trophy-shelf" data-titles={won} data-crowned={crowned || undefined}
    aria-label={t(`Trophy shelf: ${won} of ${titles.length} club titles`, `Полка трофеев: ${won} из ${titles.length} титулов`)}
    style={{ display: 'grid', gap: 8 }}>
    <p className="x2-eyebrow" style={{ margin: 0 }}>
      {crowned ? t(arenaCopy('Trophy shelf · Crown complete'), 'Полка трофеев · Корона собрана') : t(`Trophy shelf · ${won}/${titles.length} titles`, `Полка трофеев · титулов ${won}/${titles.length}`)}
    </p>
    <p style={{ margin: 0, display: 'flex', flexWrap: 'wrap', gap: '2px 10px', alignItems: 'baseline' }} data-testid="trophy-phase" data-phase={phase}>
      <b>{l(PHASE_COPY[phase].name)}</b>
      {rank.current && <small className="x2-small" data-testid="trophy-rank">{l(rank.current.name)}</small>}
    </p>
    {/* Premium Collection B shows these on the Home mantel, so they are not repeated here. */}
    {!mantel && <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gridTemplateColumns: `repeat(${titles.length}, minmax(0, 1fr))`, gap: 6 }}>
      {titles.map((title, idx) => {
        const trophyArt = road7 && title.won ? visualWorldClubTrophy(idx) : undefined;
        return <li key={title.id} data-testid={`trophy-title-${title.id}`} data-won={title.won} style={{ ...cell, opacity: title.won ? 1 : .38 }}
          aria-label={`${venueName(title.name, ru)}: ${title.won ? t('won', 'выигран') : t('not yet won', 'ещё не выигран')}`}>
          {trophyArt ? (
            <CareerArtImg className="r7-shelf-trophy-img" src={trophyArt} alt="" width={34} height={34} decoding="async"
              data-testid={`r7-shelf-trophy-art-${idx}`} fallback={<Trophy size={22} color="var(--x2-gold)" aria-hidden="true" />} />
          ) : (
            <Trophy size={22} color={title.won ? 'var(--x2-gold)' : 'currentColor'} aria-hidden="true" />
          )}
          <small className="x2-small" style={{ lineHeight: 1.15, overflowWrap: 'anywhere' }}>{venueName(title.name, ru)}</small>
        </li>;
      })}
    </ul>}
    {!mantel && (crowned || medals.some(m => m.won)) && <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 6 }}>
      {medals.map(m => <li key={m.event} data-testid={`trophy-medal-${m.event}`} data-won={m.won} style={{ ...cell, opacity: m.won ? 1 : .38 }}>
        {road7 && m.won ? (
          <CareerArtImg className="r7-shelf-trophy-img" src={DUET_CUP_MEDALS[m.event]} alt="" width={30} height={30} decoding="async"
            data-testid={`r7-shelf-medal-art-${m.event}`} fallback={<Medal size={18} color="var(--x2-gold)" aria-hidden="true" />} />
        ) : (
          <Medal size={18} color={m.won ? 'var(--x2-gold)' : 'currentColor'} aria-hidden="true" />
        )}
        <small className="x2-small">{l(CUP[m.event])}{m.mastered ? ' ★' : ''}</small>
      </li>)}
    </ul>}
    <CareerAmbitions state={state} {...(rpg ? { rpg } : {})} t={t} />
    <CareerPath state={state} rpg={rpg} inc={inc} veteranWins={veteranWins} t={t} ru={ru} />
    {/* 3.0 TEST: the Home gym already shows the full reputation panel; do not repeat it here. */}
    {inc && state.archive?.incremental3V1 !== 1 && <p className="x2-small" style={{ margin: 0 }} data-testid="trophy-reputation">
      {t(`Reputation: ${inc.fans} fans · fame ${mult(famePermille(configOf(inc), uniqueMilestones(state)))} · sponsor ${formatCashCents(sponsorCentsH(state))}/h · audience ${formatCashCents(audienceCentsH(inc))}/h`,
        `Репутация: фанатов ${inc.fans} · известность ${mult(famePermille(configOf(inc), uniqueMilestones(state)))} · спонсор ${formatCashCents(sponsorCentsH(state))}/ч · аудитория ${formatCashCents(audienceCentsH(inc))}/ч`)}
      {(inc.reputation?.repeatTitles ?? 0) > 0 && t(` · ${inc.reputation!.repeatTitles} title defences`, ` · защит титула: ${inc.reputation!.repeatTitles}`)}
    </p>}
    {(story.partner || story.toughest || story.best) && <details className="x2-details" data-testid="trophy-story">
      <summary className="x2-small" style={{ minHeight: 44, display: 'flex', alignItems: 'center' }}>{t('Career story', 'История карьеры')}</summary>
      <ul className="x2-small" style={{ margin: 0, paddingLeft: 18, display: 'grid', gap: 2 }}>
        <li>{l(PHASE_COPY[phase].line)}</li>
        {story.partner && <li data-testid="trophy-story-partner">{t(`${story.partner.played} sets with ${story.partner.name}, ${story.partner.wins} won together`, `${story.partner.played} сетов с ${story.partner.name}, вместе выиграно ${story.partner.wins}`)}</li>}
        {story.toughest && <li data-testid="trophy-story-toughest">{t(`Toughest rivalry: ${story.toughest.name}, ${story.toughest.won}–${story.toughest.played - story.toughest.won}`, `Самое трудное соперничество: ${story.toughest.name}, ${story.toughest.won}–${story.toughest.played - story.toughest.won}`)}</li>}
        {story.best && <li data-testid="trophy-story-best">{t(`Best record: ${story.best.name}, ${story.best.won}–${story.best.played - story.best.won}`, `Лучший счёт: ${story.best.name}, ${story.best.won}–${story.best.played - story.best.won}`)}</li>}
      </ul>
    </details>}
    <p className="x2-small" style={{ margin: 0, display: 'flex', flexWrap: 'wrap', gap: '4px 12px' }}>
      {rpg && <span data-testid="trophy-athlete-level">{t(`Athlete Lv ${athleteLevel(rpg)}`, `Атлет ур. ${athleteLevel(rpg)}`)}</span>}
      {inc && <span data-testid="trophy-home">{t(`Home ${inc.tier + 1}/${configOf(inc).maxTiers} · ${HOME_NAMES.en[inc.tier]}`, `Дом ${inc.tier + 1}/${configOf(inc).maxTiers} · ${HOME_NAMES.ru[inc.tier]}`)}</span>}
      {best && <span data-testid="trophy-best-grade" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
        <Gem size={12} aria-hidden="true" />{t(`Best gear: ${GRADE[best][0]}`, `Лучшая вещь: ${GRADE[best][1]}`)}</span>}
    </p>
  </section>;
}
