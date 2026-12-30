import type { WorldBlock } from './model';
import { Fragment, useState } from 'react';
import { ExerciseSprite, paintedExercise } from '../livingHome/ExerciseSprite';
import type { ArchiveLoadout } from '../bplus/archive';
import { paintedArt } from './paintedArt';
import { showDeckCard } from './Deck';
import { Coins, Crosshair, Dumbbell, Footprints, GraduationCap, Handshake, Moon, Shirt, Trophy, Video } from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';
import { formatCashCents } from '../../core/economy/ledger';
import type { PrimaryAxisId } from '../../core/types';
import type { DeltaState } from '../w19/deltaEngine';
import type { T } from '../waveX2/waveX2Model';
import { TitleArt } from './CareerWorld';
import { dayLight } from './morning';
import { BedCover, REST_SPOTS, Tucked } from '../livingHome/LivingHome';
import { drillOf, type DrillId } from '../livingHome/rules';
import { DuckRacket, RaffleTicket, type Peel } from './Keepsake';

/** What the living room shows of the career. Everything here is already saved; nothing is offered or invented. */
export type HomeRoomLife = Readonly<{
  /** Title ids in the order they were won. */ titles: readonly string[];
  drill?: Readonly<{ axis: PrimaryAxisId; part: number; leftMs: number; running?: boolean }>;
  /** Existing ordinary coach appointment; not a home program or an exercise sprite. */
  coach?: Readonly<{ axis: PrimaryAxisId; leftMs: number; running: boolean }>;
  /** Money waiting in the home bank. */ bankCents: number; onCollect?: () => void;
  /** What the career earns by itself in an hour; shown while there is nothing to collect yet. */ hourCents?: number;
  /** Existing hourly sponsor and audience components of the passive rate. */
  sponsorRateCents?: number; audienceRateCents?: number;
  /** Optional first-champion routes, supplied only when their existing actions are legal. */
  /** What each pair has been to this career, for the ticket. */ memory?: Pick<WorldBlock, 'rivals'>;
  firstChampion?: Readonly<{ sofia?: (keyboard: boolean) => void; lucas?: (keyboard: boolean) => void; sponsor?: boolean; challenge?: { status: 'active'|'ready'|'ended'; badge:string; title:string; detail:string } }>;
  /** What a full home bank holds and how long an empty one takes to fill. */ full?: Readonly<{ cents: number; hours: number }>;
  more?: ReactNode;
  /** Things the player bought for the home and the way to choose them. */ lived?: ReactNode;
  /** Today's tasks, at the corner of the room. */ tasks?: ReactNode;
  /** Existing Decor callback, surfaced outside the ordinary room artwork. */ roomShop?: () => void;
  /** The raffle racket of the story, or the ticket that stays when the racket is given away. Opens the chapter it belongs to. */ keepsake?: Readonly<{ peel: Peel; given: boolean; onOpen?: () => void }>;
  /** Living Home TEST: what the athlete is doing, the equipment as its trainers' levels draw it, and the sponsors behind the income. */ living?: Readonly<{ /** One short word beside Home activities. */ hint?: string; pose: 'idle' | 'rest' | DrillId; part: number; badge?: ReactNode; says: string; kit: ReactNode; /** A box with new equipment, given the middle and the foot of the training corner. */ box?: (corner: readonly [x: number, foot: number]) => ReactNode; /** The box stands on the mat, so the athlete trains behind it. */ boxed?: boolean; onDeals?: () => void; /** Concise outcome of the last completed workout once rested and awake. */ rested?: string }>;
  /** Living Home TEST: the line over Play while the title set waits for more than wins. */ objective?: string;
  /** What the career is saving for, under the name of the home. */ saving?: ReactNode;
  /** Court Noir: existing earned case access, placed directly under Play. */
  reward?: ReactNode;
  /** The current chapter and its steps, right under the next match. */ story?: ReactNode;
  /** Living Home: what the next title asks for, or the next goal. */ ready?: ReactNode;
  /** Which sections this career has met; an object of a closed one is only furniture. */ open?: (section: 'gear' | 'clips' | 'invest' | 'goals') => boolean;
}>;

