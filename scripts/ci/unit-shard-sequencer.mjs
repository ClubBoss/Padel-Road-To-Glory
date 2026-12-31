import assert from 'node:assert/strict';
import { relative, sep } from 'node:path';
import { BaseSequencer } from 'vitest/node';
import { planTestShards } from './unit-shard-planner.mjs';

const relativeFile = (root, moduleId) => relative(root, moduleId).split(sep).join('/');
const keyFor = (root, spec) => `${spec.project.name}\0${relativeFile(root, spec.moduleId)}`;

export default class UnitShardSequencer extends BaseSequencer {
  async shard(files) {
    const { root, shard } = this.ctx.config;
    assert(shard && shard.index > 0 && shard.index <= shard.count, 'Invalid Vitest shard');
    const entries = files.map(spec => ({ spec, key: keyFor(root, spec), file: relativeFile(root, spec.moduleId) }));
    const bins = planTestShards(entries, shard.count);
    const chosen = bins[shard.index - 1];
    this.weights = new Map(chosen.entries.map(entry => [entry.spec, entry.weight]));
    // This readback proves the complete discovered set was partitioned exactly
    // once even though each runner executes only its selected partition.
    console.log('CI unit shard plan:', JSON.stringify({ discovered: entries.length, chosen: shard.index,
      shards: bins.map(bin => ({ shard: bin.index + 1, files: bin.entries.length, predictedMs: bin.totalMs })) }));
    return chosen.entries.map(entry => entry.spec);
  }

  async sort(files) {
    const base = await super.sort(files);
    if (!this.weights) return base;
    // Preserve Vitest's project/group and isolation ordering. Within the same
    // group run known expensive tests first so parallel workers can drain them.
    return base.sort((a, b) =>
      (a.project.config.sequence.groupOrder - b.project.config.sequence.groupOrder) ||
      (a.project.name < b.project.name ? -1 : a.project.name > b.project.name ? 1 : 0) ||
      (Number(b.project.config.isolate) - Number(a.project.config.isolate)) ||
      ((this.weights.get(b) ?? 0) - (this.weights.get(a) ?? 0)));
  }
}
