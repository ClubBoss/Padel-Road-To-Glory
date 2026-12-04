import Phaser from 'phaser';
import {
  ensurePadelProceduralTextures,
  type PadelProceduralTextures,
} from '../assets/pixelRoomRenderer';
import { ROOM_SPRITE_ASSETS, STAGE_H, STAGE_W } from '../assets/spriteCatalog';
import {
  gameBridge,
  type RoomHotspotId,
  type RoomSceneSnapshot,
} from '../bridge/gameBridge';

/**
 * Cozy 16-bit Pixel-Art Athlete Home Scene for Padel: Road to Glory.
 * Features:
 * - Modest athlete apartment with interactive Bed, Tactics Desk, Home Gear, Decor,
 *   Wall Racket Rack (dynamically reflects equipped Starter / Light Control / Balanced Hybrid / Heavy Power racket),
 *   Padel Sports Bag by the door, and live Parcel Delivery box.
 * - Strict Character/Player separation: when the athlete is away on a shift, park run,
 *   gym session, or court drill, the hero is hidden in the apartment (never duplicated!)
 *   unless the player switches the view-only camera toggle to Follow.
 */
export class RoomScene extends Phaser.Scene {
  private unsubscribe?: () => void;
  private latestSnapshot: RoomSceneSnapshot | null = null;
  private procTextures?: PadelProceduralTextures;
  private isReady = false;

  private roomContainer!: Phaser.GameObjects.Container;
  private followContainer!: Phaser.GameObjects.Container;

  private bedImg!: Phaser.GameObjects.Image;
  private chairImg!: Phaser.GameObjects.Image;
  private deskImg!: Phaser.GameObjects.Image;
  private pcImg!: Phaser.GameObjects.Image;
  private decorImg!: Phaser.GameObjects.Image;
  private racketRackImg!: Phaser.GameObjects.Image;
  private sportsBagImg!: Phaser.GameObjects.Image;
  private parcelHotspot!: Phaser.GameObjects.Zone;
  private parcelImg!: Phaser.GameObjects.Image;
  private heroImg!: Phaser.GameObjects.Image;
  private followBgImg!: Phaser.GameObjects.Image;
  private followCaption!: Phaser.GameObjects.Text;
  private eveningTint!: Phaser.GameObjects.Rectangle;
  private careerDisplay!: Phaser.GameObjects.Graphics;
  private floatTweenTime = 0;
  private readonly systemMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  private heroBaseY = 360;

  constructor() {
    super('RoomScene');
  }

  preload(): void {
    this.load.image('w07_home', '/assets/w07/home.webp');
    for (const asset of ROOM_SPRITE_ASSETS) {
      if (!this.textures.exists(asset.id)) {
        this.load.image(asset.id, asset.url);
      }
    }
  }

