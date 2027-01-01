/** Exact approved provisional curve, parameterized by the already frozen first 25 levels. */
export const skillThresholds=(initial:readonly number[]):readonly number[]=>{
 const slowFrom=25,slowTo=30;
 const out=initial.slice(0,slowFrom);
 let step=out[slowFrom-1]!-out[slowFrom-2]!,xp=out[slowFrom-1]!;
 for(let level=slowFrom+1;level<=100;level++){
  step*=1+.02+(.035-.02)*Math.max(0,Math.min(1,(level-slowFrom)/(slowTo-slowFrom)));
  xp+=step;out.push(Math.ceil(xp));
 }
 return Object.freeze(out);
};
