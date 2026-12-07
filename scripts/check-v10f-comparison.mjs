import {mkdtempSync,cpSync,symlinkSync,readFileSync,writeFileSync,rmSync,mkdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {spawnSync} from 'node:child_process';
const root=process.cwd(),out=resolve(process.argv[2]??'artifacts/v10f/career.json');
const rows=[];
for(const mode of ['E','E-short','F','F-choice','F-distinct','F-distinct-rotation']){
 const dir=mkdtempSync(join(tmpdir(),'padel-f-compare-'));
 try{
  for(const f of ['src','scripts','package.json','tsconfig.json'])cpSync(join(root,f),join(dir,f),{recursive:true});
  symlinkSync(join(root,'node_modules'),join(dir,'node_modules'),'dir');
  if(mode.startsWith('F-distinct')){
   const f=join(dir,'src/experimental/w19/deltaEngine.ts');
   const before=readFileSync(f,'utf8');
   const after=before.replace('return s.localWins >= 2; }','return s.localWins >= 2 && (!s.world?.functional || s.cleared===4 || deltaFrontier(s).ordinaryRivals.every(r=>Boolean(s.world?.rivals[r.name]?.won))); }');
   if(after===before)throw Error('qualification seam missing');
   writeFileSync(f,after);
  }
  const r=spawnSync(join(root,'node_modules/.bin/tsx'),['scripts/check-v10f-career.ts',mode],{cwd:dir,encoding:'utf8',maxBuffer:8*1024*1024});
  if(r.status!==0)throw Error(r.stderr||r.stdout);
  rows.push(...JSON.parse(r.stdout).rows);console.log(mode,'complete');
 }finally{rmSync(dir,{recursive:true,force:true});}
}
mkdirSync(resolve(out,'..'),{recursive:true});
writeFileSync(out,JSON.stringify({seedsPerPolicy:12,setsPerCareer:96,policies:6,variants:6,rows},null,2));
