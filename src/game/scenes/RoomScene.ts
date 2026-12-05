import Phaser from 'phaser';
import { COASTAL_EXCHANGE, ARENA_EXCHANGE } from '../../core/world/worldJourney';
import { HOME_ART } from '../assets/housingArt';
import {
  ATHLETE_SHEET, FEET_Y, FRAME_HEIGHT, FRAME_WIDTH, athleteFrame, heroArt, type AthletePose,
} from '../assets/livingAthleteArt';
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

const LOCATIONS = {
  cafe: { x: 216, y: 363, frames: ['barista', 'work_reach'] },
  gym: { x: 310, y: 380, frames: ['lift', 'lift_high'] },
  park: { x: 277, y: 368, frames: ['run', 'run_stride'] },
  street: { x: 327, y: 371, frames: ['run_stride', 'run'] },
  court: { x: 337, y: 352, frames: ['ready', 'swing', 'step'] },
} as const;

const ATHLETE_TEXTURE = 'living-athlete';
const RACKET_TRIM = {
  starter: 0x9fadc1, light_control: 0x8df3d3, balanced_hybrid: 0xf9be68, heavy_power: 0xf4866f,
};

export class RoomScene extends Phaser.Scene {
  private unsubscribe?: () => void;
  private latestSnapshot: RoomSceneSnapshot | null = null;
  private procTextures?: PadelProceduralTextures;
  private isReady = false;

  private shell!: Phaser.GameObjects.Image;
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
  private heroImg!: Phaser.GameObjects.Sprite;
  private homeShadow!: Phaser.GameObjects.Ellipse;
  private followBgImg!: Phaser.GameObjects.Image;
  private followHero!: Phaser.GameObjects.Sprite;
  private scenePartner!: Phaser.GameObjects.Sprite;
  private roomDetails!: Phaser.GameObjects.Graphics;
  private courtBall!: Phaser.GameObjects.Arc;
  private racketTrim!: Phaser.GameObjects.Rectangle;
  private travelOrigin?: { x: number; y: number };
  private homeTarget = { x: 304, y: 360 };
  private decorationKey = '';
  private followShadow!: Phaser.GameObjects.Ellipse;
  private eveningTint!: Phaser.GameObjects.Rectangle;
  private careerDisplay!: Phaser.GameObjects.Graphics;
  private poseTime = 0;
  private frames: readonly AthletePose[] = ['idle'];
  private lastPoseKey = '';
  private readonly systemMotion = window.matchMedia('(prefers-reduced-motion: reduce)');


  constructor() {
    super('RoomScene');
  }

