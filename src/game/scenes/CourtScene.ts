import Phaser from 'phaser';
import type { P00CourtPracticePreview } from '../../core/match/contracts';
import { STAGE_H, STAGE_W } from '../assets/spriteCatalog';
import { gameBridge } from '../bridge/gameBridge';

/**
 * P00 Padel Doubles Court Scene (Visual Architecture Preview).
 * Renders a crisp pixel-art 2x2 padel court (blue turf, glass walls, center net,
 * twilight court lights, 4 doubles athletes reflecting the player's actual chosen side
 * and partner, and an honest P00 Practice Preview header).
 *
 * Strictly NO physics match simulation or rewards here — authoritative doubles match
 * simulation is scheduled for P01 (Match Fun Lab).
 */
export class CourtScene extends Phaser.Scene {
  private unsubscribe?: () => void;
  private isReady = false;

  private playerMarker!: Phaser.GameObjects.Container;
  private partnerMarker!: Phaser.GameObjects.Container;
  private oppLeftMarker!: Phaser.GameObjects.Container;
  private oppRightMarker!: Phaser.GameObjects.Container;
  private ballDot!: Phaser.GameObjects.Arc;
  private playerLabel!: Phaser.GameObjects.Text;
  private partnerLabel!: Phaser.GameObjects.Text;
  private sideFitText!: Phaser.GameObjects.Text;
  private animPhase = 0;

  constructor() {
    super('CourtScene');
  }

