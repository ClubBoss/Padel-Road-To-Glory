import { rarityPoolModel } from '../bplus/rarityPool';

/** Presentation only. q=0 is the inherited hand pivot, q=1 the original sweet spot.
 * Collection cards and court props share these exact registered profiles. */
export type RacketShapeRole='drive'|'precision'|'allround';
export const ROLE_FACE: Record<RacketShapeRole,readonly (readonly [number,number])[]> = {
  drive:[[0,1.46],[.29,1.35],[.43,1.19],[.40,1.04],[.11,.60],[-.11,.60],[-.40,1.04],[-.43,1.19],[-.29,1.35]],
  allround:[[0,1.44],[.23,1.35],[.36,1.21],[.40,1.04],[.34,.88],[.22,.74],[.10,.62],[-.10,.62],[-.22,.74],[-.34,.88],[-.40,1.04],[-.36,1.21],[-.23,1.35]],
  precision:[[0,1.39],[.19,1.35],[.33,1.22],[.39,1.05],[.38,.93],[.29,.76],[.17,.65],[0,.62],[-.17,.65],[-.29,.76],[-.38,.93],[-.39,1.05],[-.33,1.22],[-.19,1.35]],
};
export const ROLE_PALETTE = {drive:{rim:'#e79264',edge:'#ffe0a3',face:'#613542'},precision:{rim:'#69c4b5',edge:'#cff9d8',face:'#214854'},allround:{rim:'#8acb85',edge:'#def4bf',face:'#345647'}} as const;
export function courtRole(id:string):RacketShapeRole|undefined {
  const model=rarityPoolModel(id);
  if(model?.slot==='racket'&&(model.role==='drive'||model.role==='precision'||model.role==='allround'))return model.role;
  const match=/^(?:[1-4]:racket:(?:common|rare|epic)|[34]:racket:legendary):(drive|precision)$/.exec(id);
  return match?.[1] as RacketShapeRole|undefined;
}
