/**
 * Decoupled React <-> Phaser bridge for Padel: Road to Glory.
 * Publishes lightweight read-only snapshots to RoomScene and CourtScene,
 * and dispatches interactive room hotspot taps back to React sheets.
 */

import type { P00CourtPracticePreview } from '../../core/match/contracts';
import type { ActivityCategory, ActivityLocation, RacketSpecs } from '../../core/types';

export type RoomCameraMode = 'my_room' | 'follow_athlete';

export type RoomHotspotId =
  | 'racket_rack'
  | 'bed'
  | 'training_gear'
  | 'desk'
  | 'decor'
  | 'door'
  | 'parcel';

export interface RoomSceneSnapshot {
  racketStyle: RacketSpecs['visualStyle'];
  racketName: string;
  bedTier: 1 | 2;
  trainingGearTier: 1 | 2;
  deskTier: 1 | 2;
  decorTier: 1 | 2;
  activeCategory: ActivityCategory | null;
  activeLocation: ActivityLocation;
  activeActivityId: string | null;
  activeLabel: string | null;
  hasActiveDelivery: boolean;
  reducedMotion: boolean;
  cameraMode: RoomCameraMode;
  clockHour: number;
  careerMedals: number;
  careerSeasons: number;
}

export type PhaserSceneMode = 'room' | 'court';

type Listener<T> = (payload: T) => void;

class GameBridge {
  private roomSnapshot: RoomSceneSnapshot | null = null;
  private courtSnapshot: P00CourtPracticePreview | null = null;
  private roomListeners = new Set<Listener<RoomSceneSnapshot>>();
  private courtListeners = new Set<Listener<P00CourtPracticePreview>>();
  private hotspotListeners = new Set<Listener<RoomHotspotId>>();
  private readyListeners = new Set<Listener<PhaserSceneMode>>();

  publishRoomSnapshot(snapshot: RoomSceneSnapshot): void {
    this.roomSnapshot = snapshot;
    for (const fn of this.roomListeners) {
      try {
        fn(snapshot);
      } catch {
        // Ignore stale listener errors during scene teardown
      }
    }
  }

  getLatestRoomSnapshot(): RoomSceneSnapshot | null {
    return this.roomSnapshot;
  }

  subscribeRoomSnapshot(fn: Listener<RoomSceneSnapshot>): () => void {
    this.roomListeners.add(fn);
    if (this.roomSnapshot) fn(this.roomSnapshot);
    return () => this.roomListeners.delete(fn);
  }

  publishCourtSnapshot(snapshot: P00CourtPracticePreview): void {
    this.courtSnapshot = snapshot;
    for (const fn of this.courtListeners) {
      try {
        fn(snapshot);
      } catch {
        // Ignore stale listener errors during scene teardown
      }
    }
  }

  getLatestCourtSnapshot(): P00CourtPracticePreview | null {
    return this.courtSnapshot;
  }

  subscribeCourtSnapshot(fn: Listener<P00CourtPracticePreview>): () => void {
    this.courtListeners.add(fn);
    if (this.courtSnapshot) fn(this.courtSnapshot);
    return () => this.courtListeners.delete(fn);
  }

  emitRoomHotspotTap(hotspot: RoomHotspotId): void {
    for (const fn of this.hotspotListeners) fn(hotspot);
  }

  subscribeRoomHotspotTap(fn: Listener<RoomHotspotId>): () => void {
    this.hotspotListeners.add(fn);
    return () => this.hotspotListeners.delete(fn);
  }

  emitSceneReady(mode: PhaserSceneMode): void {
    for (const fn of this.readyListeners) fn(mode);
  }

  subscribeSceneReady(fn: Listener<PhaserSceneMode>): () => void {
    this.readyListeners.add(fn);
    return () => this.readyListeners.delete(fn);
  }
}

export const gameBridge = new GameBridge();
