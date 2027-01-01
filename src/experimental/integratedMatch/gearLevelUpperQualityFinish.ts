// Exact-id material refinements only. Caller must already be inside the
// existing local Art TEST with authoritative frozen equipment levels.
type Rgb=readonly [number,number,number];
type Stage=1|2|3|4|5;
const starts:Readonly<Record<string,Stage>>=Object.freeze({
 'r:shoes:ultra:sprint':1,'r:shorts:ultra:flex':1,'r:overgrip:ultra:firm':1,
 'r:shoes:legendary:stability':3,'r:jersey:legendary:focus':3,
 'r:shoes:ultra:tempo':2,'r:jersey:ultra:versatile':2,'r:shorts:ultra:stride':3,
 'r:overgrip:ultra:hybrid':2,'r:racket:ultra:precision':2,
});
export function upperQualityApplies(id:string|undefined,level:Stage):boolean{
 return Boolean(id&&Object.prototype.hasOwnProperty.call(starts,id)&&level>=starts[id]!);
}
const near=(a:number,b:number,w=.045)=>Math.abs(a-b)<w;
// These are bounded material pixels, not object shapes. Existing roster,
// pose, skin, hitbox and visual alpha remain under the existing renderer.
export function qualityRacketFinish(q:number,u:number,level:Stage,edge:boolean):Rgb|undefined{
 if(level<2)return;
 const a=Math.abs(u);
 if(level===5&&edge&&(q>1.12||a>.30))return [232,241,255];
 if(level>=4&&edge)return [185,229,245];
 if(level>=3&&a>.28&&near(q,1.03,.05))return [91,153,185];
 if(edge)return [126,208,220];
}
export function qualityGripFinish(id:string,q:number,u:number,level:Stage):Rgb|undefined{
 const iron=id==='r:overgrip:ultra:firm';
 if(level===1)return iron&&Math.floor((q+.08+u*.12)*23)%4===0?[157,128,80]:undefined;
 const c:Rgb=iron?[210,165,93]:[74,129,119];
 if(level===5&&q<.03)return iron?[250,220,161]:[220,189,135];
 if(level>=4&&Math.floor((q+.08)*36)%3===0)return iron?[220,195,146]:[227,197,147];
 if(Math.floor((q+.08+u*.12)*23)%3===0)return c;
}
export function qualityGarmentFinish(id:string,rx:number,ry:number,level:Stage):Rgb|undefined{
 const side=Math.abs(rx-.5);
 switch(id){
 case 'r:shoes:ultra:sprint':
  if(level===5&&rx>.62&&ry>.48&&ry<.71)return [230,191,116];
  if(level>=4&&ry>.83)return [201,181,150];
  if(level>=3&&rx>.48&&ry>.23&&ry<.57)return [106,112,105];
  if(level>=2&&near(ry,.62+.18*rx,.06))return [207,162,100];
  if(level===1&&near(ry,.66+.12*rx,.045))return [168,138,89];
  break;
 case 'r:shorts:ultra:flex':
  if(level===5&&side>.28&&near(ry,.43,.07))return [242,209,139];
  if(level>=4&&ry>.88)return [199,174,125];
  if(level>=3&&side>.32&&ry>.32&&ry<.49)return [201,165,96];
  if(level>=2&&side>.26&&ry>.25&&ry<.73)return [130,126,87];
  if(level===1&&side>.31&&near(ry,.42,.045))return [131,119,83];
  break;
 case 'r:shoes:legendary:stability':
  if(level===5&&rx>.65&&near(ry,.63,.08))return [232,193,119];
  if(level>=4&&ry>.81)return [186,74,62];
  if(level>=3&&rx<.25&&ry>.25&&ry<.68)return [74,55,56];
  break;
 case 'r:jersey:legendary:focus':
  if(level===5&&side<.08&&near(ry,.35,.06))return [241,212,154];
  if(level>=4&&ry>.91)return [203,82,66];
  if(level>=3&&side>.30&&ry>.32&&ry<.80)return [119,53,57];
  break;
 case 'r:shoes:ultra:tempo':
  if(level===5&&rx>.32&&rx<.66&&near(ry,.43,.09))return [238,202,136];
  if(level>=4&&ry>.82)return [228,189,132];
  if(level>=3&&rx>.24&&rx<.62&&ry>.25&&ry<.60)return [116,77,50];
  if(level>=2&&rx<.23&&ry>.26&&ry<.68)return [131,84,51];
  break;
 case 'r:jersey:ultra:versatile':
  // Trim only, leave the floral field visible and unchanged.
  if(level===5&&near(rx,.67,.075)&&near(ry,.35,.055))return [227,186,124];
  if(level>=4&&ry>.90)return [223,191,134];
  if(level>=3&&rx>.60&&rx<.78&&ry>.24&&ry<.44)return [38,89,85];
  if(level>=2&&(ry<.09&&side<.24||side>.38&&near(ry,.35,.055)))return [239,203,139];
  break;
 case 'r:shorts:ultra:stride':
  if(level===5&&side>.29&&near(ry,.47,.06))return [184,141,78];
  if(level>=4&&ry>.88)return [177,129,78];
  if(level>=3&&side>.29&&near(ry,.28+side*.30,.05))return [135,97,65];
  break;
 }
}
