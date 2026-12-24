import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, expect, it } from 'vitest';
import { makeCandidateSeal, verifyCandidateSeal, isLocalCandidateLaunchOption } from './local-candidate-seal.mjs';

const identity={commit:'1'.repeat(40),tree:'2'.repeat(40)};
const temporary=[];
function bundle() {
  const path=mkdtempSync(join(tmpdir(),'padel-pin-'));
  temporary.push(path);
  mkdirSync(join(path,'assets'));
  writeFileSync(join(path,'index.html'),'<script type="module" src="/assets/root.js"></script>');
  writeFileSync(join(path,'assets/root.js'),'import("./court.js")');
  writeFileSync(join(path,'assets/court.js'),'export default "court"');
  writeFileSync(join(path,'third-party-licenses.md'),'License inventory');
  return path;
}
afterEach(()=>{ for(const path of temporary.splice(0))rmSync(path,{recursive:true,force:true}); });

it('pins the exact tree and every file, including a lazy-loaded court chunk, in stable order',()=>{
  const path=bundle(),c=makeCandidateSeal(path,identity);
  expect(c.files.map(x=>x.path)).toEqual(['assets/court.js','assets/root.js','index.html','third-party-licenses.md']);
  expect(verifyCandidateSeal(path,c,identity)).toEqual({count:4,htmlHash:c.files[2].sha256});
  expect(makeCandidateSeal(path,identity)).toEqual(c);
});

it('fails closed on a changed or missing lazy chunk even when the entry HTML did not change',()=>{
  const path=bundle(),c=makeCandidateSeal(path,identity);
  writeFileSync(join(path,'assets/court.js'),'export default "wrong"');
  expect(()=>verifyCandidateSeal(path,c,identity)).toThrow('assets/court.js');
  rmSync(join(path,'assets/court.js'));
  expect(()=>verifyCandidateSeal(path,c,identity)).toThrow('assets/court.js');
});

it('rejects extra artifacts and a seal from another source checkpoint',()=>{
  const path=bundle(),c=makeCandidateSeal(path,identity);
  expect(()=>verifyCandidateSeal(path,c,{...identity,tree:'3'.repeat(40)})).toThrow('checkpoint');
  writeFileSync(join(path,'assets/old.js'),'stale');
  expect(()=>verifyCandidateSeal(path,c,identity)).toThrow('assets/old.js');
});

it('does not accept missing entry or rights inventory as a complete bundle',()=>{
  const path=bundle();
  rmSync(join(path,'third-party-licenses.md'));
  expect(()=>makeCandidateSeal(path,identity)).toThrow('third-party-licenses.md');
});

it('rejects malformed file entries and repeated paths rather than treating them as absent',()=>{
  const path=bundle(),c=makeCandidateSeal(path,identity);
  expect(()=>verifyCandidateSeal(path,{...c,files:[...c.files,{path:'unreal'}]},identity)).toThrow('unreal');
  expect(()=>verifyCandidateSeal(path,{...c,files:[...c.files,c.files[0]]},identity)).toThrow('assets/court.js');
});

it('admits the explicit new local TEST launcher without changing existing gates',()=>{
  for(const option of ['--unified-premium-test-v1','--unified-premium-changeover-test-v1','--unified-premium-career-world-v1','--career-reputation-v1','--world-draw-test-v1','--rarity-overlap-test-v1','--unified-racket-roles-test','--authored-kit-motion-v1','--unified-vision-journey-test','--unified-vision-control-test','--unified-vision-long-term-test','--unified-vision-prime-test','--unified-vision-prime-physical-test','--unified-vision-prime-endurance-test','--unified-vision-ranked-world-test','--unified-vision-ranked-cup-test','--unified-vision-ranked-pro-test','--unified-vision-premium4-test','--unified-premium-collection-b-test','--unified-premium-sporting-control-test','--unified-premium-control-test','--unified-premium-journey-test','--unified-club-revisit-test','--unified-a633-v2-test','--unified-rpg-incremental3','--unified-assisted-manual-test','--port=5948','--unified-premium-economy-test','--unified-premium-economy-challenger','--unified-closed-alpha']) expect(isLocalCandidateLaunchOption(option)).toBe(true);
  for(const option of ['--unified-premium-test-v1=1','--unified-premium-changeover-test-v1=1','--unified-premium-career-world-v1=1','--career-reputation-v1=1','--world-draw-test-v1=1','--rarity-overlap-test-v1=1','--unified-racket-roles-test=1','--racketRolesV1','--authored-kit-motion-v1=1','--unified-premium-sporting-control-test=1','--premiumSportingControl1','--unified-rpg-incremental3=1','--rpgIncremental3','--host=0.0.0.0','--dual-stamina','--public']) expect(isLocalCandidateLaunchOption(option)).toBe(false);
});
