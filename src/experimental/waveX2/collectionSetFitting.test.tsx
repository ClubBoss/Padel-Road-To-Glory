import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { ARCHIVE_SLOTS, buyArchiveCase, validArchive, type ArchiveLoadout } from '../bplus/archive';
import { createArchiveCareer } from '../v10g/sportFirst';
import { advanceDelta, canPlayChampion, improveDeltaAxis, lockDeltaTactic, prepareDeltaMatch, settleDeltaMatch, DELTA_AXES, type DeltaState } from '../w19/deltaEngine';
import { startHomeProgram } from '../v10c/development';
import { deserializeDelta, serializeDelta } from '../w19/deltaStorage';
import { CollectionPanel } from './CollectionPanel';
import { collectionSetLoadout, reviewCollectionSet } from './collectionSetFitting';
import { applyKitFitting, createKitFitting, kitFittingCommitted, kitFittingPreview } from './kitFitting';

const fresh = createArchiveCareer(1796800400000, 'sport-stable');
type ModelId = NonNullable<DeltaState['archive']>['owned'][number];
const rare = ARCHIVE_SLOTS.map<ModelId>(slot => `1:${slot}:rare` as const);
const common = ARCHIVE_SLOTS.map<ModelId>(slot => `2:${slot}:common` as const);
const equipped: ArchiveLoadout = Object.fromEntries(ARCHIVE_SLOTS.map((slot, i) => [slot, common[i]]));
const rareShirt = '1:jersey:rare';
const oldStarter = '1:racket:common';
const owned: ModelId[] = [...rare, ...common, oldStarter];
const fixture: DeltaState = {...fresh,cleared:1,archive:{...fresh.archive!,owned,equipped,revision:14,ppHalf:72}};

