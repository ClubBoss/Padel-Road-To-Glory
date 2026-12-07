import type {PrimaryAxes} from '../../core/types';
import type {DeltaState} from '../w19/deltaEngine';
import {FRAMES,type FrameId} from '../v10b/catalog';
import {frameRole} from '../v10b/architectureResearch';

export const GRADES=['starter','common','rare','epic','legendary','mythic','ultimate'] as const;
export type Grade=typeof GRADES[number];
export const SLOTS=['racket','shoes','apparel','bag','wristband','overgrip'] as const;
export type Slot=typeof SLOTS[number];
export type AccessorySlot=Exclude<Slot,'racket'>;
type Text=readonly [string,string];
interface Accessory {slot:AccessorySlot;grade:Grade;generation:1|2;maker:string;name:Text;role:Text;bonus:PrimaryAxes;award?:string;color:string}
const zero={power:0,agility:0,control:0};
const visual=['Identity only in this prototype','В прототипе только внешний вид'] as const;
// Append-only identity and immutable sporting milestone mapping. No random category dilution.
export const ACCESSORIES={
 'shoe-start':{slot:'shoes',grade:'starter',generation:1,maker:'Solana',name:['Court shoes','Кортовые кроссовки'],role:['Free baseline','Бесплатная база'],bonus:zero,color:'#c8c3ad'},
 'apparel-start':{slot:'apparel',grade:'starter',generation:1,maker:'Solana',name:['Club shirt','Клубная футболка'],role:visual,bonus:zero,color:'#c7bd9c'},
 'bag-start':{slot:'bag',grade:'starter',generation:1,maker:'Solana',name:['Court bag','Сумка для корта'],role:visual,bonus:zero,color:'#777d83'},
 'wrist-start':{slot:'wristband',grade:'starter',generation:1,maker:'Brisa',name:['Cotton band','Хлопковый напульсник'],role:visual,bonus:zero,color:'#dad4c3'},
 'grip-start':{slot:'overgrip',grade:'starter',generation:1,maker:'Brisa',name:['Basic wrap','Базовая обмотка'],role:['Free baseline','Бесплатная база'],bonus:zero,color:'#c8c3ad'},
 'shoe-club':{slot:'shoes',grade:'common',generation:1,maker:'Solana',name:['Court Step','Шаг корта'],role:['Court movement','Движение по корту'],bonus:{power:0,agility:.8,control:0},award:'milestone:first-win',color:'#8fb9a8'},
 'grip-club':{slot:'overgrip',grade:'common',generation:1,maker:'Brisa',name:['Dry Touch','Сухой хват'],role:['Placement control','Точность направления'],bonus:{power:0,agility:0,control:.6},award:'win:0:2',color:'#8fb9a8'},
 'apparel-club':{slot:'apparel',grade:'common',generation:1,maker:'Solana',name:['Circuit jersey','Футболка тура'],role:visual,bonus:zero,award:'milestone:title:1',color:'#4d9e91'},
 'bag-club':{slot:'bag',grade:'common',generation:1,maker:'Martillo',name:['Team bag','Командная сумка'],role:visual,bonus:zero,award:'win:1:1',color:'#4e778c'},
 'wrist-club':{slot:'wristband',grade:'common',generation:1,maker:'Brisa',name:['Club band','Клубный напульсник'],role:visual,bonus:zero,award:'win:1:2',color:'#55a99b'},
 'shoe-stable':{slot:'shoes',grade:'rare',generation:1,maker:'Solana',name:['Stable Court','Стабильный корт'],role:['Movement and placement','Движение и точность'],bonus:{power:0,agility:1.1,control:.45},award:'milestone:title:2',color:'#7598d5'},
 'shoe-swift':{slot:'shoes',grade:'rare',generation:1,maker:'Tidal',name:['Swift Court','Быстрый корт'],role:['Faster coverage, less stability','Быстрое покрытие, меньше стабильности'],bonus:{power:0,agility:1.6,control:-.2},award:'win:2:1',color:'#7598d5'},
 'grip-rare':{slot:'overgrip',grade:'rare',generation:1,maker:'Brisa',name:['Precision Wrap','Точная обмотка'],role:['Placement control','Точность направления'],bonus:{power:-.1,agility:0,control:1.2},award:'win:2:2',color:'#7598d5'},
 'apparel-tour':{slot:'apparel',grade:'rare',generation:1,maker:'Solana',name:['Masters jersey','Футболка мастеров'],role:visual,bonus:zero,award:'milestone:title:3',color:'#d9b16a'},
 'shoe-pro':{slot:'shoes',grade:'epic',generation:1,maker:'Tidal',name:['Pro Glide','Про Скольжение'],role:['Fast court coverage','Быстрое покрытие корта'],bonus:{power:-.15,agility:2.15,control:.15},award:'win:3:1',color:'#b88ad4'},
 'shoe-next':{slot:'shoes',grade:'common',generation:2,maker:'Solana',name:['Court Step II','Шаг корта II'],role:['Balanced newer generation','Сбалансированное новое поколение'],bonus:{power:0,agility:1.35,control:.15},award:'win:3:2',color:'#8fb9a8'},
 'grip-pro':{slot:'overgrip',grade:'epic',generation:1,maker:'Brisa',name:['Tour Wrap','Обмотка тура'],role:['Placement control','Точность направления'],bonus:{power:-.15,agility:0,control:1.65},award:'milestone:title:4',color:'#b88ad4'},
 'bag-tour':{slot:'bag',grade:'rare',generation:1,maker:'Martillo',name:['Arena bag','Сумка арены'],role:visual,bonus:zero,award:'milestone:cup:glass',color:'#bf8e57'},
 'wrist-tour':{slot:'wristband',grade:'rare',generation:1,maker:'Tidal',name:['Arena band','Напульсник арены'],role:visual,bonus:zero,award:'milestone:cup:overhead',color:'#bf8e57'},
 'grip-attack':{slot:'overgrip',grade:'rare',generation:1,maker:'Martillo',name:['Firm Strike','Жёсткий удар'],role:['Firm attacking grip, less placement','Жёсткий атакующий хват, меньше точности'],bonus:{power:.65,agility:0,control:.45},award:'milestone:cup:precision',color:'#7598d5'},
 'shoe-legend':{slot:'shoes',grade:'legendary',generation:1,maker:'Tidal',name:['Crown Glide','Коронное скольжение'],role:['Advanced coverage, balanced support','Продвинутое покрытие и поддержка'],bonus:{power:-.15,agility:2.5,control:.3},award:'first-elite',color:'#e4b55f'},
} as const satisfies Record<string,Accessory>;
export type AccessoryId=keyof typeof ACCESSORIES;
export const accessoryIds=Object.keys(ACCESSORIES) as AccessoryId[];
export const accessory=(id:AccessoryId):Accessory=>ACCESSORIES[id];
export const isAccessory=(id:unknown):id is AccessoryId=>typeof id==='string'&&Object.hasOwn(ACCESSORIES,id);
export const STARTERS={shoes:'shoe-start',apparel:'apparel-start',bag:'bag-start',wristband:'wrist-start',overgrip:'grip-start'} as const satisfies Record<AccessorySlot,AccessoryId>;
export type AthleteKit={version:1;active:Record<AccessorySlot,AccessoryId>;revision:number};
export const freshKit=():AthleteKit=>({version:1,active:{...STARTERS},revision:0});
export function awardAccessory(s:DeltaState,caseId:string):AccessoryId|undefined{
 const firstElite=s.equipment?.cases.find(c=>c.id.startsWith('milestone:elite:'))?.id;
 return accessoryIds.find(id=>accessory(id).award===(caseId===firstElite?'first-elite':caseId));
}
export function ownedAccessories(s:DeltaState):AccessoryId[]{
 if(!s.athleteKit)return [];
 const earned=new Set(s.equipment?.cases.filter(c=>c.seq!==undefined&&c.receipt).map(c=>awardAccessory(s,c.id)));
 return accessoryIds.filter(id=>accessory(id).award===undefined||earned.has(id));
}
export function equipAccessory(s:DeltaState,id:AccessoryId,revision:number):DeltaState{
 const kit=s.athleteKit;
 if(!kit||s.draft||kit.revision!==revision||!isAccessory(id)||!ownedAccessories(s).includes(id))return s;
 const slot=accessory(id).slot;
 if(kit.active[slot]===id)return s;
 return {...s,athleteKit:{...kit,revision:revision+1,active:{...kit.active,[slot]:id}}};
}
export function kitBonus(s:DeltaState):PrimaryAxes{
 const sum={...zero};
 if(s.athleteKit)for(const id of Object.values(s.athleteKit.active)){
  const b=accessory(id).bonus;
  sum.power+=b.power;sum.agility+=b.agility;sum.control+=b.control;
 }
 return sum;
}
export function validAthleteKit(s:DeltaState):boolean{
 const k=s.athleteKit;
 if(k===undefined)return true;
 if(!k||k.version!==1||!s.equipment?.rewardPolicy||!s.world?.functional||s.equipment.architecture?.kind!=='fixed'||s.eliteCalibration!=='sport-first-v1'||!Number.isSafeInteger(k.revision)||k.revision<0||!k.active)return false;
 const owned=ownedAccessories(s);
 return Object.keys(k.active).length===5&&Object.keys(STARTERS).every(key=>{
  const slot=key as AccessorySlot,id=k.active[slot];
  return isAccessory(id)&&accessory(id).slot===slot&&owned.includes(id);
 });
}
export function racketMeta(id:FrameId){
 const f=FRAMES[id];
 const grade:Grade=id==='tour-touch'||id==='tour-drive'?'epic':f.rarity==='rare'?'rare':f.rarity==='club'?'common':'starter';
 const maker=id==='club-touch'||id==='placement'||id==='tour-touch'?'Brisa':id==='club-drive'||id==='overhead'||id==='tour-drive'?'Martillo':id==='kingfisher'?'Tidal':'Solana';
 return {grade,generation:1,maker,role:frameRole(id)};
}

export function validKitSnapshot(s:DeltaState,active:AthleteKit['active']|undefined,seq:number,draft:boolean):boolean{
 if(!s.athleteKit)return active===undefined;
 if(!active||Object.keys(active).length!==5)return false;
 return Object.keys(STARTERS).every(key=>{
  const slot=key as AccessorySlot,id=active[slot];
  if(!isAccessory(id)||accessory(id).slot!==slot||!ownedAccessories(s).includes(id))return false;
  const a=accessory(id);
  if(a.award&&!s.equipment?.cases.some(c=>c.seq!==undefined&&c.seq<seq&&c.receipt&&awardAccessory(s,c.id)===id))return false;
  return !draft||s.athleteKit!.active[slot]===id;
 });
}