  create(): void {
    this.cameras.main.setBackgroundColor('#141826');

    const g = this.add.graphics();

    // Soft twilight arena perimeter
    g.fillStyle(0x181d2f, 1);
    g.fillRect(0, 0, STAGE_W, STAGE_H);

    // Outer padel court deck (warm dark apron)
    g.fillStyle(0x23293f, 1);
    g.fillRoundedRect(38, 42, STAGE_W - 76, STAGE_H - 84, 14);

    // Panoramic glass wall backings (top & bottom crystal blue glass)
    g.fillStyle(0x4679a8, 0.34);
    g.fillRect(58, 52, STAGE_W - 116, 16);
    g.fillRect(58, STAGE_H - 68, STAGE_W - 116, 16);

    // Side wire-mesh & glass borders
    g.lineStyle(4, 0x7cb6e6, 0.85);
    g.strokeRect(58, 68, STAGE_W - 116, STAGE_H - 136);

    // Crisp classic blue padel artificial turf
    const cx = 62;
    const cy = 72;
    const cw = STAGE_W - 124;
    const ch = STAGE_H - 144;
    g.fillStyle(0x1f629c, 1);
    g.fillRect(cx, cy, cw, ch);

    // Subtle turf stripe bands
    g.fillStyle(0x256ead, 0.55);
    for (let i = 0; i < 6; i += 2) {
      g.fillRect(cx, cy + i * (ch / 6), cw, ch / 6);
    }

    // White court lines (service lines & center service line)
    g.lineStyle(3, 0xf2f6fa, 0.92);
    g.strokeRect(cx + 2, cy + 2, cw - 4, ch - 4);
    // Top & bottom service boxes
    const topServiceY = cy + 68;
    const botServiceY = cy + ch - 68;
    g.lineBetween(cx + 2, topServiceY, cx + cw - 2, topServiceY);
    g.lineBetween(cx + 2, botServiceY, cx + cw - 2, botServiceY);
    g.lineBetween(STAGE_W / 2, topServiceY, STAGE_W / 2, botServiceY);

    // Center net + metal net posts
    const netY = STAGE_H / 2;
    g.fillStyle(0x10131e, 0.45);
    g.fillRect(cx - 4, netY + 3, cw + 8, 6);
    g.lineStyle(4, 0xf5efe6, 1);
    g.lineBetween(cx - 8, netY, cx + cw + 8, netY);
    // Net mesh vertical stitches
    g.lineStyle(1, 0xd4dbe6, 0.5);
    for (let x = cx + 8; x < cx + cw; x += 14) {
      g.lineBetween(x, netY - 3, x, netY + 3);
    }
    // Net posts
    g.fillStyle(0xe8a449, 1);
    g.fillRect(cx - 12, netY - 6, 8, 12);
    g.fillRect(cx + cw + 4, netY - 6, 8, 12);

    // Subtle corner floodlight warm glows
    g.fillStyle(0xf5d491, 0.07);
    g.fillCircle(62, 72, 48);
    g.fillCircle(STAGE_W - 62, 72, 48);
    g.fillCircle(62, STAGE_H - 72, 48);
    g.fillCircle(STAGE_W - 62, STAGE_H - 72, 48);

    // Side orientation labels on your half (bottom)
    this.add
      .text(cx + cw * 0.25, cy + ch - 18, 'LEFT · REVÉS', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#DCEEFF',
        resolution: 2,
      })
      .setOrigin(0.5);
    this.add
      .text(cx + cw * 0.75, cy + ch - 18, 'RIGHT · DRIVE', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#DCEEFF',
        resolution: 2,
      })
      .setOrigin(0.5);

    // Top banner (truthful P00 Court Preview disclosure)
    this.add
      .text(STAGE_W / 2, 22, 'MUNICIPAL COURT 2 · DOUBLES FORMATION', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#E8A449',
        resolution: 2,
      })
      .setOrigin(0.5);

    this.sideFitText = this.add
      .text(STAGE_W / 2, STAGE_H - 22, 'Formation preview · Free practice available', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '13px',
        color: '#D4C9BC',
        resolution: 2,
      })
      .setOrigin(0.5);

    // Build 4 crisp pixel-art athlete tokens (2 opponents top, Your pair bottom)
    const mkPlayer = (
      x: number,
      y: number,
      shirtColor: number,
      ringColor: number,
      label: string,
    ): { container: Phaser.GameObjects.Container; text: Phaser.GameObjects.Text } => {
      const container = this.add.container(x, y);
      const shadow = this.add.ellipse(0, 14, 30, 12, 0x0b1220, 0.45);
      const ring = this.add.circle(0, 0, 16, ringColor, 0.25).setStrokeStyle(2, ringColor, 0.95);
      const body = this.add.rectangle(0, 2, 16, 14, shirtColor).setStrokeStyle(2, 0x14131a);
      const head = this.add.circle(0, -10, 7, 0xf5c9a3).setStrokeStyle(2, 0x14131a);
      const racket = this.add.ellipse(12, -2, 8, 11, 0xe8a449).setStrokeStyle(1.5, 0x14131a);
      const text = this.add
        .text(0, 26, label, {
          fontFamily: 'system-ui, sans-serif',
          fontSize: '13px',
          fontStyle: 'bold',
          color: '#F5EFE6',
          backgroundColor: '#14131AE6',
          padding: { x: 7, y: 2 },
          resolution: 2,
        })
        .setOrigin(0.5);
      container.add([shadow, ring, body, head, racket, text]);
      return { container, text };
    };

    const oppL = mkPlayer(STAGE_W * 0.34, 148, 0xc95252, 0xe37a74, 'Club Rival A');
    const oppR = mkPlayer(STAGE_W * 0.66, 148, 0xb54454, 0xe37a74, 'Club Rival B');
    this.oppLeftMarker = oppL.container;
    this.oppRightMarker = oppR.container;

    const hero = mkPlayer(STAGE_W * 0.34, 294, 0x4ea87e, 0xe8a449, 'You');
    const partner = mkPlayer(STAGE_W * 0.66, 294, 0x5b9bd5, 0x7ab8ec, 'Partner');
    this.playerMarker = hero.container;
    this.partnerMarker = partner.container;
    this.playerLabel = hero.text;
    this.partnerLabel = partner.text;

    // Gentle practice rally ball dot
    this.ballDot = this.add.circle(STAGE_W / 2, STAGE_H / 2, 5, 0xd9e84e).setStrokeStyle(1.5, 0x14131a);

    this.isReady = true;
    this.unsubscribe = gameBridge.subscribeCourtSnapshot((snap) => {
      this.applyPreview(snap);
    });
    gameBridge.emitSceneReady('court');

    const teardown = () => {
      this.unsubscribe?.();
      this.unsubscribe = undefined;
      this.isReady = false;
    };
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, teardown);
    this.events.once(Phaser.Scenes.Events.DESTROY, teardown);
  }

  private applyPreview(snap: P00CourtPracticePreview): void {
    if (!this.isReady || !this.sys || !this.sys.isActive()) return;
    const leftX = STAGE_W * 0.34;
    const rightX = STAGE_W * 0.66;

    if (snap.playerSide === 'left') {
      this.playerMarker.x = leftX;
      this.partnerMarker.x = rightX;
    } else {
      this.playerMarker.x = rightX;
      this.partnerMarker.x = leftX;
    }

    this.playerLabel.setText(`${snap.playerName} (You)`);
    this.partnerLabel.setText(`${snap.partnerName.split(' ')[0]} · ${snap.partnerNickname}`);
    this.sideFitText.setText(
      `${snap.sideFit === 'natural' ? 'Natural Pair Split' : 'Adjusted Pair Split'} · Chemistry ${snap.chemistry}/100 · Preview Only ($0)`,
    );
  }

  update(_time: number, delta: number): void {
    if (!this.isReady || !this.sys || !this.sys.isActive()) return;
    this.animPhase += delta * 0.0024;

    // Gentle idle warm-up bounce & slow diagonal warm-up volley ball
    const bob = Math.sin(this.animPhase * 2.2) * 2;
    this.playerMarker.y = 292 + bob;
    this.partnerMarker.y = 292 - bob;
    this.oppLeftMarker.y = 148 - bob;
    this.oppRightMarker.y = 148 + bob;

    const t = (Math.sin(this.animPhase) + 1) / 2;
    const bx = Phaser.Math.Linear(STAGE_W * 0.34, STAGE_W * 0.66, t);
    const by = Phaser.Math.Linear(162, 276, t);
    const arc = Math.sin(t * Math.PI) * 14;
    this.ballDot.setPosition(bx, by - arc);
  }
}
