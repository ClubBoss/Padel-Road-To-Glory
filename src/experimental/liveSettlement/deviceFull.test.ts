import { describe, expect, it } from 'vitest';
import { newGame } from '../../../scripts/economy-pilot/playable';
import { BASE_SEED } from '../../../scripts/economy-pilot/trace';
import { MemoryAuthority } from './authority';
import { CANDIDATE_SLOT } from './candidateSave';

class Full extends MemoryAuthority {
  fail?: DOMException;
  override async commit(...args: Parameters<MemoryAuthority['commit']>) { if (this.fail) throw this.fail; return super.commit(...args); }
}
describe('a device without free space', () => {
  it('names the reason, keeps the last save and works again once there is space', async () => {
    const authority = new Full(), game = newGame(authority, 'rpg3', false, false, 2, true, true, true, true), start = await game.open(BASE_SEED);
    const before = (await authority.read(CANDIDATE_SLOT))!.payload, prepare = { type: 'prepare', args: [false, 'balanced'], courtSideV1: 'left' } as never;
    authority.fail = new DOMException('full', 'QuotaExceededError');
    expect(await game.writeSnapshot(start, prepare)).toEqual({ status: 'unavailable', full: true });
    authority.fail = new DOMException('gone', 'InvalidStateError');
    expect(await game.writeSnapshot(start, prepare)).toEqual({ status: 'unavailable' });
    expect((await authority.read(CANDIDATE_SLOT))!.payload).toBe(before);
    authority.fail = undefined;
    expect((await game.writeSnapshot(start, prepare)).status).toBe('applied');
  });
});
