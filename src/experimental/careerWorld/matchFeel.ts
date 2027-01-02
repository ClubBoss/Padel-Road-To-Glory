import { arenaCopy } from './alphaArenaLabels';
/**
 * Match Feel TEST (docs/match-feel-test.md): three things a player should read at once. Why the point ended, who is about to
 * play for what, and whether Alex met the ball comfortably. Words and drawing only: everything is read from the recorded point
 * and the frozen set. Nothing here reaches the kernel, the score, a reward or a save.
 */
import { alphaTest } from './alphaTest';
import { roundName } from './roadView';
import { roadRounds, type RoadMark } from '../longTerm/preCrownRoad';
import type { PointResult } from '../livePractice/ball';
import type { PracticeEvent, Terminal } from '../livePractice/simulation';

/** On only in the Unified Alpha TEST. Ordinary and older TEST careers keep their court as it was. */
export const matchFeelTest = (query?: URLSearchParams): boolean => alphaTest(query);

/** Positive, ephemeral enrollment from the real release campaign selector.
 * No saved field, URL or sporting setup change. Every isolated profile keeps
 * its own existing Match Feel behavior. */
export const ordinaryMatchFeelProfile = (p: { release:boolean; unifiedCareerWorld:boolean; isolated:boolean }):boolean =>
  p.release && p.unifiedCareerWorld && !p.isolated;

/** The positive profile enrollment alone never enables a practice, friendly,
 * Quick, separate Cup surface, another language or non-recorded match. The
 * legacy setup.unifiedAlphaV1 is an execution marker also present in ordinary
 * records, so it cannot be used to classify a profile. */
export const ordinaryMatchFeelCourt = (p: { enrolled:boolean; englishOwnLive:boolean; unified:boolean; ownCareer:boolean; separateSurface:boolean }):boolean =>
  p.enrolled && p.englishOwnLive && p.unified && p.ownCareer && !p.separateSurface;


/** One or two words for the recorded reason. A first fault is not yet a lost point. */
export function pointReasonWord(result: PointResult, terminal: Terminal | undefined, fault?: 'fault' | 'double'): string {
  switch (result.reason) {
    case 'service_fault': return fault === 'double' ? 'DOUBLE FAULT' : 'FAULT';
    case 'second_bounce': return 'TWO BOUNCES';
    case 'own_floor': return 'OWN SIDE';
    // In padel a ball that meets the other side's wall before the floor is out; the line under the word says how it missed.
    case 'direct_wall': return 'OUT';
    case 'own_mesh': return 'OWN FENCE';
    case 'net': return 'NET';
    // A ball that bounced in and then left the court wins the point for the pair that hit it: plain OUT would say the opposite.
    case 'out': return terminal && terminal.team === result.winner ? 'BOUNCED OUT' : 'OUT';
  }
}

export type ContactQuality = 'Clean' | 'Stretched';
/** The kernel's own two lines: under 0.7 of the reach on a ball below 20 m/s is its comfortable contact, and from 0.95 of the
 * reach it no longer allows a pressure shot. Between them nothing is claimed. The serve has no incoming ball. */
export const CLEAN_STRETCH = .7, CLEAN_INCOMING = 20, FULL_STRETCH = .95;
export function contactQuality(event: PracticeEvent): ContactQuality | undefined {
  if (event.kind !== 'stroke' || event.actor !== 'alex' || !(event.incoming > 0) || !Number.isFinite(event.stretch)) return;
  if (event.stretch >= FULL_STRETCH) return 'Stretched';
  if (event.stretch < CLEAN_STRETCH && event.incoming < CLEAN_INCOMING) return 'Clean';
}

const CUP: Readonly<Record<string, string>> = { 'cup-v1': 'Open Cup', 'cup-regional-v1': 'Regional Cup', 'cup-national-v1': 'National Cup', 'cup-world-v1': 'World Cup' };
const PRIZE: Readonly<Record<string, string>> = { club: 'the club title', medal: 'the Arena medal', cup: 'the cup', league: 'the division' };

export type IntroSetup = Readonly<{ champion: boolean; callV1?: unknown; rankedEventV1?: Readonly<{ leg: number }>; rankedCupEventV1?: Readonly<{ format: string; leg: number }> }>;
/** The length of the set already stands in its own pill over the court. */
export type SetIntro = Readonly<{ event: string; stake?: string }>;

/** What this set is and what a win brings. A line is left out rather than guessed. */
export function setIntro(setup: IntroSetup, titleId?: string, road?: RoadMark): SetIntro {
  const prize = titleId && PRIZE[titleId.split('-')[0]!];
  if (road) {
    const last = road.round + 1 >= roadRounds(road.chapter), name = road.kind === 'open' ? 'Knockout' : 'Championship';
    const win = !last ? `Win to reach the ${roundName(road.chapter, road.round + 1).toLowerCase()}` : `Win to take ${prize ?? `the ${name}`}`;
    return { event: `${name} · ${roundName(road.chapter, road.round)}`, stake: `${win} · a loss ends the event` };
  }
  const cup = setup.rankedCupEventV1, league = setup.rankedEventV1;
  if (cup) return { event: `${CUP[cup.format] ?? 'Cup'} · ${cup.leg ? 'Final' : 'Semi-final'}`, stake: cup.leg ? 'Win to take the cup' : 'Win to reach the final' };
  const event = league ? `World League · Set ${league.leg + 1} of 2` : setup.champion ? 'Title set' : setup.callV1 ? arenaCopy('Crown challenge') : 'Club set';
  return { event, ...(prize ? { stake: `Win to take ${prize}` } : {}) };
}

/** Which sets have already been introduced on this phone. A note about the screen, kept outside every career. */
const SEEN = 'padel-set-intro-seen-v1', KEPT = 12;
type Notes = Pick<Storage, 'getItem' | 'setItem'>;
const seenList = (notes: Notes): string[] => {
  const read: unknown = JSON.parse(notes.getItem(SEEN) ?? '[]');
  return Array.isArray(read) ? read.filter((x): x is string => typeof x === 'string') : [];
};
export const introKey = (setup: Readonly<{ seed: string; seq: number }>): string => `${setup.seed}:${setup.seq}`;
export function introSeen(key: string, notes?: Notes): boolean {
  try { return seenList(notes ?? localStorage).includes(key); } catch { return false; }
}
export function markIntroSeen(key: string, notes?: Notes): void {
  try {
    const store = notes ?? localStorage;
    store.setItem(SEEN, JSON.stringify([...seenList(store).filter(x => x !== key), key].slice(-KEPT)));
  } catch { /* A phone that keeps no notes shows it again. */ }
}
