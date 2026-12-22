import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { playCareer } from '../../../scripts/economy-pilot/playable';
import { BASE_SEED } from '../../../scripts/economy-pilot/trace';
import { archiveModel, equipArchiveModel, initUpgradeTarget, legendaryDryCases, upgradeTargetEligible, upgradeTargetState, validArchive, type ArchiveCase, type ModelId } from '../bplus/archive';
import type { DeltaState } from '../w19/deltaEngine';
import { UpgradeTargetPanel } from './UpgradeTargetPanel';

const en = (a: string) => a;
async function career(variant: 1 | 2, horizon = 300): Promise<DeltaState> {
  let last: DeltaState | undefined;
  await playCareer(BASE_SEED, 'returning', 'rpg3', horizon, 'mixed', (save, n) => { if (n === horizon) last = save.delta; }, [horizon], .6, 'top', undefined, false, variant);
  return last!;
}

describe('Collection Mastery TEST upgrade target', () => {
  it('turns only natural duplicates into copies of the voluntary target and replays exactly', async () => {
    const d = await career(2), p = d.archive!;
    expect(p.upgradeTargetV1).toBe(2);
    expect(validArchive(d)).toBe(true);
    const changed = p.cases.filter(c => c.draws.some(x => x.protection === 'target' || x.protection === 'target-pity'));
    expect(changed.length).toBeGreaterThan(0);
    for (const c of changed) {
      expect(c.kind).toBe('sport');
      const tgt = c.kind === 'sport' ? c.upgradeTarget : undefined;
      for (const x of c.draws) if (x.protection === 'target' || x.protection === 'target-pity') { expect(x.id).toBe(tgt); expect(x.duplicate).toBe(true); }
    }
    // A forged target on a settled receipt fails replay.
    const first = p.cases.find(c => c.kind === 'sport' && c.upgradeTarget)!;
    const other = p.owned.find(id => first.kind === 'sport' && id !== first.upgradeTarget && archiveModel(id).tier === first.tier) as ModelId;
    expect(validArchive({ ...d, archive: { ...p, cases: p.cases.map(c => c === first ? { ...c, upgradeTarget: other } as ArchiveCase : c) } })).toBe(false);
  }, 300_000);

  it('locks the target until its next item level; switching equipment changes nothing', async () => {
    const d = await career(2), p = d.archive!, active = upgradeTargetState(p);
    if (!active) return;
    const tier = archiveModel(active.target).tier;
    expect(upgradeTargetEligible(p, active.target, tier)).toBe(true);
    for (const id of p.owned) if (id !== active.target) expect(upgradeTargetEligible(p, id, archiveModel(id).tier)).toBe(false);
    const swap = p.owned.find(id => p.equipped[archiveModel(id).slot] !== id)!;
    const swapped = equipArchiveModel(d, swap, p.revision);
    expect(upgradeTargetState(swapped.archive!)).toEqual(active);
  }, 300_000);

  it('variant A never applies the protection; target draws do not reset the Legendary guarantee', async () => {
    const d = await career(1), p = d.archive!;
    expect(p.cases.some(c => c.draws.some(x => x.protection === 'target-pity'))).toBe(false);
    const base = p.cases.find(c => c.kind === 'sport' && c.tier === 4) ?? p.cases[0]!;
    const legendaryCopy: ArchiveCase = { ...base, kind: 'sport', tier: 4, draws: [{ id: '4:jersey:legendary', duplicate: true, protection: 'target' }] } as ArchiveCase;
    expect(legendaryDryCases({ ...p, cases: [legendaryCopy, legendaryCopy] }, 4)).toBe(2);
  }, 300_000);

  it('arms only a fresh RPG3 pilot archive and never with Duplicate Focus', async () => {
    const d = await career(1, 12);
    expect(initUpgradeTarget(d, 2)).toBe(d);
    const p = d.archive!;
    const fresh = { ...d, matchSeq: 0, archive: { ...p, cases: [], revision: 0, upgradeTargetV1: undefined } } as DeltaState;
    delete (fresh.archive as { upgradeTargetV1?: 1 }).upgradeTargetV1;
    expect(initUpgradeTarget(fresh, 2).archive?.upgradeTargetV1).toBe(2);
    expect(initUpgradeTarget({ ...fresh, archive: { ...fresh.archive!, duplicateFocusV1: 1 } }, 2)).not.toHaveProperty('archive.upgradeTargetV1');
  }, 300_000);

  it('shows the target, its level, copies and the protection counter; nothing outside the TEST', async () => {
    const d = await career(2);
    const html = renderToStaticMarkup(<UpgradeTargetPanel state={d} t={en} disabled={false} buy={() => {}} />);
    expect(html).toContain('upgrade-target'); expect(html).toContain('upgrade-target-progress'); expect(html).toContain('upgrade-target-pity');
    const plain = { ...d, archive: { ...d.archive! } };
    delete (plain.archive as { upgradeTargetV1?: 1 }).upgradeTargetV1;
    expect(renderToStaticMarkup(<UpgradeTargetPanel state={plain} t={en} disabled={false} buy={() => {}} />)).toBe('');
  }, 300_000);
});
