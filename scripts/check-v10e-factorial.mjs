import {mkdtempSync,cpSync,symlinkSync,readFileSync,writeFileSync,rmSync,mkdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {spawnSync} from 'node:child_process';
const root=process.cwd(),out=resolve(process.argv[2]??'artifacts/v10e/pacing.json');
const rows=[];
for(const mode of ['A','B','C','D']){
 const dir=mkdtempSync(join(tmpdir(),'padel-e-factor-'));
 try{
  for(const f of ['src','scripts','package.json','tsconfig.json'])cpSync(join(root,f),join(dir,f),{recursive:true});
  symlinkSync(join(root,'node_modules'),join(dir,'node_modules'),'dir');
  if(mode==='C'||mode==='D'){
   const f=join(dir,'src/experimental/w19/deltaEngine.ts');
   const before=readFileSync(f,'utf8');
   const after=before.replaceAll('Boolean(s.world && (!s.world.integrated || s.world.finishImportedSeries))',mode==='C'?'false':'true');
   if(after===before)throw Error('factorial seam missing');
   writeFileSync(f,after);
  }
  const r=spawnSync(join(root,'node_modules/.bin/tsx'),['scripts/check-v10e-pacing.ts',mode],{cwd:dir,encoding:'utf8',maxBuffer:8*1024*1024});
  if(r.status!==0)throw Error(r.stderr||r.stdout);
  rows.push(...JSON.parse(r.stdout).rows);
  console.log(mode,'complete');
 }finally{rmSync(dir,{recursive:true,force:true});}
}
mkdirSync(resolve(out,'..'),{recursive:true});
writeFileSync(out,JSON.stringify({seedsPerPolicy:12,setsPerCareer:96,policies:6,variants:4,rows},null,2));
