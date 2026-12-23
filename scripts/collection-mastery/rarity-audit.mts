import { playCareer } from '../economy-pilot/playable';
import { BASE_SEED } from '../economy-pilot/trace';
import { archiveModel, archiveBonus, type ModelId } from '../../src/experimental/bplus/archive';
import { masteryLoadoutBonus, masteryCopies, masteryLevel } from '../../src/experimental/bplus/equipmentMastery';
import { Mulberry32Rng } from '../../src/adapters/rng/prng';
import assert from 'node:assert/strict';
const rows: unknown[]=[];
for(const variant of [0,2] as const) for(const offset of [0,1]) await playCareer(BASE_SEED+offset,'returning','rpg3',1000,'mixed',(s,n)=>{
 if(n!==300&&n!==1000)return;
 const p=s.delta.archive!, base={common:0,rare:0,epic:0,legendary:0}, effective={...base}, protection:Record<string,number>={},owned=new Set<ModelId>();
 let purchaseOrdinal=0,caseOrdinal=0, changedRarity=0,discovery=0;
 for(const c of p.cases){if(c.kind==='commission')throw Error('unexpected commission');caseOrdinal++;if(c.kind==='sport')purchaseOrdinal++;
  const ck=c.kind==='earned'?c.milestone:'purchase:'+caseOrdinal;
  const rng=new Mulberry32Rng(`${s.delta.athlete.createdAtMs}:archive-v1:${c.tier}:${ck}`);
  const roll=rng.nextInt(0,100), common=c.tier<3?80:79;
  const natural=roll<common?'common':roll<common+19?'rare':roll<common+20?'epic':'legendary';base[natural]++;
  for(const d of c.draws){const g=archiveModel(d.id).grade;effective[g]++;protection[d.protection??'none']=(protection[d.protection??'none']??0)+1;
   if(d.protection==='target'||d.protection==='target-pity'){assert(owned.has(d.id)&&d.duplicate);assert(natural!=='legendary');if(natural!==g)changedRarity++;}
   if(!d.duplicate)discovery++;owned.add(d.id);
  }
 }
 const sum=(a:{power:number;agility:number;control:number})=>a.power+a.agility+a.control;
 const merges=masteryLoadoutBonus(p,p.equipped,id=>archiveModel(id).bonus);
 rows.push({variant,offset,n,base,effective,protection,changedRarity,discovery,owned:p.owned.length,purchaseOrdinal,basePower:sum(archiveBonus(p.equipped)),mergePower:sum(merges)/100,kit:Object.values(p.equipped).map(id=>[id,masteryLevel(masteryCopies(p.cases).get(id)??0)])});
 },[300,1000],.6,'top',undefined,false,variant);
console.log(JSON.stringify(rows,null,2));
