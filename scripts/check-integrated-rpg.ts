import {resolveNetRally} from '../src/core/match/netRally';
import type {CalibrationInput} from '../src/core/match/calibratedRally';
import type {RpgMatchInput} from '../src/core/match/rpgEffects';
import {talentBit} from '../src/core/match/rpgEffects';
import {simulatePracticeMatch} from '../src/core/match/practiceMatch';
import {createSportFirst} from '../src/experimental/v10g/sportFirst';
import {deltaArenaRival,DELTA_PERKS} from '../src/experimental/w19/deltaEngine';
import {PARTNERS_CATALOG} from '../src/content/catalogs/gameCatalog';
import {FRAMES} from '../src/experimental/v10b/catalog';
import {accessory} from '../src/experimental/v10h/athleteKit';
import type {PrimaryAxes} from '../src/core/types';
import type {MatchPlan} from '../src/core/match/rallyTrace';
const zero={power:0,agility:0,control:0},flat=(n:number)=>({power:n,agility:n,control:n});
const add=(a:PrimaryAxes,b:PrimaryAxes)=>({power:a.power+b.power,agility:a.agility+b.agility,control:a.control+b.control});
const base=flat(12);
const fresh=(permanent=base,model:'A'|'C'='A',activeMask=0):RpgMatchInput=>({version:1,permanent,competence:permanent,model,activeMask,allocation:'T1'});
const eff=(perk?:'power'|'agility'|'control')=>({lob:{skill:0,development:0,equipment:0,...(perk==='control'?{perk:{id:DELTA_PERKS.control,advantage:.9}}:{})},glass_return:{skill:0,development:0,equipment:0,...(perk==='agility'?{perk:{id:DELTA_PERKS.agility,advantage:.9}}:{})},smash:{skill:0,development:0,equipment:0}});
const factors=[
 {id:'novice',permanent:flat(5),gear:zero},{id:'experienced',permanent:flat(20),gear:zero},
 {id:'base',permanent:base,gear:zero},{id:'P+4',permanent:{...base,power:16},gear:zero},{id:'A+4',permanent:{...base,agility:16},gear:zero},{id:'C+4',permanent:{...base,control:16},gear:zero},
 ...([5,12,20,28].map(v=>({id:'matched-'+v,permanent:flat(v),gear:zero,rival:flat(v)}))),
 ...(['club-drive','club-touch','club-blend','overhead','placement','kingfisher','tour-touch','tour-drive'] as const).map(id=>({id,permanent:base,gear:FRAMES[id].axes})),
 ...(['shoe-club','shoe-next','shoe-stable','shoe-swift','shoe-pro','shoe-legend','grip-club','grip-rare','grip-attack'] as const).map(id=>({id,permanent:base,gear:accessory(id).bonus})),
 {id:'fixed-small-drive',permanent:base,gear:{...FRAMES['club-drive'].axes,power:.85}},
 ...(['power','agility','control'] as const).flatMap(a=>[{id:'minor-'+a,permanent:base,gear:zero,mask:talentBit(a)},{id:'signature-'+a,permanent:base,gear:zero,perk:a},{id:'combined-'+a,permanent:base,gear:zero,perk:a,mask:talentBit(a)}]),
 {id:'hybrid',permanent:base,gear:zero,perk:'control' as const,mask:talentBit('agility')},
 {id:'three-minors',permanent:base,gear:zero,mask:7},
] as {id:string;permanent:PrimaryAxes;gear:PrimaryAxes;rival?:PrimaryAxes;mask?:number;perk?:'power'|'agility'|'control'}[];
const count=()=>({attempts:0,legal:0,success:0,excellent:0,ordinary:0,scramble:0,failed:0,minor:0,perk:0,sumP:0,winAfter:0});
const actions=['lob','glass_return','smash','volley','bandeja'] as const;
const controlled=[];
for(const model of ['A','C'] as const)for(const factor of factors){
 const c=Object.fromEntries(actions.map(a=>[a,count()])) as Record<typeof actions[number],ReturnType<typeof count>>;
 let wins=0,gains=0,retains=0,losses=0,denials=0,closing=0,n=0;
 const rpg={...fresh(factor.permanent,model,factor.mask??0),...(factor.perk?{signature:factor.perk}:{})};
 for(const server of ['player_pair','opponent_pair'] as const)for(const quality of ['deep','short'] as const)for(let k=0;k<1024;k++){
  const f:CalibrationInput={hero:add(factor.permanent,factor.gear),equipment:zero,partner:factor.rival??base,rival:factor.rival??base,side:'right',condition:0,fatigue:0,chemistry:45,natural:true,playerPlan:'balanced',rivalPlan:'balanced',effects:eff(factor.perk),...(factor.perk==='power'?{volleyPerk:{id:DELTA_PERKS.power,advantage:.9}}:{})};
  const x=resolveNetRally({seed:'xi-controlled:'+k,index:0,server,opening:{version:'return_v1',receivingPair:server==='player_pair'?'opponent_pair':'player_pair',quality},requested:'lob',frozen:f,rpg});
  const win=x.winningPair==='player_pair';wins+=Number(win);n++;
  const rec=x.exchange.net!;
  for(const z of [rec.setup,...rec.steps]){
   if(!z.terminal){gains+=Number(z.before.net!=='player_pair'&&z.after.net==='player_pair');retains+=Number(z.before.net==='player_pair'&&z.after.net==='player_pair');losses+=Number(z.before.net==='player_pair'&&z.after.net!=='player_pair');}
   if(z.actor!=='player_pair'){denials+=Number(z.action==='smash'&&!z.roll.success);continue;}
   for(const a of z.legal)c[a].legal++;
   const a=c[z.action];a.attempts++;a.success+=Number(z.roll.success);a[z.quality]++;a.minor+=Number(!!z.minor);a.perk+=Number(!!z.perk);a.sumP+=z.roll.probability;a.winAfter+=Number(win&&z.roll.success);
  }
  if(rec.closing?.attackPair==='opponent_pair')denials+=Number(!rec.closing.roll.success);
  if(rec.closing?.attackPair==='player_pair')closing+=Number(rec.closing.roll.success);
 }
 controlled.push({model,id:factor.id,n,wins,gains,retains,losses,denials,closing,actions:c});
}
const rows=[];
const start=createSportFirst(1796600000800,true,true).athlete;
for(const model of ['A','C'] as const)for(const build of ['power','agility','control','hybrid'] as const)for(const mode of ['none','T0','T1','three'] as const)for(const event of ['glass','overhead','precision'] as const)for(const partnerId of Object.keys(PARTNERS_CATALOG)){
 const a=flat(16);if(build==='hybrid'){a.power+=3;a.agility+=3;a.control-=6;}else for(const k of ['power','agility','control'] as const)a[k]+=k===build?6:-3;
 const perk=build==='hybrid'?'control':build,minor=build==='hybrid'?'agility':build;
 const id=DELTA_PERKS[perk],active=mode==='T1'?talentBit(minor):mode==='three'?7:0,has=mode==='T0'||mode==='T1';
 const rpg={...fresh(a,model,active),allocation:mode==='T0'?'T0' as const:'T1' as const,...(has?{signature:perk}:{})},profile=PARTNERS_CATALOG[partnerId]!;
 const athlete={...start,axes:add(a,FRAMES['club-blend'].axes),preferredSide:profile.preferredSide==='left'?'right' as const:'left' as const,selectedPartnerId:partnerId,loadout:{...start.loadout,equippedPerkIds:has?[id]:[]},perkMastery:{...start.perkMastery,...(has?{[id]:{level:1,xp:0}}:{})}};
 const r=deltaArenaRival(event),mean=(r.axes.power+r.axes.agility+r.axes.control)/3,axes={power:r.axes.power/mean*12,agility:r.axes.agility/mean*12,control:r.axes.control/mean*12};
 const plan:MatchPlan=build==='power'?'net_pressure':build==='agility'?'patient_defense':'balanced';
 let wins=0,points=0,pointWins=0,minorN=0,perkN=0,causal=0;const bySeed=[];
 for(let k=0;k<32;k++){const m=simulatePracticeMatch(athlete,'xi-build:'+k,{name:r.name,axes},plan,plan,true,has?{perkId:id,baseAxis:a[perk]}:undefined,false,'causal_v4',undefined,rpg);
  const w=Number(m.winner==='player_pair');wins+=w;bySeed.push(w);points+=m.events.length;
  for(const e of m.events){pointWins+=Number(e.winningPair==='player_pair');perkN+=Number(!!e.perkActivation);if(e.causalExchange?.net){causal++;minorN+=e.causalExchange.net.steps.filter(z=>!!z.minor).length;}}
 }
 rows.push({model,build,mode,event,partnerId,n:32,wins,points,pointWins,minorN,perkN,causal,bySeed,baseXpCost:mode==='T0'?30:mode==='none'?0:45});
}
console.log(JSON.stringify({controlled,rows}));
