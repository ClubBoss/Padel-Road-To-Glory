// Build-time constant: standard vite.config always false, dedicated local
// release config explicitly true. This is an art-only switch, never save authority.
declare const __PADEL_ALPHA_ART_LOCAL__: boolean;
export const ALPHA_ART_LOCAL_BUILD=typeof __PADEL_ALPHA_ART_LOCAL__!=='undefined'&&__PADEL_ALPHA_ART_LOCAL__===true;
export const ART_TEST_BUILD=import.meta.env.DEV||ALPHA_ART_LOCAL_BUILD;
/** Read actual href, not the virtual page's trusted loopback hostname.
 * The normal release page already validates and normalizes the existing
 * unifiedAlphaTest mark; this independent gate cannot activate on a remote URL. */
export function localAlphaArtRoute(href:unknown,compiled=ALPHA_ART_LOCAL_BUILD):boolean{
 if(!compiled||typeof href!=='string')return false;
 let url:URL;try{url=new URL(href);}catch{return false;}
 const q=url.searchParams,lang=q.getAll('lang');
 return (url.protocol==='http:'||url.protocol==='https:')&&['localhost','127.0.0.1','[::1]'].includes(url.hostname)&&url.pathname==='/'&&
 q.getAll('unifiedAlphaTest').length===1&&q.get('unifiedAlphaTest')==='1'&&
 ['worldRatingTest','worldLongRatingTest','worldComparableRatingTest'].filter(k=>q.has(k)).length<=1&&[...q.keys()].every(k=>k==='unifiedAlphaTest'||k==='lang'||(k==='worldRatingTest'||k==='worldLongRatingTest'||k==='worldComparableRatingTest')&&q.getAll(k).length===1&&(q.get(k)==='1'||k==='worldComparableRatingTest'&&['2','3','4'].includes(q.get(k)??'')))&&lang.length<=1&&(!lang.length||lang[0]==='en'||lang[0]==='ru');
}
