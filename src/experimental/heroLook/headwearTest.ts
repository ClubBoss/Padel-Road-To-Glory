import { ART_TEST_BUILD,ALPHA_ART_LOCAL_BUILD,localAlphaArtRoute } from '../waveX2/alphaArtBuild';
import { useSyncExternalStore } from 'react';
import { rarityPoolModel } from '../bplus/rarityPool';
import { catalogArtTestEnabled,literalCatalogArtTestEntry } from '../waveX2/catalogArtTest';
import { HEADWEAR_ART_L1_TEST } from './headwearArtTestData';

export type HeadwearKind = 'band' | 'visor' | 'cap' | 'toque' | 'helmet' | 'hardhat' | 'outdoor-helmet' | 'trilby' | 'mirrorball';
export interface HeadwearRecipe { readonly id: string; readonly kind: HeadwearKind; readonly art: string; readonly body: readonly [number,number,number]; readonly accent: readonly [number,number,number]; readonly detail?:'retro-band' }
export function headwearTestEnabled(href: unknown, dev: boolean,alphaBuild=ALPHA_ART_LOCAL_BUILD): boolean {
  if(localAlphaArtRoute(href,alphaBuild))return true;
  if (!catalogArtTestEnabled(href, dev,alphaBuild) || typeof href !== 'string') return false;
  const q=new URL(href).searchParams;
  return q.getAll('headwearTest').length===1 && q.get('headwearTest')==='1';
}
let gate: {href: string; active: boolean} | undefined;
export function headwearTestActive(): boolean {
  if (!ART_TEST_BUILD || typeof location==='undefined') return false;
  const href=location.href;
  if(gate?.href!==href)gate={href,active:headwearTestEnabled(href,import.meta.env.DEV)};
  return gate?.active??false;
}
/** An appearance recipe for the original sixth ID, never ownership or a stat override. */
const recipes=new Map<string,HeadwearRecipe>();
export function headwearRecipe(id?: string): HeadwearRecipe | undefined {
  if(id&&recipes.has(id))return recipes.get(id);
  const m=id&&rarityPoolModel(id);
  if(!m||m.slot!=='wristband')return;
  const artwork=HEADWEAR_ART_L1_TEST[m.id];
  const kind=m.rarity==='legendary'?'toque':m.rarity==='ultra'?'helmet':undefined;
  if(!artwork&&!kind)return;
  const recipe:HeadwearRecipe=artwork?{id:m.id,...artwork}:{id:m.id,kind:kind!,art:'/assets/career-art/headwear-test/'+kind+'.svg',
    body:kind==='toque'?[246,239,225]:[174,140,85],accent:kind==='toque'?[196,180,167]:[101,77,57]};
  recipes.set(m.id,recipe);return recipe;
}
export const equippedHeadwear=(id?:string):HeadwearRecipe|undefined=>{
  if(!headwearTestActive())return;
  const literal=ART_TEST_BUILD?literalCatalogArtTestEntry(id):undefined;
  if(literal&&id&&rarityPoolModel(id)?.slot==='wristband'){
    const byFamily:Record<string,HeadwearKind>={'Pizza Maestro':'toque','Table Ace':'band','Street Stop':'hardhat','Iron Survivor':'outdoor-helmet','Court Chord':'trilby','Disco Set':'mirrorball'};
    const kind=byFamily[literal.family];
    if(kind)return {id,kind,art:literal.path,body:literal.body,accent:literal.accent,...(literal.family==='Table Ace'?{detail:'retro-band' as const}:{})};
  }
  return headwearRecipe(id);
};
const KEY='padel:headwear-hidden:visual-test-v1';
const listeners=new Set<()=>void>();
let hidden: boolean | undefined;
export function headwearHidden(): boolean {
  if(hidden===undefined){try{hidden=localStorage.getItem(KEY)==='1';}catch{hidden=false;}}
  return hidden;
}
export function writeHeadwearHidden(value:boolean):void {
  hidden=value;
  try{localStorage.setItem(KEY,value?'1':'0');}catch{/* visual session still works */}
  for(const listener of listeners)listener();
}
function subscribe(listener:()=>void){listeners.add(listener);return ()=>{listeners.delete(listener);};}
export const useHeadwearHidden=()=>useSyncExternalStore(subscribe,headwearHidden,()=>false);
