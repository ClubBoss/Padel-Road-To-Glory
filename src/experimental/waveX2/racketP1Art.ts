// Separate six-model donor registry: all original cards remain available to
// ordinary releases and older DEV diagnostic routes. Local Alpha only.
import raw from './racketP1ArtData.json';
import {localAlphaArtRoute} from './alphaArtBuild';
declare const __PADEL_ALPHA_ART_LOCAL__: boolean;
type Entry={readonly family:string;readonly source:string;readonly sourceSha256:string;readonly levels:Readonly<Record<string,{path:string;sha256:string}>>};
export const RACKET_P1_ART:Readonly<Record<string,Entry>>=raw;
export function racketP1ArtPath(id:string|undefined,level:unknown,href:unknown=typeof location==='undefined'?undefined:location.href):string|undefined {
 if(typeof __PADEL_ALPHA_ART_LOCAL__==='undefined'||__PADEL_ALPHA_ART_LOCAL__!==true)return;
 if(!localAlphaArtRoute(href)||!id||typeof level!=='number'||!Number.isInteger(level)||level<1||level>5)return;
 return RACKET_P1_ART[id]?.levels[String(level)]?.path;
}
