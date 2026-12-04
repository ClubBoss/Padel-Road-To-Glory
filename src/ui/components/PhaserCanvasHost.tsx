import { useEffect, useRef, useState } from 'react';
import { STAGE_H, STAGE_W } from '../../game/assets/spriteCatalog';
import { gameBridge } from '../../game/bridge/gameBridge';

interface PhaserCanvasHostProps {
  className?: string;
  label: string;
}

/**
 * Lazy-loaded Phaser 4 canvas host for RoomScene (Athlete Home).
 * Strictly pixelArt nearest-neighbor scaled inside a 576x448 stage, with an instant cozy placeholder
 * until the Phaser scene signals ready so players never see a blank dark rectangle during boot.
 */
export function PhaserCanvasHost({ className = '', label }: PhaserCanvasHostProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [sceneReady, setSceneReady] = useState(false);

  useEffect(() => {
    setSceneReady(false);
    let cancelled = false;
    let game: import('phaser').Game | null = null;

    const unsubReady = gameBridge.subscribeSceneReady(() => {
      if (!cancelled) {
        setSceneReady(true);
      }
    });

    async function mountPhaser() {
      const PhaserMod = await import('phaser');
      const Phaser = PhaserMod.default ?? PhaserMod;
      const { RoomScene } = await import('../../game/scenes/RoomScene');

      if (cancelled || !hostRef.current) return;

      game = new Phaser.Game({
        type: Phaser.AUTO,
        parent: hostRef.current,
        width: STAGE_W,
        height: STAGE_H,
        backgroundColor: '#161420',
        pixelArt: true,
        antialias: false,
        roundPixels: true,
        scale: {
          mode: Phaser.Scale.FIT,
          autoCenter: Phaser.Scale.CENTER_BOTH,
        },
        input: {
          windowEvents: false,
        },
        scene: [RoomScene],
      });
    }

    void mountPhaser();

    return () => {
      cancelled = true;
      unsubReady();
      if (game) {
        game.destroy(true);
        game = null;
      }
    };
  }, []);

  return (
    <div
      data-testid="room-phaser-host"
      data-phaser-ready={sceneReady ? 'true' : 'false'}
      role="group"
      aria-label={label}
      className={`relative w-full aspect-[576/448] overflow-hidden select-none bg-[#161420] ${className}`}
    >
      <div ref={hostRef} className="w-full h-full" />
      {!sceneReady && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#161420] text-[#B5ABA0]"
        >
          <div className="w-8 h-8 rounded-full border-2 border-[#E8A449]/35 border-t-[#E8A449] animate-spin" />
          <span className="text-xs font-medium tracking-wide">
            Entering Athlete Room…
          </span>
        </div>
      )}
    </div>
  );
}