  preload(): void {
    for (const [home, src] of Object.entries(HOME_ART)) this.load.image('home_' + home, src);
    this.load.spritesheet(ATHLETE_TEXTURE, ATHLETE_SHEET, { frameWidth: FRAME_WIDTH, frameHeight: FRAME_HEIGHT });
    for (const location of Object.keys(LOCATIONS)) {
      this.load.image('w08_' + location, location === 'court' ? '/assets/w13/municipal-training.png' : '/assets/w08/' + location + '.webp');
    }
    this.load.image('w11_coastal', '/assets/w13/coastal-training.png');
    this.load.image('w11_arena', '/assets/w13/arena-training.png');
    this.load.image('club_shop', '/assets/w13/pro-shop.png');
    for (const asset of ROOM_SPRITE_ASSETS.filter(asset => !/^(vignette_|hero_|room_shell$)/.test(asset.id))) {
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
    this.shell = this.add
      .image(STAGE_W / 2, STAGE_H / 2, 'home_spare_room')
      .setOrigin(0.5, 0.5)
      .setDepth(10);
    this.roomContainer.add(this.shell);
    this.roomDetails = this.add.graphics();
    this.roomContainer.add(this.roomDetails);

    // 2. Wall-mounted Padel Racket Rack on upper-left solid wall (clear of window curtains)
    this.racketRackImg = this.add
      .image(170, 141, this.procTextures.racketWall.starter)
      .setOrigin(0.5, 0.5)
      .setScale(1.28)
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
    this.homeShadow = this.add.ellipse(305, 360, 46, 12, 0x231a26, 0.48);
    this.heroImg = this.add.sprite(305, 360, ATHLETE_TEXTURE).setOrigin(0.5, FEET_Y / FRAME_HEIGHT).setScale(1.62);
    this.roomContainer.add([this.homeShadow, this.heroImg]);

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

    this.followBgImg = this.add.image(STAGE_W / 2, STAGE_H / 2, 'w08_cafe');
    this.followShadow = this.add.ellipse(216, 363, 46, 12, 0x16252c, 0.55);
    this.followHero = this.add.sprite(216, 363, ATHLETE_TEXTURE).setOrigin(0.5, FEET_Y / FRAME_HEIGHT).setScale(2.05);
    this.scenePartner = this.add.sprite(217, 210, ATHLETE_TEXTURE).setOrigin(.5, FEET_Y / FRAME_HEIGHT).setScale(1.55);
    this.courtBall = this.add.circle(0, 0, 4, 0xefeb91).setStrokeStyle(1, 0x242f33);
    this.racketTrim = this.add.rectangle(0, 0, 7, 3, RACKET_TRIM.starter);
    this.followContainer.add([this.followBgImg, this.scenePartner, this.followShadow, this.followHero, this.racketTrim, this.courtBall]);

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
    this.shell.setTexture('home_' + snap.home);
    this.pcImg.setVisible(snap.home === 'loft' || snap.deskTier >= 2);
    this.decorImg.setTexture(snap.decorSprite);
    this.parcelImg.setVisible(snap.hasActiveDelivery);
    this.parcelHotspot.input!.enabled = snap.hasActiveDelivery;
    const decorationKey = [snap.home, snap.bedTier, snap.trainingGearTier, snap.deskTier,
      snap.leaguePlayed, snap.careerSeasons, snap.careerMedals, snap.regionalTitles, snap.eliteTitles].join(':');
    if (this.decorationKey !== decorationKey) {
      this.decorationKey = decorationKey;
      this.drawRoomDetails(snap);
    }

    const isEvening = snap.clockHour >= 19 || snap.clockHour < 6;
    this.eveningTint.setAlpha(isEvening ? 0.14 : 0.04);
    this.updateVenue(snap);
  }

  private drawRoomDetails(snap: RoomSceneSnapshot): void {
    const detail = this.roomDetails.clear();
    if (snap.home === 'spare_room') {
      detail.fillStyle(0x463a45, .76).fillRect(345, 168, 48, 33);
      detail.fillStyle(0x624f54).fillRect(349, 171, 39, 9).fillRect(355, 181, 27, 15);
      detail.fillStyle(0x916b52).fillRect(362, 177, 15, 4);
    } else {
      const loft = snap.home === 'loft';
      detail.fillStyle(loft ? 0x963e35 : 0x456064, .88)
        .fillPoints([[110, 374], [337, 374], [367, 415], [88, 415]]
          .map(([x, y]) => new Phaser.Math.Vector2(x, y)), true);
      detail.fillStyle(loft ? 0xe6aa6a : 0x92b6a7, .8)
        .fillRect(109, 380, 232, 3).fillRect(98, 406, 257, 3);
      if (loft) detail.fillStyle(0xd49560, .75).fillRect(218, 387, 19, 15).fillRect(226, 383, 4, 23);
    }
    if (snap.trainingGearTier === 2) {
      detail.fillStyle(0x1d3842).fillRect(347, 347, 71, 35);
      detail.fillStyle(0x73a99d).fillRect(347, 347, 71, 3).fillRect(347, 378, 71, 3);
    }
    if (snap.deskTier === 2) {
      detail.fillStyle(0x352732).fillRect(438, 217, 65, 43);
      detail.fillStyle(0xb88759).fillRect(441, 220, 59, 37);
      detail.fillStyle(0x436b65).fillRect(444, 223, 53, 31);
      detail.lineStyle(2, 0xa9c5ae).strokeRect(454, 228, 32, 20).lineBetween(470, 228, 470, 248);
    }

    this.careerDisplay.clear();
    if (snap.leaguePlayed > 0) {
      // Wall display shifted cleanly right of the Kit room pin (x: 254..352) so pins never obscure earned memorabilia.
      const hasTitles = snap.regionalTitles + snap.eliteTitles > 0;
      const shelfX = 254;
      const shelfY = 104;
      const shelfW = hasTitles ? 98 : 74;

      // Subtle warm wall glow for champions / trophy winners
      if (snap.eliteTitles > 0) {
        this.careerDisplay.fillStyle(0xf7d496, 0.14).fillRect(shelfX - 6, shelfY - 6, shelfW + 12, 46);
      }

      // Framed wooden display backing + shelf rail
      this.careerDisplay.fillStyle(0x18252c, 0.88).fillRect(shelfX, shelfY, shelfW, 34);
      this.careerDisplay.lineStyle(1, hasTitles ? 0xe8a449 : 0x8a6d52, 0.9).strokeRect(shelfX, shelfY, shelfW, 34);
      this.careerDisplay.fillStyle(0x6c5242).fillRect(shelfX + 3, shelfY + 28, shelfW - 6, 4);

      // Club Matchday Pennant (earned on first league match)
      this.careerDisplay.fillStyle(0x3a7a68).fillRect(shelfX + 8, shelfY + 7, 14, 17);
      this.careerDisplay.fillStyle(0xf7d496).fillRect(shelfX + 10, shelfY + 9, 10, 4);
      this.careerDisplay.fillStyle(0xfff1dd).fillRect(shelfX + 13, shelfY + 15, 4, 6);

      // Season Completion Plaque
      if (snap.careerSeasons > 0) {
        this.careerDisplay.fillStyle(0x926c4c).fillRect(shelfX + 27, shelfY + 9, 10, 16);
        this.careerDisplay.fillStyle(0xa8d4c4).fillRect(shelfX + 29, shelfY + 11, 6, 10);
      }

      // Career Win Medals (1 per 3 wins, up to 3)
      for (let n = 0; n < snap.careerMedals; n++) {
        const mx = shelfX + 43 + n * 10;
        this.careerDisplay.fillStyle(0x5282a8).fillRect(mx + 2, shelfY + 9, 3, 8);
        this.careerDisplay.fillStyle(0xe8a449).fillRect(mx, shelfY + 16, 7, 8);
        this.careerDisplay.fillStyle(0xfde093).fillRect(mx + 2, shelfY + 18, 3, 4);
      }

      // Regional & Champions Cup Gold Trophies
      const titleCount = Math.min(2, snap.regionalTitles + snap.eliteTitles);
      for (let n = 0; n < titleCount; n++) {
        const tx = shelfX + 74 + n * 16;
        const gold = n < snap.eliteTitles ? 0xffe49c : 0xe8a449;
        this.careerDisplay.fillStyle(0x3a2d28).fillRect(tx - 1, shelfY + 23, 13, 5);
        this.careerDisplay
          .fillStyle(gold)
          .fillRect(tx + 1, shelfY + 8, 9, 8)
          .fillRect(tx + 3, shelfY + 16, 5, 4)
          .fillRect(tx + 4, shelfY + 20, 3, 4)
          .fillRect(tx - 1, shelfY + 10, 2, 5)
          .fillRect(tx + 10, shelfY + 10, 2, 5);
      }
    }

  }

  private updateVenue(snap: RoomSceneSnapshot): void {
    const location = snap.activeLocation;
    const isAway = Boolean(snap.activeCategory && location !== 'home');
    const following = isAway && location !== 'home' && snap.cameraMode === 'follow_athlete';
    const shop = snap.activeActivityId === 'work_proshop_desk';
    this.game.canvas.dataset.home = snap.home;
    this.game.canvas.dataset.decor = snap.decorSprite;
    this.game.canvas.dataset.venue = following && snap.activeActivityId===COASTAL_EXCHANGE ? 'coastal_academy' : following && snap.activeActivityId===ARENA_EXCHANGE ? 'champions_arena' : following && shop ? 'pro_shop' : following ? location : 'home';
    this.roomContainer.setVisible(!following);
    this.followContainer.setVisible(following);
    this.heroImg.setVisible(!isAway);
    this.homeShadow.setVisible(!isAway && snap.activeCategory !== 'rest');

    this.racketTrim.setFillStyle(RACKET_TRIM[snap.racketStyle]);
    const poseKey = [snap.activeActivityId, snap.cameraMode, snap.kitStage, snap.scenePartner, snap.reducedMotion].join(':');
    if (poseKey === this.lastPoseKey) return;
    this.lastPoseKey = poseKey;
    this.poseTime = 0;
    const oldPosition = { x: this.heroImg.x, y: this.heroImg.y };

    if (following) {
      const scene = LOCATIONS[location];
      const academy=snap.activeActivityId===COASTAL_EXCHANGE;
      const arena=snap.activeActivityId===ARENA_EXCHANGE;
      this.followBgImg.setTexture(shop ? 'club_shop' : academy ? 'w11_coastal' : arena ? 'w11_arena' : 'w08_' + location);
      this.followBgImg.setDisplaySize(academy || arena || location === 'court' ? STAGE_W : 672, STAGE_H);
      this.followHero.setPosition(shop ? 243 : academy ? 274 : arena ? 310 : scene.x, shop ? 358 : academy || arena ? 388 : scene.y);
      this.followShadow.setPosition(this.followHero.x,this.followHero.y);
      this.frames = shop ? ['study', 'work_reach'] : snap.activeCategory === 'food' ? ['eat', 'eat_sip']
        : snap.activeActivityId === 'rest_club_social' ? ['idle', 'wave', 'breathe']
        : snap.activeCategory === 'rest' ? ['stretch', 'idle'] : scene.frames;
    } else if (snap.activeCategory === 'rest') {
      this.heroImg.setPosition(151, 310);
      this.frames = ['rest', 'rest_breathe'];
    } else if (snap.activeCategory === 'food') {
      this.heroImg.setPosition(308, 365);
      this.frames = ['eat', 'eat_sip'];
    } else if (snap.activeActivityId === 'train_home_ball_control') {
      this.heroImg.setPosition(305, 360);
      this.frames = ['ready', 'swing', 'reset'];
    } else if (snap.activeCategory === 'training') {
      this.heroImg.setPosition(390, 360);
      this.frames = snap.activeActivityId === 'train_strength_circuit'
        ? ['lift', 'lift_high'] : ['study', 'breathe'];
    } else {
      this.heroImg.setPosition(304, 360);
      this.frames = ['idle', 'breathe'];
    }
    this.homeTarget = { x: this.heroImg.x, y: this.heroImg.y };
    this.travelOrigin = !isAway && !snap.reducedMotion && !this.systemMotion.matches
      && (oldPosition.x !== this.homeTarget.x || oldPosition.y !== this.homeTarget.y)
      ? oldPosition : undefined;
    this.scenePartner.setVisible(following && snap.scenePartner !== null);
    this.drawPose(snap.kitStage, 0);
  }

  private drawPose(kitStage: number, index: number): void {
    const sprite = this.followContainer.visible ? this.followHero : this.heroImg;
    const walking = this.travelOrigin && this.poseTime < 520;
    const pose = walking ? (this.poseTime < 260 ? 'run_stride' : 'run') : this.frames[index] ?? 'idle';
    if (!this.followContainer.visible) {
      const mix = Math.min(1, this.poseTime / 520);
      const origin = walking ? this.travelOrigin ?? this.homeTarget : this.homeTarget;
      this.heroImg.setPosition(
        origin.x + (this.homeTarget.x - origin.x) * mix,
        origin.y + (this.homeTarget.y - origin.y) * mix,
      );
      this.homeShadow.setPosition(this.heroImg.x, this.heroImg.y);
    }
    const snap = this.latestSnapshot;
    if (snap?.scenePartner && this.scenePartner.visible) {
      const partnerPose = snap.activeCategory === 'rest' ? (index === 0 ? 'wave' : 'idle') : index === 0 ? 'swing' : 'ready';
      this.scenePartner.setFrame(athleteFrame(snap.scenePartner, partnerPose).index);
    }
    const drilling = this.followContainer.visible && snap?.activeLocation === 'court' && (snap.activeCategory === 'training' || snap.activeActivityId === 'work_club_clinic');
    this.courtBall.setVisible(drilling);
    this.racketTrim.setVisible(drilling && (pose === 'ready' || pose === 'swing' || pose === 'step'));
    this.racketTrim.setPosition(this.followHero.x + (pose === 'swing' ? 35 : pose === 'step' ? 20 : 26),
      this.followHero.y - (pose === 'swing' ? 58 : 53));
    if (drilling) {
      const t = ((this.poseTime + 720) % 1080) / 1080;
      const flight = Math.sin(Math.PI * t);
      this.courtBall.setPosition(this.followHero.x + 24 - 60 * flight, this.followHero.y - 36 - 160 * flight);
    }
    const frame = athleteFrame(heroArt(kitStage), pose).index;
    if (String(sprite.frame.name) !== String(frame)) sprite.setFrame(frame);
    if (this.game.canvas.dataset.athletePose !== pose) this.game.canvas.dataset.athletePose = pose;
  }

  update(_time: number, delta: number): void {
    const snap = this.latestSnapshot;
    if (!this.isReady || !this.sys.isActive() || !snap) return;
    const still = snap.reducedMotion || this.systemMotion.matches;
    if (still) this.travelOrigin = undefined;
    this.poseTime = still ? 0 : this.poseTime + delta;
    this.drawPose(snap.kitStage, Math.floor(this.poseTime / 360) % this.frames.length);
  }
}
