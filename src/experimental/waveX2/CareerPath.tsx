import { arenaCopy } from '../careerWorld/alphaArenaLabels';
import { Check, Medal, Star, Trophy } from 'lucide-react';
import { useMemo } from 'react';
import type { RpgState } from '../../lib/legacies/progression';
import { CareerArtImg } from '../duetVisualExcellence/CareerArtImg';
import { DUET_CUP_MEDALS } from '../duetVisualExcellence/careerArt';
import type { IncState } from '../incrementalV02/state';
import { road7ExperienceEnabled } from '../road7Experience/road7Flag';
import { visualWorldClubTrophy } from '../visualWorld/visualWorldAssets';
import { resolvePartnerPortrait } from '../waveX/waveXAssets';
import { resolveX3PairArt } from '../waveX3/waveX3Assets';
import type { DeltaState } from '../w19/deltaEngine';
import { careerMilestones, careerPath, collectionBook, MILESTONE_CHAPTERS, milestoneChapter, type CareerMilestone } from './careerMilestones';
import type { ClubRevisitWin } from '../road8/clubRevisit';
import type { T } from './waveX2Model';
import './careerPath.css';

function MilestoneArt({ milestone, art }: { milestone: CareerMilestone; art: boolean }) {
  const a = milestone.art, size = 28;
  const icon = a?.kind === 'medal' ? <Medal size={16} color="var(--x2-gold)" aria-hidden="true" />
    : a?.kind === 'trophy' ? <Trophy size={16} color="var(--x2-gold)" aria-hidden="true" /> : <Star size={14} aria-hidden="true" />;
  // A named earned rival uses the exact same original portraits as Matchday.
  // Never substitute an unrelated character for an unresolved pair.
  if (art && a?.kind === 'rival') {
    const pair = resolveX3PairArt(a.name, true, true, true);
    if (pair.kind === 'busts') return <span className="cp-art cp-rival-art" aria-hidden="true" data-milestone-rival={a.name}>
      {[pair.thumbA, pair.thumbB].map((src, i) => <CareerArtImg key={i} src={src} alt="" width={26} height={36} loading="lazy"
        decoding="async" fallback={<span className="cp-rival-fallback">{(i === 0 ? pair.nameA : pair.nameB).charAt(0)}</span>} />)}
    </span>;
  }
  const src = !art || !a || a.kind === 'rival' ? undefined : a.kind === 'trophy' ? visualWorldClubTrophy(a.club) : a.kind === 'medal' ? DUET_CUP_MEDALS[a.event] : resolvePartnerPortrait(a.id);
  return <span className="cp-art" aria-hidden="true">
    {src ? <CareerArtImg src={src} alt="" width={size} height={size} decoding="async" fallback={icon} /> : icon}
  </span>;
}

/**
 * The career as a path: the four existing phases, what the next one needs, and every milestone already earned.
 * Read-only recognition on Home; it grants, unlocks and schedules nothing.
 */
export function CareerPath({ state, rpg, inc, veteranWins, t, ru }: { state: DeltaState; rpg?: RpgState; inc?: IncState; veteranWins?: readonly ClubRevisitWin[]; t: T; ru: boolean }) {
  const path = useMemo(() => careerPath(state, rpg), [state, rpg]);
  const milestones = useMemo(() => careerMilestones(state, rpg, inc, veteranWins), [state, rpg, inc, veteranWins]);
  const book = useMemo(() => collectionBook(state), [state]);
  const chapters = MILESTONE_CHAPTERS.map(chapter => ({ ...chapter, items: milestones.filter(m => milestoneChapter(m.id) === chapter.id) }))
    .filter(chapter => chapter.items.length > 0);
  // A short career keeps one plain list; a long one reads as chapters, each with its count and its proudest line.
  const chaptered = milestones.length > 8 && chapters.length > 1;
  const item = (m: CareerMilestone) => <li key={m.id} data-testid={`milestone-${m.id}`}>
    <MilestoneArt milestone={m} art={art} />
    <span><b>{l(m.title)}</b>{m.detail && <small className="x2-small"> · {l(m.detail)}</small>}</span>
  </li>;
  const l = (pair: readonly [string, string]) => ru ? pair[1] : arenaCopy(pair[0]);
  const art = road7ExperienceEnabled();
  return <div className="cp" data-testid="career-path" data-phase={path.phase}>
    <ol className="cp-stages" aria-label={t('Career path', 'Путь карьеры')}>
      {path.stages.map(stage => <li key={stage.phase} className="cp-stage" data-status={stage.status} data-testid={`career-path-${stage.phase}`}
        aria-current={stage.status === 'current' ? 'step' : undefined}>
        <span className="cp-dot" aria-hidden="true">{stage.status === 'done' ? <Check size={12} /> : null}</span>
        <small>{l(stage.name)}</small>
      </li>)}
    </ol>
    {path.next && <p className="x2-small cp-next" data-testid="career-path-next">{l(path.next)}</p>}
    {milestones.length > 0 && <details className="x2-details" data-testid="career-milestones">
      <summary className="x2-small cp-summary">{t(`Career milestones · ${milestones.length} earned`, `Вехи карьеры · получено: ${milestones.length}`)}</summary>
      {chaptered ? <div className="cp-chapters">
        {chapters.map(chapter => {
          const top = chapter.items.find(m => m.id === 'crown') ?? [...chapter.items].reverse().find(m => m.art && (art || m.art.kind !== 'rival')) ?? chapter.items[chapter.items.length - 1]!;
          const count = chapter.id === 'collection' && book && book.done > 0
            ? t(`${book.done} of ${book.total} sets complete`, `собрано наборов: ${book.done} из ${book.total}`)
            : String(chapter.items.length);
          return <details key={chapter.id} className="cp-chapter" data-testid={`milestone-chapter-${chapter.id}`}>
            <summary>
              <MilestoneArt milestone={top} art={art} />
              <span><b>{l(chapter.name)}</b> <small className="x2-num">· {count}</small>
                <small className="x2-small cp-top">{l(top.title)}</small></span>
            </summary>
            <ul className="cp-list">{chapter.items.map(item)}</ul>
          </details>;
        })}
      </div> : <ul className="cp-list">{milestones.map(item)}</ul>}
    </details>}
  </div>;
}
