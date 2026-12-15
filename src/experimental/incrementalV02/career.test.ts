import { describe, expect, it } from 'vitest';
import { MemoryAuthority } from '../liveSettlement/authority';
import { CandidateCareer } from '../liveSettlement/candidateCareer';
import { CANDIDATE_SLOT, decodeCandidate, encodeCandidate } from '../liveSettlement/candidateSave';
import { preparedLiveSetup } from '../liveSettlement/deltaAdapter';
import { playLiveSet } from '../liveSettlement/driver';
import { CONVERGENCE_SCALE } from '../livePractice/sportingSetup';
import { incExtension, type IncSave } from './extension';
import { inc2Carry, inc2Enabled, inc2Ladder, INC2_CAREER_DB, INC2_CUP_DB } from './flag';

const now = 1796800400000;
const CHAIN = 'finish=1&beta=1&living=1&integrity=1&legacies=1&convergence=1&closure=1&experience=1&quickwins=1&premium2=1&complete=1&grand=1&floors=1&wave1=1&continuous=1&next=1&follow=1&journeys=1&outcomes=1';

describe('inc2 flag', () => {
  it('is off by default and only on /playtest with the full isolated chain', () => {
    expect(inc2Enabled('', '/playtest')).toBe(false);
    expect(inc2Enabled('?' + CHAIN, '/playtest')).toBe(false);
    expect(inc2Enabled('?inc2=1', '/playtest')).toBe(false);
    expect(inc2Enabled('?' + CHAIN + '&inc2=1', '/career/live')).toBe(false);
    expect(inc2Enabled('?' + CHAIN + '&inc2=1', '/playtest')).toBe(true);
    expect(inc2Carry('?' + CHAIN + '&inc2=1&inc2ladder=160')).toBe('&inc2=1&inc2ladder=160');
    expect(inc2Carry('?' + CHAIN)).toBe('');
    expect(inc2Ladder('?inc2ladder=160')).toBe('control-160');
    expect(inc2Ladder('')).toBe('phase2-200');
    expect(INC2_CAREER_DB).toBe('padel_int02_lead_career_v1');
    expect(INC2_CUP_DB).toBe('padel_int02_lead_cup_v1');
  });
});

describe('V0.2 extension on the disposable career authority', () => {
  it('without the extension the career never writes an inc block and rejects extension commands', async () => {
    const career = new CandidateCareer(new MemoryAuthority(), true, true);
    const s0 = await career.open(now);
    expect(await career.write(s0, { type: 'ext', op: { op: 'collect' } })).toBe('rejected');
    const res = await career.writeSnapshot(s0, { type: 'advance', now: now + 5000 });
    expect(res.status).toBe('applied');
    expect((res.status === 'applied' && (res.snapshot.save as IncSave).inc)).toBeUndefined();
  });

  it('a real live set pays fans exactly once, even when settlement is raced', async () => {
    const au = new MemoryAuthority();
    const career = new CandidateCareer(au, true, true, incExtension('phase2-200'));
    const s0 = await career.open(now);
    const tick = await career.writeSnapshot(s0, { type: 'advance', now: now + 1000 });
    expect(tick.status).toBe('applied');
    expect(await career.write(await career.open(), { type: 'prepare', args: [false, 'balanced'] })).toBe('applied');
    const prep = await career.open();
    const setup = preparedLiveSetup(prep.save.delta, prep.save.rpg)!;
    const done = playLiveSet(setup, CONVERGENCE_SCALE, 'idle');
    const results = await Promise.all([career.settle(done, prep.save.reservation!), career.settle(done, prep.save.reservation!)]);
    expect(results.map(r => r.status).sort()).toEqual(['applied', 'duplicate']);
    const after = (await career.open()).save as IncSave;
    expect(after.delta.matchSeq).toBe(1);
    expect(after.inc!.fans).toBe(after.delta.wins === 1 ? 6 : 2);
    expect(after.inc!.seen.matchSeq).toBe(1);
    // Later ticks never re-award the same match.
    const later = await career.writeSnapshot(await career.open(), { type: 'advance', now: now + 120_000 });
    expect(later.status === 'applied' && (later.snapshot.save as IncSave).inc!.fans).toBe(after.inc!.fans);
  });

  it('rollback: the flag-off code opens a V0.2 save, keeps the block untouched and its own rules intact', async () => {
    const au = new MemoryAuthority();
    const v02 = new CandidateCareer(au, true, true, incExtension('phase2-200'));
    const a = await v02.open(now);
    await v02.writeSnapshot(a, { type: 'advance', now: now + 1000 });
    const withInc = (await v02.open()).save as IncSave;
    expect(withInc.inc).toBeDefined();
    const old = new CandidateCareer(au, true, true);
    const opened = await old.open();
    expect(await old.write(opened, { type: 'train', axis: 'agility' })).toBe('applied');
    const row = await au.read(CANDIDATE_SLOT);
    const rolled = decodeCandidate(row!.payload) as IncSave;
    expect(rolled.inc).toEqual(withInc.inc);
    expect(rolled.delta.development!.home?.axis).toBe('agility');
    // Re-enabling resumes from the preserved block (the drill earns its normal effort plus the trainer bonus, here 0 at level 1).
    const back = await v02.writeSnapshot(await v02.open(), { type: 'advance', now: now + 62_000 });
    expect(back.status).toBe('applied');
    expect(back.status === 'applied' && (back.snapshot.save as IncSave).inc!.seen.clockMs).toBe(now + 62_000);
  });
});

describe('INT-02 isolated writes', () => {
  it('does not apply pre-click idle time to a newly started content action', async () => {
    const career = new CandidateCareer(new MemoryAuthority(), true, true, incExtension('phase2-200'));
    await career.write(await career.open(now), { type: 'advance', now: now + 1000 });
    const started = await career.writeSnapshot(await career.open(), { type: 'ext', op: { op: 'content' } }, now + 91_000);
    expect(started.status).toBe('applied');
    const opened = (await career.open()).save as IncSave;
    expect(opened.inc!.content?.remainingMs).toBe(60_000);
    expect(opened.inc!.fans).toBe(0);
  });

  it('does not advance or reset a newer extension through the career authority', async () => {
    const authority = new MemoryAuthority();
    const career = new CandidateCareer(authority, true, true, incExtension('phase2-200'));
    const start = await career.open(now);
    const save = { ...start.save, inc: { version: 2, future: true } };
    await authority.commit(CANDIDATE_SLOT, start.row.rev, encodeCandidate(save));
    const row = (await authority.read(CANDIDATE_SLOT))!;
    await expect(career.open()).rejects.toThrow();
    expect(await career.write({save, row}, { type: 'advance', now: now + 1000 })).toBe('rejected');
    expect(await career.reset(row.rev, now + 2000)).toBe('rejected');
    expect(await authority.read(CANDIDATE_SLOT)).toEqual(row);
  });
});
