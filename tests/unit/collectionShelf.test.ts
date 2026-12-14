import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ARCHIVE_MODELS, ARCHIVE_SLOTS } from '../../src/experimental/bplus/archive';
import { kitSource } from '../../src/experimental/waveX2/PlaytestKit';

describe('living collection art coverage', () => {
  it('uses only existing runtime assets or the intentional slot icon', () => {
    const slots = new Set<string>();
    expect(new Set(ARCHIVE_MODELS.map(model => model.id)).size).toBe(84);
    for (const { id, slot } of ARCHIVE_MODELS) {
      slots.add(slot);
      const src = kitSource({ id, slot });
      if (slot === 'shorts' || slot === 'shoes') expect(src).toBeUndefined();
      else expect(src && existsSync('public' + src), id + ': ' + src).toBe(true);
    }
    expect([...slots].sort()).toEqual([...ARCHIVE_SLOTS].sort());
  });
});