/** Where a person of true height stands, and the wall ledge each room already has. All values are % of the plate. */
type Spot = Readonly<{ feet: readonly [x: number, y: number]; tall: number; ledge: readonly [x0: number, y0: number, x1: number, y1: number]; places: number }>;
const SPOTS: readonly Spot[] = [
  { feet: [54, 68], tall: 24, ledge: [35, 31, 50, 24.5], places: 2 },
  { feet: [49, 79], tall: 27, ledge: [18.5, 41, 32.5, 34.6], places: 3 },
  { feet: [57, 79], tall: 27, ledge: [20, 35.5, 37.2, 27.6], places: 4 },
  { feet: [50, 80], tall: 27, ledge: [13.2, 43.2, 24.8, 37.6], places: 4 },
  { feet: [49, 76], tall: 27, ledge: [9.5, 53.5, 35.5, 40.5], places: 5 },
  { feet: [50, 75], tall: 27, ledge: [9.5, 53, 35.5, 40], places: 5 },
  { feet: [52, 76], tall: 27, ledge: [9.5, 53, 35.5, 40.5], places: 5 },
  { feet: [46, 77], tall: 27, ledge: [14.5, 46.8, 31.5, 39], places: 5 },
];
/** A free piece of wall in each home for the raffle racket. */
const NAIL: readonly (readonly [x: number, y: number])[] = [[17, 38], [8.5, 40], [9, 38], [36.8, 34], [36.5, 32], [36.5, 30], [22, 22.5], [7.8, 46]];
export const homeSpot = (tier: number) => SPOTS[Math.max(0, Math.min(SPOTS.length - 1, tier))]!;

type Thing = Readonly<{ does: 'gear' | 'train' | 'clips'; /** Centre and size in % of the plate. */ x: number; y: number; w: number; h: number; /** Drawn over plates that lack such an object; feet stand at the bottom of the box. */ art?: 'bag' | 'weights' | 'camera' }>;
const bag = (x: number, foot: number): Thing => ({ does: 'gear', x, y: foot - 5.2, w: 14, h: 10.4, art: 'bag' });
const weights = (x: number, foot: number): Thing => ({ does: 'train', x, y: foot - 5, w: 15, h: 10, art: 'weights' });
const camera = (x: number, foot: number): Thing => ({ does: 'clips', x, y: foot - 8.2, w: 8.5, h: 16.4, art: 'camera' });
/** Each home has one object per job: gear, training and clips. A bed or a sofa has no job in the game, so it is not a button. */
const THINGS: readonly (readonly Thing[])[] = [
  [{ does: 'gear', x: 44, y: 43, w: 18, h: 30 }, { does: 'clips', x: 70, y: 56, w: 18, h: 15 }, { does: 'train', x: 82, y: 66, w: 14, h: 11 }],
  [{ does: 'gear', x: 44, y: 36, w: 14, h: 34 }, { does: 'clips', x: 77, y: 53, w: 24, h: 16 }, weights(72, 83)],
  [bag(31, 82), { does: 'clips', x: 45, y: 40, w: 20, h: 16 }, weights(76, 80)],
  [bag(28, 80), { does: 'clips', x: 80, y: 56, w: 22, h: 16 }, weights(74, 80)],
  [{ does: 'gear', x: 22, y: 36, w: 20, h: 16 }, weights(31, 84), camera(63, 90)],
  [bag(28, 86), { does: 'train', x: 75, y: 67, w: 24, h: 18 }, camera(58, 61)],
  [{ does: 'gear', x: 76, y: 53, w: 30, h: 18 }, weights(70, 85), { does: 'clips', x: 22, y: 38, w: 21, h: 18 }],
  [bag(25, 82), weights(70, 86), camera(37, 89)],
];
/** Living Home TEST: the training mat stands on free floor in front of the athlete, clear of what the picture already has. */
const MATS: readonly (readonly [x: number, foot: number])[] = [[66, 84], [68, 88], [72, 86], [72, 86], [48, 93], [50, 92], [64, 90], [66, 92]];
const JOB = { gear: [Shirt, 'Gear', 'Снаряжение'], train: [Dumbbell, 'Training', 'Тренировка'], clips: [Video, 'Record clips', 'Съёмка роликов'] } as const;

