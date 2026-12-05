/**
 * Decoupled React <-> Phaser bridge for Padel: Road to Glory.
 * Publishes lightweight read-only snapshots to RoomScene,
 * and dispatches interactive room hotspot taps back to React sheets.
 */

import type { AthleteArt } from '../assets/livingAthleteArt';
import type { HomeId } from '../../core/progression/housing';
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
  decorSprite: string;
  home: HomeId;
  regionalTitles: number;
  eliteTitles: number;
  activeCategory: ActivityCategory | null;
  activeLocation: ActivityLocation;
  activeActivityId: string | null;
  activeLabel: string | null;
  scenePartner: AthleteArt | null;
  hasActiveDelivery: boolean;
  reducedMotion: boolean;
  cameraMode: RoomCameraMode;
  clockHour: number;
  kitStage: number;
  careerMedals: number;
  careerSeasons: number;
  leaguePlayed: number;
}


type Listener<T> = (payload: T) => void;

class GameBridge {
  private roomSnapshot: RoomSceneSnapshot | null = null;
  private roomListeners = new Set<Listener<RoomSceneSnapshot>>();
  private hotspotListeners = new Set<Listener<RoomHotspotId>>();
  private readyListeners = new Set<() => void>();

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

  emitRoomHotspotTap(hotspot: RoomHotspotId): void {
    for (const fn of this.hotspotListeners) fn(hotspot);
  }

  subscribeRoomHotspotTap(fn: Listener<RoomHotspotId>): () => void {
    this.hotspotListeners.add(fn);
    return () => this.hotspotListeners.delete(fn);
  }

  emitSceneReady(): void {
    for (const fn of this.readyListeners) fn();
  }

  subscribeSceneReady(fn: () => void): () => void {
    this.readyListeners.add(fn);
    return () => this.readyListeners.delete(fn);
  }
}

export const gameBridge = new GameBridge();
