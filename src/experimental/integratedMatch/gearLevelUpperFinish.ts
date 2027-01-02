// Presentation-only material masks for upper-level TEST cosmetics.
// Consumers must use the existing exact ID/level/art gate before invoking.
// Pure pixel selectors; no authority, equipment or movement mutation.
type Rgb=readonly [number,number,number];
type Stage=1|2|3|4|5;
export type UpperLevelFamily='solar'|'emerald'|'street-stop'|'table-ace'|'disco-set'|'court-chord';
export const UPPER_TRIM:Readonly<Record<UpperLevelFamily,readonly [Rgb,Rgb,Rgb]>>={
 solar:[[245,139,66],[255,227,174],[217,165,93]],
 emerald:[[92,184,160],[228,220,178],[160,239,210]],
 'street-stop':[[242,154,68],[236,235,220],[254,213,121]],
 'table-ace':[[222,79,64],[241,223,185],[220,178,99]],
 'disco-set':[[121,197,224],[237,247,254],[216,181,252]],
 'court-chord':[[173,120,73],[231,201,151],[214,166,87]],
};
export function isUpperLevelFamily(f:unknown):f is UpperLevelFamily{
 return typeof f==='string'&&Object.prototype.hasOwnProperty.call(UPPER_TRIM,f);
}
const near=(a:number,b:number,width=.035)=>Math.abs(a-b)<width;
export function upperRacketFinish(f:UpperLevelFamily,q:number,u:number,l:Stage,edge:boolean):Rgb|undefined{
 if(l===1)return;
 const [main,binding,mark]=UPPER_TRIM[f];const a=Math.abs(u);
 if(f==='street-stop'||f==='disco-set'||f==='court-chord'){
  // Literal STOP letters, intact glass and existing wooden instrument
  // details must remain readable: only outer edge and small peripheral mark.
  if(l===5&&a>.24&&a<.36&&near(q,1.11,.055))return mark;
  if(edge&&l>=4)return binding;
  if(edge||l>=3&&a>.25&&near(q,1.00,.035))return main;
  return;
 }
 if(f==='solar'){
  if(l===5&&near(a,.13,.04)&&near(q,1.12,.06))return mark;
  if(l>=4&&edge)return binding;
  if(near(q,.93+a*.55)||l>=3&&near(q,1.13-a*.42))return main;
 }else if(f==='emerald'){
  if(l===5&&Math.abs(q-1.10)+a<.08)return mark;
  if(l>=4&&edge)return binding;
  if(near(q,.90+a*.65)||l>=3&&near(q,1.23-a*.64))return main;
 }else{
  if(l===5&&near(q,1.12)&&a<.15)return mark;
  if(l>=4&&edge)return binding;
  if(edge||l>=3&&a>.18&&a<.29&&Math.floor(q*25)%3===0)return main;
 }
}
export function upperGripOffset(f:UpperLevelFamily,u:number):number{
 return f==='solar'?Math.abs(u)*.24:f==='emerald'?u*.25:f==='table-ace'?Math.abs(u)*.1:f==='court-chord'?u*.15:0;
}
export function upperGarmentFinish(f:UpperLevelFamily,slot:'jersey'|'shorts'|'shoes',rx:number,ry:number,l:Stage):Rgb|undefined{
 if(l===1)return;
 const [main,binding,mark]=UPPER_TRIM[f];const a=Math.abs(rx-.5);const hem=slot==='shoes'?ry>.86:ry>.91;
 let detail=false,construction=false,signature=false;
 switch(f){
 case 'solar': detail=near(ry,.33+a*.72);construction=near(ry,.61-a*.55);signature=near(ry,.25+a*.7,.045)&&a<.19;break;
 case 'emerald':detail=near(ry,.38+a*.58);construction=near(ry,.61-a*.68);signature=Math.abs(ry-.40)+a<.10;break;
 case 'street-stop':detail=near(ry,.45,.055)&&a>.16;construction=near(ry,.64,.045)&&a>.16;signature=near(ry,.30+rx*.40,.045)&&a>.22;break;
 case 'table-ace':detail=near(ry,.47+a*.40);construction=a>.31&&ry>.18&&ry<.65&&Math.floor(ry*18)%3===0;signature=near(ry,.31+a*.48,.04)&&a<.21;break;
 case 'disco-set':
  // Restrained, continuous diagonal seams survive the real court reduction;
  // tiny repeated checker glints do not. V adds one broader peripheral accent.
  detail=a>.31&&near(ry,.38+a*.34,.055);
  construction=a>.27&&near(ry,.56-a*.22,.065);
  signature=a>.24&&a<.42&&near(ry,.31+rx*.20,.065);
  break;
 case 'court-chord':detail=near(ry,.63-a*.28);construction=a>.31&&near(ry,.28+rx*.24,.055);signature=Math.abs(ry-.46)+a<.09;break;
 }
 if(l===5&&signature)return mark;
 if(l>=4&&hem)return binding;
 if(detail||l>=3&&construction)return main;
}
/** Upper headwear finish only on pre-existing material band; Disco closed
 * mirrored helmet/human face geometry is not changed. */
