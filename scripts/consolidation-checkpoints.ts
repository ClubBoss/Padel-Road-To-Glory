import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {createSportFirst} from '../src/experimental/v10g/sportFirst';
import {advanceDelta,canPlayChampion,prepareDeltaMatch,settleDeltaMatch,improveDeltaAxis,chooseDeltaPerk,type DeltaState} from '../src/experimental/w19/deltaEngine';
import {startHomeProgram} from '../src/experimental/v10c/development';
import {openEquipmentCase,equipFrame} from '../src/experimental/v10b/rewards';
import {FRAMES} from '../src/experimental/v10b/catalog';
import {toggleMinor} from '../src/experimental/v10i/rpg';
import {serializeDelta,deserializeDelta} from '../src/experimental/w19/deltaStorage';
const dir='docs/evidence/consolidation/checkpoints';mkdirSync(dir,{recursive:true});
const manifest:Record<string,unknown>={};
function save(name:string,s:DeltaState){const raw=serializeDelta(s);assert.ok(deserializeDelta(raw));writeFileSync(dir+'/'+name+'.json',raw);manifest[name]={seq:s.matchSeq,cleared:s.cleared,axes:s.athlete.axes,xp:s.xp,wins:s.wins,bytes:Buffer.byteLength(raw),rival:s.last?.match.opponentName};}
const seed=1796700000800,axes=['power','agility','control'] as const;
let s=createSportFirst(seed,true,true,'causal_v4');save('fresh',s);
for(let i=0;i<96;i++){
 const a=[...axes].sort((a,b)=>s.athlete.axes[a]-s.athlete.axes[b])[0]!;
 s=advanceDelta(startHomeProgram(s,a,true),s.clockMs+300000);s=improveDeltaAxis(s,a);
 const d=prepareDeltaMatch(s,canPlayChampion(s),'balanced');assert.ok(d.draft);
 s=settleDeltaMatch(d,'balanced');
 if(s.matchSeq===1){assert.equal(s.last?.match.winner,'player_pair');save('first-reward',s);}
 for(const c of s.equipment!.cases.filter(c=>!c.receipt))s=openEquipmentCase(s,c.id);
 const own=s.equipment!.owned.find(id=>FRAMES[id].rarity==='club');if(own&&s.equipment!.equipped==='borrowed')s=equipFrame(s,own);
 if(s.matchSeq===2){assert.equal(s.last?.match.winner,'opponent_pair');save('near',s);}
 if(s.matchSeq===28){assert.equal(s.last?.match.winner,'opponent_pair');save('gap',s);}
 if(s.matchSeq===96)save('advanced',s);
}
let b=createSportFirst(1796600000800,true,true,'causal_v4');
for(let n=0;n<100;n++){
 if(n%4===0)b=advanceDelta(startHomeProgram(b,'agility',true),b.clockMs+300000);
 if(n%3===0)b=improveDeltaAxis(b,axes[Math.floor(n/3)%3]!);
 const champ=canPlayChampion(b),before=b;
 b=settleDeltaMatch(prepareDeltaMatch(b,champ,'balanced'),'balanced');
 for(const c of b.equipment!.cases.filter(c=>!c.receipt))b=openEquipmentCase(b,c.id);
 const own=b.equipment!.owned.find(id=>FRAMES[id].rarity==='club');if(own&&b.equipment!.equipped==='borrowed')b=equipFrame(b,own);
 if(before.cleared>=1&&before.cleared<4&&champ&&b.last?.match.winner==='opponent_pair'){save('intermediate',b);const prepared=chooseDeltaPerk(toggleMinor(b,'agility'),'agility');assert.equal(prepared.rpg!.active.length,1);assert.equal(prepared.equipped,'agility');save('active-talent',prepared);break;}
}
assert.ok(manifest.intermediate);writeFileSync(dir+'/manifest.json',JSON.stringify(manifest,null,2));console.log(manifest);
