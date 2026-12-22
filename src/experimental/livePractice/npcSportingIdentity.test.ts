import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { decodeCandidate } from '../liveSettlement/candidateSave';
import { expect, it } from 'vitest';
import { PARTNERS_CATALOG } from '../../content/catalogs/gameCatalog';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { createArchiveCareer } from '../v10g/sportFirst';
import { d23RivalProfilePair } from './d23RivalAdapter';
import { authoredClubRivals, authoredPartner, authoredRivalPair, frozenRivalIdentities } from './npcSportingIdentity';
import { sportingSetupFromCareer } from './sportingSetup';

it('uses every current authored club rival and each exact ordered D23 role, without inventing per-person baselines', () => {
  const all=authoredClubRivals();
  expect(all).toHaveLength(24);
  expect(new Set(all.map(n=>n.id)).size).toBe(24);
  for(const club of FRONTIERS)for(const def of [...club.ordinaryRivals,club.champion]){
    const pair=authoredRivalPair(def.name)!;
    expect(pair.map(p=>p.name).join(' & ')).toBe(def.name);
    expect(pair.map(p=>p.profile)).toEqual(d23RivalProfilePair(def.name));
    expect(pair.map(p=>p.seat)).toEqual(['rival_a','rival_b']);
    expect(pair[0].pairId).toBe(pair[1].pairId);
    expect(pair[0].pairBaselineAxes).toEqual(def.axes);
    expect(pair[1].pairBaselineAxes).toEqual(def.axes);
    expect(pair[0]).not.toHaveProperty('permanent');
    expect(Object.isFrozen(pair[0].pairBaselineAxes)).toBe(true);
  }
  expect(authoredRivalPair('Lina & Hugo')?.map(n=>n.profile)).toEqual(['net_attacker','power_finisher']);
  expect(authoredRivalPair('Nora & Sam')?.map(n=>n.profile)).toEqual(['defensive_retriever','lob_specialist']);
  expect(authoredRivalPair('Hugo & Lina')).toBeUndefined();
  expect(authoredRivalPair('Unknown Pair')).toBeUndefined();
});

it('keeps named partner axes/archetype separate from far-side policy and unknown IDs absent',()=>{
  for(const def of Object.values(PARTNERS_CATALOG)){
    const p=authoredPartner(def.id)!;
    expect(p).toMatchObject({id:def.id,name:def.name,archetype:def.archetype,preferredSide:def.preferredSide,baseAxes:def.axes});
    expect(p).not.toHaveProperty('profile');
    expect(Object.isFrozen(p.baseAxes)).toBe(true);
  }
  expect(authoredPartner('unknown')).toBeUndefined();
  expect(authoredPartner('__proto__')).toBeUndefined();
});

it('reads the current calibrated starter setup, not the catalog benchmark, and leaves it unchanged',()=>{
  const career=createArchiveCareer(1000,'sport-stable');
  const setup=sportingSetupFromCareer(career,'balanced',{ordinaryName:'Mia & Leo'})!;
  const raw=JSON.stringify(setup);
  const rivals=frozenRivalIdentities(setup)!;
  expect(rivals.map(r=>r.authored.name)).toEqual(['Mia','Leo']);
  expect(rivals.map(r=>r.effective)).toEqual(setup.athletes.slice(2).map(a=>a.effective));
  expect(rivals[0].effective).not.toEqual(rivals[0].authored.pairBaselineAxes);
  expect(rivals[0]).not.toHaveProperty('activePolicy');
  expect(JSON.stringify(setup)).toBe(raw);
  expect(frozenRivalIdentities({...setup,rivalName:'Unknown Pair'})).toBeUndefined();
  expect(frozenRivalIdentities({...setup,opponentPolicyV1:{version:1,far:['net_attacker','all_rounder']}})).toBeUndefined();
});


it.skipIf(!process.env.PADEL_VETERAN_HORIZON_EVIDENCE)('projects actual signed veteran seats and D23 policy without recalibrating them',()=>{
  const bytes=readFileSync(join(process.env.PADEL_VETERAN_HORIZON_EVIDENCE!,'premium-journey.settled.json'));
  expect(createHash('sha256').update(bytes).digest('hex')).toBe('94a3c9ca76a3e57cbf8629a26eaed5b046d62e43f29e7692182b01ae7218e06f');
  const {row}=JSON.parse(bytes.toString('utf8'));
  const save=decodeCandidate(row.payload,true,true,false,true,true,true,true,false,true,3,'rpg3',false,true,true,true);
  if(save?.result?.source!=='live')throw Error('expected signed veteran result');
  const setup=save.result.record.setup,raw=JSON.stringify(setup);
  const pair=frozenRivalIdentities(setup)!;
  expect(pair.map(x=>x.authored.name)).toEqual(['Lina','Hugo']);
  expect(pair.map(x=>x.activePolicy)).toEqual(['net_attacker','power_finisher']);
  expect(pair.map(x=>x.effective)).toEqual(setup.athletes.slice(2).map(x=>x.effective));
  expect(pair[0].effective).not.toEqual(pair[0].authored.pairBaselineAxes);
  expect(JSON.stringify(setup)).toBe(raw);
});
