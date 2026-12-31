// CI-only overlay: reuse the entire normal Vite/Vitest config, changing only
// the sequencer for the six full-suite shards. Local tests and the separate
// daily-career gate keep the existing default config unchanged.
import { defineConfig, mergeConfig } from 'vitest/config';
import base from '../../vite.config.ts';
import UnitShardSequencer from './unit-shard-sequencer.mjs';

export default defineConfig(env => mergeConfig(base(env), {
  test: { sequence: { sequencer: UnitShardSequencer } },
}));