const WORTH = ['league-1', 'league-2', 'cup-world', 'league-3', 'club-3', 'cup-national', 'club-2', 'cup-regional', 'club-1', 'cup-open', 'club-0'];
/** The proudest trophies the room has places for, standing in the order they were won. */
export function onLedge(titles: readonly string[], places: number): readonly string[] {
  const rank = (id: string) => { const i = WORTH.indexOf(id); return i < 0 ? WORTH.length : i; };
  const best = new Set([...titles].sort((a, b) => rank(a) - rank(b)).slice(0, places));
  return titles.filter(id => best.has(id));
}

const AXIS_ICON = { power: Dumbbell, agility: Footprints, control: Crosshair } as const;
/** An ordinary program is an axis, not a Living exercise. These original
 * movements represent the currently running axis without awarding a skill. */
export function ordinaryRoomExercise(drill: HomeRoomLife['drill']) {
  if (!drill?.running || drill.leftMs <= 0) return undefined;
  return drill.axis === 'power' ? 'pushups' as const
    : drill.axis === 'agility' ? 'footwork' as const
    : drill.axis === 'control' ? 'wall' as const : undefined;
}

/** The ordinary room only projects the saved appointment and its actual pause state. */
export function ordinaryCoachStatus(state: Pick<DeltaState, 'development' | 'draft' | 'training' | 'livingV1'>): HomeRoomLife['coach'] {
  const coach = state.development?.coach;
  if (state.livingV1 || !coach || coach.remainingMs <= 0) return undefined;
  return { axis: coach.axis, leftMs: coach.remainingMs, running: !coach.paused && !state.draft && !state.training };
}

const clock = (ms: number) => `${Math.floor(Math.ceil(ms / 1000) / 60)}:${String(Math.ceil(ms / 1000) % 60).padStart(2, '0')}`;

/** Opens every fold around a card, so a control elsewhere can bring the player to it. */
export function unfold(card: HTMLElement) {
  showDeckCard(card);
  for (let p = card.parentElement; p; p = p.parentElement) if (p instanceof HTMLDetailsElement) p.open = true;
}

/** Opens the computer and clips section of the home gym. Recording stays a separate choice there. */
export function openClips(from: HTMLElement, keyboard: boolean) {
  const home = from.closest('.x2-home'), clips = home?.querySelector<HTMLElement>('[data-testid="inc2-optional-computer"]') ?? home?.querySelector<HTMLElement>('[data-testid="inc2-panel"]');
  if (!clips) return;
  unfold(clips);
  if (clips instanceof HTMLDetailsElement) clips.open = true;
  clips.scrollIntoView({ block: 'start', behavior: 'instant' });
  if (keyboard) clips.querySelector<HTMLElement>('summary, button:not(:disabled)')?.focus({ preventScroll: true });
}

/** Opens the one trophy cabinet on Home, wherever it is folded. */
export function openCabinet(from: HTMLElement, keyboard: boolean) {
  const cabinet = from.closest('.x2-home')?.querySelector<HTMLDetailsElement>('[data-testid="cw-titles"]');
  if (!cabinet) return;
  unfold(cabinet);
  cabinet.open = true;
  cabinet.scrollIntoView({ block: 'start', behavior: 'instant' });
  if (keyboard) cabinet.querySelector<HTMLElement>('.cw-cabinet')?.focus({ preventScroll: true });
}

/**
 * The whole room with the athlete at true size inside it: feet on the floor, head below the door frame.
 * Earned trophies stand on the ledge of the wall and a running drill is shown above the athlete.
 */