describe('completed collection as a real owned match kit (authored inventory fixture)', () => {
  it('offers reached basic and matching rarities, not near-complete, future, duplicate or mixed series slots', () => {
    const complete = collectionSetLoadout(fixture,1,'rare');
    expect(Object.values(complete!)).toEqual(rare);
    expect(collectionSetLoadout(fixture,1,'common')).toBeUndefined();
    expect(collectionSetLoadout(fixture,1,'legendary')).toBeUndefined();
    const partial = {...fixture, archive:{...fixture.archive!,owned:owned.filter(id=>id !== rareShirt)}};
    expect(collectionSetLoadout(partial,1,'basic')).toBeUndefined(); // tier 2 shirt cannot fill tier 1
    expect(collectionSetLoadout(partial,1,'rare')).toBeUndefined();
    const future = {...fixture, archive:{...fixture.archive!,owned:[...owned,...ARCHIVE_SLOTS.map<ModelId>(slot=>`3:${slot}:rare` as const)]}};
    expect(collectionSetLoadout(future,3,'rare')).toBeUndefined();
  });

  it('keeps a worn model from the same completed series for basic; exact-rarity review remains a distinct explicit option', () => {
    const state: DeltaState = {...fixture,archive:{...fixture.archive!,
      equipped:{...equipped,racket:oldStarter}}};
    expect(collectionSetLoadout(state,1,'basic')?.racket).toBe(oldStarter);
    expect(collectionSetLoadout(state,1,'rare')?.racket).toBe(rare[0]);
    expect(reviewCollectionSet(state,1,'basic')?.changes).not.toHaveProperty('racket');
    expect(reviewCollectionSet(state,1,'rare')?.changes.racket).toBe(rare[0]);
  });

  it('fits the exact owned racket role, preserving the worn shape when either would complete the same series', () => {
    const drive: ModelId = '1:racket:rare:drive', precision: ModelId = '1:racket:rare:precision';
    const five = rare.filter(id => !id.includes(':racket:'));
    const only = (rackets: ModelId[], worn?: ModelId): DeltaState => ({
      ...fixture, archive: { ...fixture.archive!, racketRolesV1: 1, owned: [...five, ...rackets], equipped: worn ? { racket: worn } : {} },
    });
    expect(collectionSetLoadout(only([]),1,'rare')).toBeUndefined();
    for (const role of [drive, precision]) {
      const single = only([role]);
      expect(collectionSetLoadout(single,1,'basic')?.racket).toBe(role);
      expect(reviewCollectionSet(single,1,'rare')?.changes.racket).toBe(role);
      const both = only([drive,precision],role);
      expect(collectionSetLoadout(both,1,'rare')?.racket).toBe(role);
      expect(reviewCollectionSet(both,1,'rare')?.changes).not.toHaveProperty('racket');
    }
    // A legacy family ID is not an exact racket in this pilot, and earlier profiles still use the legacy catalogue.
    expect(collectionSetLoadout(only(['1:racket:rare']),1,'rare')).toBeUndefined();
    const legacy = { ...fixture, archive: { ...fixture.archive!, owned: [...five,drive], equipped: {} } };
    expect(collectionSetLoadout(legacy,1,'rare')).toBeUndefined();
  });

  it('changes all and only the approved owned slots; preview and re-apply cannot consume PP/cash or change the career', () => {
    const before = JSON.stringify(fixture);
    const review = reviewCollectionSet(fixture,1,'rare')!;
    const worn = Object.fromEntries(ARCHIVE_SLOTS.map((slot,i)=>[slot,rare[i]]));
    expect(kitFittingPreview(fixture,review)?.after).toEqual(worn);
    expect(JSON.stringify(fixture)).toBe(before);
    const applied = applyKitFitting(fixture,review);
    expect(kitFittingCommitted(applied,review)).toBe(true);
    expect(applied).toEqual({...fixture,archive:{...fixture.archive!,equipped:worn,revision:20}});
    expect(applyKitFitting(applied,review)).toBe(applied);
    expect(reviewCollectionSet(applied,1,'rare')).toBeUndefined();
  });

  it('fails closed for protected states, incomplete or revoked ownership, stale archive, and changes rather than mixing kits', () => {
    const review = reviewCollectionSet(fixture,1,'rare')!;
    const activeTour = {...fixture,tour:{active:{}} as NonNullable<DeltaState['tour']>};
    const trial = {...fixture,trialPartner:{} as NonNullable<DeltaState['trialPartner']>};
    const protectedState = {...fixture,sportResearch:'durable-arena' as const};
    const draft = prepareDeltaMatch(fixture,false,'balanced');
    expect(draft.draft).toBeTruthy();
    for (const forbidden of [activeTour,trial,protectedState,draft,
      {...fixture,archive:{...fixture.archive!,mode:'focus' as const}}]) {
      expect(reviewCollectionSet(forbidden,1,'rare')).toBeUndefined();
    }
    const incomplete = {...fixture,archive:{...fixture.archive!,owned:owned.filter(id=>id!==rareShirt)}};
    expect(reviewCollectionSet(incomplete,1,'rare')).toBeUndefined();
    expect(applyKitFitting(trial,createKitFitting(fixture,{racket:rare[0]!})!)).not.toBe(trial); // old generic fitting contracts unchanged
    for (const stale of [activeTour,trial,protectedState,draft,incomplete,
      {...fixture,archive:{...fixture.archive!,revision:15}},
      {...fixture,matchSeq:fixture.matchSeq+1},
      {...fixture,athlete:{...fixture.athlete,createdAtMs:fixture.athlete.createdAtMs+1}}]) {
      expect(kitFittingPreview(stale,review)).toBeUndefined();
      expect(applyKitFitting(stale,review)).toBe(stale);
    }
  });

  it('connects actual engine-awarded ownership and case transactions to one exact fit that survives decoding', () => {
    // Technical career fixture only: one fixed seed, no imported save or human match evidence.
    let state = createArchiveCareer(1796700000800,'sport-stable');
    const sport = {kind:'sport'} as const;
    for (let i=0; i<96 && !collectionSetLoadout(state,1,'basic') && state.cleared < 4; i++) {
      const axis = [...DELTA_AXES].sort((a,b)=>state.athlete.axes[a]-state.athlete.axes[b])[0]!;
      state = improveDeltaAxis(advanceDelta(startHomeProgram(state,axis,true),state.clockMs+300000),axis);
      state = settleDeltaMatch(lockDeltaTactic(prepareDeltaMatch(state,canPlayChampion(state),'balanced'),'balanced'),'balanced');
      while (!collectionSetLoadout(state,1,'basic')) {
        const bought = buyArchiveCase(state,1,sport,state.archive!.revision);
        if (bought === state) break;
        state = bought;
      }
    }
    expect(validArchive(state)).toBe(true);
    const collected = collectionSetLoadout(state,1,'basic')!;
    expect(Object.keys(collected)).toHaveLength(ARCHIVE_SLOTS.length);
    const quote = reviewCollectionSet(state,1,'basic')!;
    const confirmed = applyKitFitting(state,quote);
    expect(kitFittingCommitted(confirmed,quote)).toBe(true);
    const loaded = deserializeDelta(serializeDelta(confirmed));
    expect(loaded?.archive?.equipped).toEqual(collected);
    expect(loaded?.archive?.cases).toEqual(state.archive?.cases);
    expect(loaded?.archive?.ppHalf).toBe(state.archive?.ppHalf);
    expect(loaded?.athlete.economy.cashCents).toBe(state.athlete.economy.cashCents);
    expect(loaded?.matchSeq).toBe(state.matchSeq);
  });

  it('opens fitting only when a current usable owned-set approval is wired, not automatically', () => {
    const onFitCollection = vi.fn(async () => false);
    const render = (options: Partial<Parameters<typeof CollectionPanel>[0]>) => renderToStaticMarkup(
      <CollectionPanel initialView="set" initialOpen initialPicked={rareShirt} living
        state={fixture} ru={false} t={en=>en} onEquip={()=>{}} disabled={false} {...options}/>);
    expect(render({})).not.toContain('wx-col-fit-');
    const can = render({onFitCollection});
    expect(can).toContain('wx-col-fit-basic');
    expect(can).not.toContain('wx-col-fit-confirm');
    expect(render({onFitCollection, disabled:true})).not.toContain('wx-col-fit-basic');
    expect(onFitCollection).not.toHaveBeenCalled();
  });
});