export function upperHeadwearTrim(f:UpperLevelFamily,l:Stage):string{
 const rgb=UPPER_TRIM[f][l===5?2:l===4?1:0];
 return 'rgb('+rgb.join(',')+')';
}
/** Draw in existing headwear local coordinates after known outline. Never
 * extend outside the hat or apply to athlete skin; mirrorball stays closed. */
export function drawUpperHeadwearFinish(ctx:CanvasRenderingContext2D,f:UpperLevelFamily,l:Stage,kind:string):void{
 if(l===1)return;
 ctx.save();
 const [base,light,signature]=UPPER_TRIM[f];
 const color=(v:Rgb)=>'rgb('+v.join(',')+')';
 const line=(points:readonly (readonly [number,number])[],rgb:Rgb,width:number)=>{
  ctx.beginPath();ctx.strokeStyle=color(rgb);ctx.lineWidth=width;
  points.forEach(([x,y],i)=>i===0?ctx.moveTo(x,y):ctx.lineTo(x,y));ctx.stroke();
 };
 if(kind==='mirrorball'&&f==='disco-set'){
  // Safely inside existing radius .96, center y=.40. Different coloured
  // tiles, not a face opening, no new sphere, no change to actor.
  ctx.fillStyle=color(base);ctx.fillRect(-.46,-.07,.20,.20);
  if(l>=3){ctx.fillStyle=color(signature);ctx.fillRect(.30,.35,.20,.20);}
  if(l>=4){ctx.fillStyle=color(light);ctx.fillRect(-.44,-.30,.20,.20);}
  if(l===5){ctx.fillStyle=color(signature);ctx.fillRect(-.19,-.26,.20,.20);}
 }else if(kind==='hardhat'||kind==='trilby'){
  const y=kind==='hardhat'?-.18:-.10;
  line([[-.35,y],[-.13,y+.035],[.14,y+.035],[.35,y]],base,.055);
  if(l>=3)line([[-.27,y-.10],[.02,y-.13],[.28,y-.10]],base,.04);
  if(l>=4)line([[-.35,y+.08],[0,y+.11],[.35,y+.08]],light,.045);
  if(l===5)line([[-.08,y],[0,y-.08],[.08,y]],signature,.065);
 }else if(kind==='band'||kind==='cap'||kind==='visor'){
  line([[-.38,.075],[-.14,.11],[.14,.11],[.38,.075]],base,.055);
  if(l>=3)line([[-.32,.035],[0,.072],[.32,.035]],base,.035);
  if(l>=4)line([[-.30,.15],[0,.18],[.30,.15]],light,.035);
  if(l===5)line([[-.07,.10],[0,.035],[.07,.10]],signature,.055);
 }
 ctx.restore();
}