export function HomeRoom({ tier, plate, details, hero, kitColor, life, equipped, disabled, onGear, onTrain, t, noir = false, externalTrophies = false, ordinaryTraining = false, trainingBlocked = false }: {
  noir?: boolean; externalTrophies?: boolean; ordinaryTraining?: boolean; trainingBlocked?: boolean; tier: number; plate: ReactNode; details?: ReactNode; hero: ReactNode; kitColor?: string; life: HomeRoomLife; equipped?: ArchiveLoadout; disabled: boolean; onGear: (keyboard: boolean) => void; onTrain: () => void; t: T;
}) {
  const spot = homeSpot(tier), shown = onLedge(life.titles, spot.places), [x0, y0, x1, y1] = spot.ledge;
  const Drill = life.drill && AXIS_ICON[life.drill.axis], living = life.living, plateTier = Math.max(0, Math.min(THINGS.length - 1, tier));
  const [bedX, bedY, head] = REST_SPOTS[plateTier]!, lying = living?.pose === 'rest';
  const exercise = paintedExercise(living?.pose) ?? (ordinaryTraining && !living ? ordinaryRoomExercise(life.drill) : undefined), [drawn, setDrawn] = useState<string>();
  const isExercise = exercise !== undefined && drawn === exercise;
  if (!exercise && drawn) setDrawn(undefined);
  // Living Home: footwork goes over the cones or the ladder in front of the mat, everything else stays on the mat.
  // When an unopened box occupies the mat, keep push-ups centered in the open rug space clear of both the bed and box.
  const boxedPushups = Boolean(living?.boxed && exercise === 'pushups');
  const exerciseFeet = boxedPushups ? [spot.feet[0] + 4, spot.feet[1] - 2] as const
    : living?.boxed ? spot.feet : living && exercise === 'footwork' ? [MATS[plateTier]![0] - 10, MATS[plateTier]![1] - 1] as const
    : [MATS[plateTier]![0] - (exercise === 'pushups' ? 6 : 2), MATS[plateTier]![1] - 4] as const;
  const feet = isExercise ? exerciseFeet : spot.feet, tall = isExercise ? spot.tall * (boxedPushups ? 0.92 : 1.1) : spot.tall;
  const exerciseTop = feet[1] - tall * (exercise === 'pushups' && isExercise ? .68 : 1);

  const things: readonly Thing[] = living ? [...THINGS[plateTier]!.filter(x => x.does !== 'train'), { does: 'train', x: MATS[plateTier]![0], y: MATS[plateTier]![1] - 9, w: 34, h: 18 }] : THINGS[plateTier]!;
  const nail = NAIL[Math.max(0, Math.min(NAIL.length - 1, tier))]!;
  return <div className="cw-room" data-tier={tier} data-light={dayLight(new Date().getHours())} data-resting={lying || undefined} data-boxed={living?.boxed || undefined}>
    {plate}{details}
    {life.keepsake && <button type="button" className="cw-nail" data-testid="cw-room-keepsake" disabled={disabled || !life.keepsake.onOpen} aria-label={life.keepsake.given ? 'The raffle ticket' : 'The racket with a duck'}
      style={{ left: `${nail[0]}%`, top: `${nail[1]}%` }} onClick={life.keepsake.onOpen}>{life.keepsake.given ? <RaffleTicket /> : <DuckRacket peel={life.keepsake.peel} />}</button>}
    {things.filter(({ does }) => does === 'train' || !life.open || life.open(does)).map(({ does, x, y, w, h, art }) => { const [Icon, en, ru] = JOB[does];
      const style = { left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${h}%`, zIndex: art || living && does === 'train' ? Math.round(y + h / 2) : undefined };
      const object = <>{living && does === 'train' && living.kit}{art && <img src={paintedArt(`/assets/visual-world/home/${art}.webp`)} alt="" draggable={false} decoding="async" />}</>;
      // Court Noir puts the named actions below the artwork. Preserve the real
      // room equipment and placement without a second visible hotspot button.
      if (noir && ordinaryTraining && does === 'train') {
        const coach = !living ? life.coach : undefined;
        const active = coach ?? life.drill;
        const label = coach ? coach.running ? `Coach ${clock(coach.leftMs)}` : 'Coach paused'
          : life.drill ? life.drill.running ? clock(life.drill.leftMs) : t('Paused','Пауза') : t('Train','Тренировка');
        const axis = coach ? coach.axis[0]!.toUpperCase() + coach.axis.slice(1) : '';
        const title = coach ? coach.running ? `Coach training, ${axis}, ${clock(coach.leftMs)} left. Open training` : `Coach training, ${axis}, paused. Open training`
          : life.drill ? life.drill.running
          ? t(`Training, ${clock(life.drill.leftMs)} left. Open training`,`Тренировка, осталось ${clock(life.drill.leftMs)}`)
          : t('Paused. Open training','Пауза. Открыть тренировку') : t('Train at home','Тренировка дома');
        const Icon = coach ? GraduationCap : Dumbbell;
        return <Fragment key={does}><span className="cw-thing cn-room-object" data-art={art} style={style} aria-hidden="true">{object}</span>
          <button type="button" className="cw-thing cn-room-train-direct" data-testid="cw-room-train-direct" data-running={active?.running || undefined} disabled={disabled || trainingBlocked} aria-label={title}
            style={{ left: `${Math.max(8, Math.min(92, x + (x >= MATS[plateTier]![0] ? 10 : -10)))}%`, top: `${y + h/2 + 5}%` }} onClick={onTrain}><Icon size={18} aria-hidden="true"/><span>{label}</span></button></Fragment>;
      }
      return noir ? <span key={does} className="cw-thing cn-room-object" data-art={art} style={style} aria-hidden="true">{object}</span>
        : <button key={does} type="button" className="cw-thing" data-testid={`cw-room-${does}`} data-art={art} disabled={disabled} aria-label={t(en, ru)}
        style={style} onClick={e => does === 'gear' ? onGear(e.detail === 0) : does === 'train' ? onTrain() : openClips(e.currentTarget, e.detail === 0)}>
        {object}<i><Icon size={13} aria-hidden="true" /></i></button>; })}
    {noir && living?.pose === 'idle' && <button type="button" className="cw-thing cn-room-train-direct" data-testid="cw-room-train-direct" disabled={disabled} aria-label={t('Train at home','Тренировка дома')}
      style={{ left: `${Math.min(92, MATS[plateTier]![0] + 24)}%`, top: `${MATS[plateTier]![1] + 5}%` }} onClick={onTrain}><Dumbbell size={18} aria-hidden="true"/><span>{t('Train','Тренировка')}</span></button>}
    {noir && living?.pose === 'idle' && living.rested && !life.tasks && <button type="button" className="cn-room-woke" data-testid="cn-room-woke" disabled={disabled} aria-label={`Rested and ready. ${living.rested}. Open training`} onClick={onTrain}>
      <small>Rested · Ready</small><span>{living.rested}</span>
    </button>}
    {life.lived}
    {noir && life.tasks}
    {shown.length > 0 && !externalTrophies && <button type="button" className={noir ? "cw-ledge cn-room-trophy" : "cw-ledge"} data-testid="cw-room-trophies" onClick={e => openCabinet(e.currentTarget, e.detail === 0)}
      aria-label={t(`Trophy cabinet: ${life.titles.length}`, `Витрина титулов: ${life.titles.length}`)}
      style={noir ? undefined : { left: `${x0 - 3}%`, right: `${100 - x1 - 3}%`, top: `${y1 - 9}%`, bottom: `${100 - y0 - 2}%` }}>
      {noir && <><Trophy size={24} aria-hidden="true" /><small>Titles</small></>}
    </button>}
    {shown.map((id, i) => { const at = spot.places < 2 ? .5 : i / (spot.places - 1);
      return <span key={id} className="cw-on-ledge" data-title={id} style={{ left: `${x0 + (x1 - x0) * at}%`, top: `${y0 + (y1 - y0) * at}%` }}><TitleArt id={id} /></span>; })}
    {!lying && <span className="cw-room-shadow" aria-hidden="true" style={{ left: `${feet[0]}%`, top: `${feet[1]}%` }} />}
    <div className="x2-room-athlete cw-room-hero" data-athlete-kit-color={kitColor} aria-hidden="true" data-busy={(ordinaryTraining ? life.drill?.running : life.drill) ? '' : undefined} data-pose={living?.pose} data-exercise-painted={isExercise || undefined}
      style={lying ? { left: `${bedX}%`, top: `${bedY}%`, zIndex: 3, '--head': head } as CSSProperties : { left: `${feet[0]}%`, bottom: `${100 - feet[1]}%`, height: `${tall}%`, zIndex: isExercise ? Math.round(MATS[plateTier]![1])+1 : Math.round(feet[1]) }}>{lying ? <Tucked tier={plateTier}>{hero}</Tucked> : exercise ? <ExerciseSprite key={exercise} exercise={exercise} equipped={equipped} fallback={hero} onReady={ready => setDrawn(ready ? exercise : undefined)} /> : hero}</div>
    {lying && <BedCover tier={plateTier} />}
    {lying && noir && <span className="cw-room-rest-zzz" aria-hidden="true" style={{ left: `${bedX + (head < 0 ? -2 : 4)}%`, top: `${bedY - 12}%` }}><span>z</span><span>Z</span><span>z</span></span>}
    {life.drill && Drill && !ordinaryTraining && <span className="cw-room-drill" data-testid="cw-room-drill" role="img" aria-label={t(`Training, ${clock(life.drill.leftMs)} left`, `Тренировка, осталось ${clock(life.drill.leftMs)}`)}
      style={{ left: `${spot.feet[0]}%`, top: `${spot.feet[1] - spot.tall - 2}%`, '--part': `${Math.round(life.drill.part * 100)}%` } as CSSProperties}>
      <span className="cw-ring"><Drill size={16} aria-hidden="true" /></span><b className="x2-num">{clock(life.drill.leftMs)}</b></span>}
    {living && <button type="button" className="lh-hero" data-testid="lh-hero" disabled={disabled} aria-label={living.says} onClick={onTrain}
      style={lying ? { left: `${bedX}%`, top: `${bedY}%`, width: '26%', height: '18%' } : { left: `${feet[0]}%`, top: `${(feet[1] + exerciseTop) / 2}%`, width: isExercise ? `${tall}%` : '16%', height: `${feet[1] - exerciseTop}%` }} />}
    {living && living.pose !== 'idle' && living.badge && (noir
      ? <button type="button" className="cw-room-drill cn-room-activity" data-testid="lh-badge" aria-label={living.says} disabled={disabled} onClick={onTrain}
          style={{ '--part': `${Math.round(living.part * 100)}%` } as CSSProperties}>
          <span className="cn-room-activity-label"><strong data-testid="cn-room-activity-name">{lying ? 'Resting' : drillOf(living.pose)?.name}</strong><span>{living.badge}</span></span>
        </button>
      : <span className="cw-room-drill" data-testid="lh-badge" aria-hidden="true"
          style={{ left: `${lying ? bedX : feet[0]}%`, top: `${lying ? bedY - 9 : exerciseTop - 2}%`, '--part': `${Math.round(living.part * 100)}%` } as CSSProperties}>{living.badge}</span>)}
    {living?.box?.(MATS[plateTier]!)}
    {!noir && life.bankCents >= 100 && life.onCollect && <button type="button" className="cw-room-bank" data-testid="cw-room-bank" disabled={disabled} onClick={life.onCollect}
      aria-label={t(`Collect ${formatCashCents(life.bankCents)}`, `Забрать ${formatCashCents(life.bankCents)}`)}>
      <Coins size={18} aria-hidden="true" /><b className="x2-num">+{formatCashCents(Math.floor(life.bankCents / 100) * 100).replace(/\.00$/, '')}</b></button>}
    {!noir && living?.onDeals && <button type="button" className="lh-deals" data-testid="lh-deals" disabled={disabled} aria-label="Sponsors" onClick={living.onDeals}><Handshake size={22} aria-hidden="true" /></button>}
    {!noir && life.bankCents < 100 && Boolean(life.hourCents) && <p className="cw-room-hour" data-testid="cw-room-hour"><Coins size={16} aria-hidden="true" /><b className="x2-num">{life.full ? `+${formatCashCents(Math.floor(life.full.cents / 100) * 100).replace(/\.00$/, '')}` : `${formatCashCents(life.hourCents!).replace(/\.00$/, '')}/h`}</b><Moon size={14} aria-hidden="true" />
      {life.full && <span className="x2-num" aria-hidden="true">{life.full.hours} h</span>}<span className="cw-sr">{life.full ? `waits for you in ${life.full.hours} hours, also while you are away` : 'Earned even while you are away'}</span></p>}
  </div>;
}