  create(): void {
    this.cameras.main.setBackgroundColor('#161420');
    this.procTextures = ensurePadelProceduralTextures(this);

    this.roomContainer = this.add.container(0, 0);
    this.followContainer = this.add.container(0, 0).setVisible(false);

    // 1. Cozy room shell centered in 576x448 stage
    const shell = this.add
      .image(STAGE_W / 2, STAGE_H / 2, 'w07_home')
      .setOrigin(0.5, 0.5)
      .setDepth(10);
    this.roomContainer.add(shell);

    // 2. Wall-mounted Padel Racket Rack on upper-left solid wall (clear of window curtains)
    this.racketRackImg = this.add
      .image(170, 141, this.procTextures.racketWall.starter)
      .setOrigin(0.5, 0.5)
      .setScale(1.06)
      .setDepth(18);
    this.roomContainer.add(this.racketRackImg);

    // 3. Bed (grounded cleanly along back-right hardwood wall)
    this.bedImg = this.add.image(158, 333, 'bed_t1').setOrigin(0.5, 0.82).setDepth(22);
    this.roomContainer.add(this.bedImg);

    // 4. Decor / Calm Aquarium (left wall stand)
    this.decorImg = this.add.image(275, 295, 'decor_t1').setOrigin(0.5, 0.82).setDepth(26);
    this.roomContainer.add(this.decorImg);

    // 5. Home Training Gear / Ergonomic Seat
    this.chairImg = this.add.image(388, 363, 'chair_t1').setOrigin(0.5, 0.82).setDepth(32);
    this.roomContainer.add(this.chairImg);

    // 6. Athlete Protagonist
    this.heroImg = this.add.image(305, 360, 'hero_idle').setOrigin(0.5, 0.85).setDepth(38);
    this.roomContainer.add(this.heroImg);

    // 7. Tactics Desk & Video Screen
    this.deskImg = this.add.image(460, 335, 'desk_t1').setOrigin(0.5, 0.82).setDepth(44);
    this.pcImg = this.add.image(468, 293, 'pc_t1').setOrigin(0.5, 0.82).setDepth(50);
    this.roomContainer.add([this.deskImg, this.pcImg]);

    // 8. Padel Sports Bag by doorway (front-left)
    this.sportsBagImg = this.add
      .image(78, 389, this.procTextures.sportsBag)
      .setOrigin(0.5, 0.82)
      .setScale(1.16)
      .setDepth(52);
    this.roomContainer.add(this.sportsBagImg);

    // 9. Delivery Parcel Box (visible only when delivery active)
    this.parcelImg = this.add
      .image(229, 391, 'parcel_box')
      .setOrigin(0.5, 0.82)
      .setDepth(56)
      .setVisible(false);
    this.roomContainer.add(this.parcelImg);

    this.careerDisplay = this.add.graphics();
    this.roomContainer.add(this.careerDisplay);

    // 10. Subtle evening ambiance tint
    this.eveningTint = this.add
      .rectangle(STAGE_W / 2, STAGE_H / 2, STAGE_W, STAGE_H, 0x161838, 0.08)
      .setDepth(64);
    this.roomContainer.add(this.eveningTint);

    // 11. Interactive Room Hotspots (generous mobile-friendly hit areas)
    this.addHotspot(170, 141, 88, 84, 'racket_rack');
    this.addHotspot(151, 301, 112, 84, 'bed');
    this.addHotspot(275, 270, 84, 84, 'decor');
    this.addHotspot(383, 347, 84, 84, 'training_gear');
    this.addHotspot(466, 303, 84, 94, 'desk');
    this.addHotspot(78, 374, 84, 84, 'door');
    this.addHotspot(229, 379, 84, 84, 'parcel');

    // 12. Follow-Athlete View Container (strictly view-only off-home vignette)
    const followFrame = this.add
      .rectangle(STAGE_W / 2, STAGE_H / 2, STAGE_W - 36, STAGE_H - 36, 0x1b1828, 1)
      .setStrokeStyle(3, 0xe8a449, 0.75);
    this.followBgImg = this.add
      .image(STAGE_W / 2, STAGE_H / 2 - 8, 'vignette_barista')
      .setOrigin(0.5, 0.5)
      .setDisplaySize(460, 344);
    const captionBg = this.add.rectangle(STAGE_W / 2, STAGE_H - 42, 340, 32, 0x14131a, 0.9);
    this.followCaption = this.add
      .text(STAGE_W / 2, STAGE_H - 42, 'On Location', {
        fontFamily: 'system-ui, -apple-system, sans-serif',
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#F5EFE6',
      })
      .setOrigin(0.5, 0.5);
    this.followContainer.add([followFrame, this.followBgImg, captionBg, this.followCaption]);

    this.isReady = true;
    this.unsubscribe = gameBridge.subscribeRoomSnapshot((snap) => {
      this.latestSnapshot = snap;
      this.applySnapshot(snap);
    });
    gameBridge.emitSceneReady();

    const teardown = () => {
      this.unsubscribe?.();
      this.unsubscribe = undefined;
      this.isReady = false;
    };
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, teardown);
    this.events.once(Phaser.Scenes.Events.DESTROY, teardown);
  }

  private addHotspot(
    x: number,
    y: number,
    w: number,
    h: number,
    id: RoomHotspotId,
  ): void {
    const zone = this.add
      .zone(x, y, w, h)
      .setOrigin(0.5, 0.5)
      .setInteractive({ useHandCursor: true })
      .setDepth(70);
    if (id === 'parcel') this.parcelHotspot = zone;
    zone.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      if (this.latestSnapshot?.cameraMode === 'follow_athlete') return;
      if (id === 'parcel' && !this.latestSnapshot?.hasActiveDelivery) return;
      if (pointer.event && pointer.event.target !== this.game.canvas) return;
      if (typeof document !== 'undefined' && document.querySelector('[role="dialog"]')) return;
      gameBridge.emitRoomHotspotTap(id);
    });
    this.roomContainer.add(zone);
  }

  private applySnapshot(snap: RoomSceneSnapshot): void {
    if (!this.isReady || !this.procTextures || !this.sys || !this.sys.isActive()) return;

    // Update furniture & equipped racket rack sprites
    this.racketRackImg.setTexture(this.procTextures.racketWall[snap.racketStyle]);
    this.bedImg.setTexture(snap.bedTier >= 2 ? 'bed_t2' : 'bed_t1');
    this.chairImg.setTexture(snap.trainingGearTier >= 2 ? 'chair_t2' : 'chair_t1');
    this.deskImg.setTexture(snap.deskTier >= 2 ? 'desk_t2' : 'desk_t1');
    this.pcImg.setTexture(snap.deskTier >= 2 ? 'pc_t2' : 'pc_t1');
    this.decorImg.setTexture(snap.decorTier >= 2 ? 'decor_t2' : 'decor_t1');
    this.parcelImg.setVisible(snap.hasActiveDelivery);
    this.parcelHotspot.input!.enabled = snap.hasActiveDelivery;
    this.careerDisplay.clear();
    if (snap.careerSeasons > 0) {
      // Original pixel-style achievement shelf; only earned milestones are displayed.
      this.careerDisplay.fillStyle(0x443744).fillRect(225, 128, 54, 4);
      this.careerDisplay.fillStyle(0xC4A57B).fillRect(231, 112, 14, 16);
      this.careerDisplay.fillStyle(0xF2DFB2).fillRect(233, 114, 10, 11);
      for (let n = 0; n < snap.careerMedals; n++) {
        const x = 250 + n * 9;
        this.careerDisplay.fillStyle(0x627D9E).fillRect(x, 113, 3, 8);
        this.careerDisplay.fillStyle(0xE8A449).fillRect(x - 2, 120, 7, 7);
        this.careerDisplay.fillStyle(0xF7D96A).fillRect(x, 121, 3, 3);
      }
    }

    const isEvening = snap.clockHour >= 19 || snap.clockHour < 6;
    this.eveningTint.setAlpha(isEvening ? 0.14 : 0.04);

    const isAway = Boolean(snap.activeCategory && snap.activeLocation !== 'home');

    if (isAway && snap.cameraMode === 'follow_athlete') {
      this.roomContainer.setVisible(false);
      this.followContainer.setVisible(true);

      if (snap.activeLocation === 'cafe') {
        this.followBgImg.setTexture('vignette_barista').setDisplaySize(460, 344);
      } else if (snap.activeLocation === 'street') {
        this.followBgImg.setTexture('vignette_courier').setDisplaySize(460, 344);
      } else if (snap.activeLocation === 'court') {
        this.followBgImg.setTexture(this.procTextures.vignetteCourt).setDisplaySize(460, 344);
      } else if (snap.activeLocation === 'park') {
        this.followBgImg.setTexture(this.procTextures.vignettePark).setDisplaySize(460, 344);
      } else {
        this.followBgImg.setTexture(this.procTextures.vignetteGym).setDisplaySize(460, 344);
      }
      this.followCaption.setText(snap.activeLabel ? `Following · ${snap.activeLabel}` : 'On Location');
      return;
    }

    this.roomContainer.setVisible(true);
    this.followContainer.setVisible(false);

    // Never duplicate hero: hide hero in room whenever away on an off-home shift/drill
    if (isAway) {
      this.heroImg.setVisible(false);
      return;
    }

    this.heroImg.setVisible(true);
    if (snap.activeCategory === 'rest') {
      this.heroImg.setTexture('hero_rest').setPosition(151, this.heroBaseY = 301).setDepth(28);
    } else if (snap.activeCategory === 'food') {
      this.heroImg.setTexture('hero_eat').setPosition(308, this.heroBaseY = 365).setDepth(38);
    } else if (snap.activeCategory === 'training') {
      this.heroImg.setTexture('hero_study').setPosition(390, this.heroBaseY = 360).setDepth(38);
    } else {
      this.heroImg.setTexture('hero_idle').setPosition(304, this.heroBaseY = 360).setDepth(38);
    }
  }

  update(_time: number, delta: number): void {
    if (!this.isReady || !this.sys || !this.sys.isActive() || this.latestSnapshot?.reducedMotion || this.systemMotion.matches) return;
    this.floatTweenTime += delta * 0.003;
    if (this.heroImg.visible) {
      const bob = Math.sin(this.floatTweenTime) * 1.4;
      this.heroImg.y = Math.round(this.heroBaseY + bob);
    }
  }
}
