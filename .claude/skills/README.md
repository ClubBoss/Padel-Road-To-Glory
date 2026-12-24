# Agent skills

Project skills for Claude Code (and other agents that read `.claude/skills`). An agent sees only each skill's short description until it loads the skill, so keep this folder small: every description is read at the start of every session.

## Phaser 4 skills (13 of 33)

Copied unchanged from the official Phaser repository, folder `skills/` at commit f23171b (2026-12-10), MIT licence: see `PHASER-SKILLS-LICENSE.md`. Source: https://github.com/phaserjs/phaser

They are checked against Phaser 4.3.0. This project uses Phaser 4.2.1 (bun.lock), so an API the skill marks as "4.3" or "new in 4.3" may not exist here yet; check `node_modules/phaser/types/phaser.d.ts` before using it.

Phaser covers the room scene (`src/game/scenes/RoomScene.ts`, `src/ui/components/PhaserCanvasHost.tsx`). The match renderer (`src/experimental/integratedMatch/PadelMatchRenderer.ts`) is Canvas 2D and does not use Phaser.

Included: phaser4-core (start here), v4-new-features, game-setup-and-config, scale-and-responsive, scenes, loading-assets, sprites-and-images, graphics-and-shapes, groups-and-containers, cameras, tweens, animations, input-keyboard-mouse-touch.

Left out (not used by the game today): physics, tilemaps, lighting, world3d, particles, filters and post-FX, masks, render textures, audio, text, curves, data manager, events, time, geometry, custom rendering, actions, v3-to-v4 migration. `phaser4-core` links to some of them; add a folder from the source when a task needs it.

To update: copy the same folders from a newer Phaser release and update the commit and version above.
