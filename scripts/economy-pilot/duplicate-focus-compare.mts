import { playCareer } from './playable';
import { BASE_SEED } from './trace';
import { archiveModel, archiveBonus } from '../../src/experimental/bplus/archive';
import { masteryCopies, masteryLoadoutBonus } from '../../src/experimental/bplus/equipmentMastery';
const rows:unknown[]=[];
const seed=BASE_SEED+Number(process.argv[2]??0);
const habit=process.argv[2]?'active':'returning';
for(const policy of ['control','test'] as const){
 await playCareer(seed,habit,'rpg3',1000,'mixed',(save,n)=>{
   if(![100,300,600,1000].includes(n))return;
   const p=save.delta.archive!, copies=masteryCopies(p.cases);
   rows.push({policy,n,seed,habit,selected:p.cases.find(c=>c.kind==='sport'&&c.mergeTarget),owned:p.owned.length,legendaries:p.owned.filter(id=>archiveModel(id).grade==='legendary').length,
     cases:p.cases.length,pp:p.ppHalf/2,base:archiveBonus(p.equipped),merge:masteryLoadoutBonus(p,p.equipped,id=>archiveModel(id).bonus),
     worn:Object.values(p.equipped).map(id=>({id,copies:copies.get(id)??0})),
     focused:p.cases.filter(c=>c.kind==='sport'&&c.mergeTarget).length,substituted:p.cases.filter(c=>c.draws.some(d=>d.protection==='merge')).length});
 },[100,300,600,1000],.6,'top',policy);
}
console.log(JSON.stringify(rows,null,2));
