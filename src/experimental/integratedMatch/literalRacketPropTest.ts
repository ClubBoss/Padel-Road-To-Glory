import { ROLE_FACE, type RacketShapeRole } from './racketRoleShape';

/** Unregistered, diagnostic-only visual concepts. Nothing here selects a model,
 * changes a save, or controls the ball. All shapes use the existing u/q court
 * raster contract, with q=0 hand socket and q=1 sweet spot. */
export const LITERAL_PROP_CONCEPTS = ['glass', 'skillet', 'ukulele', 'pizza-peel', 'table-paddle', 'stop-sign'] as const;
export type LiteralPropConcept = typeof LITERAL_PROP_CONCEPTS[number];
type Rgba = readonly [number, number, number, number];
type Rgb = readonly [number, number, number];
const rgba = (rgb:Rgb, alpha=255):Rgba => [rgb[0],rgb[1],rgb[2],alpha];
const dark = [24,31,37,255] as const;
const copper = [219,139,76,255] as const;
const steel = [176,192,191,255] as const;

/** Match the role's existing maximum width and height envelope. The width and
 * head length are visual only; neither q=0 nor q=1 ever shifts. */
export function literalPropRoleScale(role:RacketShapeRole) {
  const face = ROLE_FACE[role];
  return {
    width: Math.max(...face.map(([u])=>Math.abs(u)))/.43,
    length: (Math.max(...face.map(([,q])=>q))-1)/.46,
  };
}

const shadePeel=(n:number)=>Math.max(0,Math.min(1,n));
function inEllipse(u:number,q:number,cq:number,rx:number,ry:number) {
  return Math.hypot(u/rx,(q-cq)/ry) <= 1;
}

/** Distinct everyday-object silhouettes, not patterned paddles. A translucent
 * rectangular window panel, a round cast-iron pan, and a waisted wood
 * instrument held at its neck. Clear glass stays translucent at every size. */
export function literalPropColor(kind:LiteralPropConcept,role:RacketShapeRole,u:number,q:number,grip:Rgb):Rgba|undefined {
  const scale=literalPropRoleScale(role);
  const x=u/scale.width, y=1+(q-1)/scale.length;
  const ax=Math.abs(x);
  if(kind==='table-paddle'){
    if(q>=-.075&&q<=.70&&Math.abs(u)<=.075){
      return q<.27?rgba(grip):ax<.028?[233,181,109,255]:[136,78,40,255];
    }
    if(!inEllipse(x,y,1.015,.35,.350))return undefined;
    if(!inEllipse(x,y,1.015,.32,.32))return [209,161,95,255];
    return x<-.10&&y>1.05?[223,66,48,255]:[181,35,31,255];
  }
  if(kind==='stop-sign'){
    if(q>=-.075&&q<=.78&&Math.abs(u)<=.060)return q<.27?rgba(grip):ax<.025?steel:dark;
    const v=Math.abs(y-1.015);
    if(ax>.355||v>.355||ax+v>.503)return undefined;
    if(ax>.322||v>.322||ax+v>.455)return [243,242,229,255];
    const col=Math.floor((x+.28)/.037),row=Math.floor((1.137-y)/.049);
    // Original tiny 3×5 letters: readable near full prop preview, simplified on court.
    const letters=[['111','100','111','001','111'],['111','010','010','010','010'],['111','101','101','101','111'],['110','101','110','100','100']];
    if(row>=0&&row<5&&col>=0&&col<15&&col%4<3&&letters[Math.floor(col/4)]?.[row]?.[col%4]==='1')return [252,245,224,255];
    return [188,38,36,255];
  }
  if(kind==='pizza-peel'){
    // Flat wooden kitchen peel, compact shoulder/rounded rectangular blade.
    // A real handle at q=0 and the unshifted contact point q=1.
    if(q>=-.075&&q<=.67&&Math.abs(u)<=.072){
      if(q<.27)return rgba(grip);
      return ax<.028?[230,170,96,255]:[132,83,40,255];
    }
    const shoulder=.16+shadePeel((y-.60)/.27)*.205;
    const tip=.36-.12*shadePeel((y-1.20)/.17);
    if(y<.60||y>1.37||ax>Math.min(shoulder,tip))return undefined;
    if(ax>Math.min(shoulder,tip)-.029||y>1.345||y<.626)return [158,98,46,255];
    const grain=Math.floor((x+.4)*47)%4;
    return grain===0?[236,183,116,255]:grain===1?[211,150,82,255]:[224,167,98,255];
  }
  if (kind==='glass') {
    // A straight compact metal handle and isolated grip sleeve. No racket shaft.
    if(q>=-.075&&q<=.60&&Math.abs(u)<=.068) {
      if(q<.27)return rgba(grip);
      return ax<.027?steel:dark;
    }
    // Two metal mounting tabs on the lower straight edge, keeping the slab and
    // short handle within the original role envelope.
    if(ax>=.12&&ax<=.23&&y>=.43&&y<=.60)return y<.49?dark:steel;
    if(ax>.32||y<.48||y>1.33)return undefined;
    // Glass slab has straight edges and corners, not a rounded racket face.
    if(ax>.293||y<.507||y>1.303)return [117,223,240,255];
    if(ax>.267||y<.53||y>1.28)return [218,250,252,240];
    if(Math.abs(y-1.09+x*.7)<.023||Math.abs(y-.96+x*.7)<.010)return [232,252,252,224];
    return [100,199,221,112];
  }
  if(kind==='skillet') {
    if(q>=-.075&&q<=.74&&Math.abs(u)<=.085) {
      if(q<.27)return rgba(grip);
      return ax<.030?steel:dark;
    }
    if(!inEllipse(x,y,1.02,.365,.365))return undefined;
    if(!inEllipse(x,y,1.02,.325,.325))return x<-.12||y>1.18?steel:copper;
    if(!inEllipse(x,y,1.02,.284,.284))return x<-.06?[106,118,120,255]:dark;
    if(x<-.19&&y>1.05)return [104,111,114,255];
    if(ax<.085&&y<.78)return steel; // pan handle rivet
    return [61,66,68,255];
  }
  // The instrument is held upside down by its neck. Headstock never extends
  // farther behind the grip than the original shaft; no fictitious extra reach.
  if(q>=-.075&&q<=.21&&ax<=.106) {
    if(q<.13&&ax>.068)return steel;
    return q<.10?rgba(grip):[118,67,34,255];
  }
  if(q>=.13&&q<.78&&ax<=.060) {
    if(ax<.013||Math.floor(q*12)!==Math.floor((q+.014)*12))return [225,190,124,255];
    return [98,54,32,255];
  }
  // Two lobes overlap at a pinched waist rather than forming an oval paddle.
  const lower=inEllipse(x,y,1.17,.338,.215), upper=inEllipse(x,y,.82,.24,.185);
  if(!lower&&!upper)return undefined;
  const inset=inEllipse(x,y,1.17,.306,.184)||inEllipse(x,y,.82,.208,.153);
  if(!inset)return [106,58,29,255];
  if(inEllipse(x,y,.91,.087,.087))return [40,30,27,255];
  if(ax<.09&&y>1.20&&y<1.25)return [98,55,34,255]; // bridge
  if(ax<.037&&y<1.22&&Math.abs(x)>.015)return [244,216,159,255]; // paired visible strings
  return x<-.09?[232,169,89,255]:[192,114,49,255];
}
