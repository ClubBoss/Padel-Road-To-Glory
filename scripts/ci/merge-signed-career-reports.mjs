// Fail-closed union of the two independent signed-career CI phase reports.
import assert from 'node:assert/strict';
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const ENGINES = ['chromium', 'firefox', 'webkit'];
const WRITE_FROM = ['0-8.json', '1-90.json', '2-130.json'];
const REFUSE = ['cut file', 'gear points moved by 0.000000001', 'one more cent in the wallet'];
const key = (engine, phase, name) => JSON.stringify([engine, phase, name]);
const names = JSON.parse(readFileSync(new URL('../qa/fixtures/v7-signed-careers/manifest.json', import.meta.url), 'utf8')).fixtures.map(f => f.file);
assert.equal(names.length, 27);
assert.equal(new Set(names).size, 27);
const [historyDir, crossDir, outDir] = process.argv.slice(2);
const candidate = process.env.CANDIDATE_SHA;
assert.match(candidate ?? '', /^[0-9a-f]{40}$/);
assert(historyDir && crossDir && outDir, 'need both artifact dirs and destination');
const read = dir => JSON.parse(readFileSync(join(dir, 'report.json'), 'utf8'));
const history = read(historyDir), cross = read(crossDir);
const historyKeys = new Set(), crossKeys = new Set();
for (const engine of ENGINES) {
  for (const name of names) historyKeys.add(key(engine, 'open', name));
  for (const name of REFUSE) historyKeys.add(key(engine, 'refuse', name));
  for (const name of WRITE_FROM) {
    crossKeys.add(key(engine, 'write', name));
    for (const writer of ENGINES) crossKeys.add(key(engine, 'read', name+' written by '+writer));
  }
}
assert.equal(historyKeys.size, 90);
assert.equal(crossKeys.size, 36);
function checked(report, expected) {
  assert.equal(report.candidateSha, candidate);
  assert.match(report.indexSha256, /^[0-9a-f]{64}$/);
  assert.match(report.verdict, new RegExp('^PASS: '+expected.size+'/'+expected.size+' checks in [0-9]+ s$'));
  assert(Number.isInteger(report.seconds) && report.seconds > 0);
  const pending = new Set(expected), starts = new Set(ENGINES);
  for (const row of report.results) {
    assert.equal(row.result, 'PASS', 'failed check');
    assert(Number.isFinite(row.ms) && row.ms >= 0, 'missing duration');
    if (row.phase === 'start') {
      assert.equal(row.name, 'browser');
      assert(starts.delete(row.engine), 'unexpected or duplicate browser start');
    } else assert(pending.delete(key(row.engine, row.phase, row.name)), 'unexpected or duplicate proof key');
  }
  assert.equal(starts.size, 0, 'missing browser start');
  assert.equal(pending.size, 0, 'missing proof key');
}
checked(history, historyKeys);
checked(cross, crossKeys);
assert.equal(history.indexSha256, cross.indexSha256, 'different release index bytes');
assert.equal(history.node, 'v22.23.5');
assert.equal(cross.node, 'v22.23.5');
const labels = ['playwright chromium 153.0.8010.12','playwright firefox 155.0','playwright webkit 26.6'];
assert.deepEqual(history.engines, labels.map(x=>x+': open 27/27, refuse 3/3'));
assert.deepEqual(cross.engines, labels.map(x=>x+': write 3/3, read 9/9'));
assert.deepEqual(history.written, []);
const writes = new Set(ENGINES.flatMap(engine => WRITE_FROM.map(name => JSON.stringify([engine,name]))));
for (const row of cross.written) {
  assert(writes.delete(JSON.stringify([row.writer,row.from])), 'unexpected/duplicate written career');
  assert(Number.isSafeInteger(row.sets) && row.sets > 0 && typeof row.matchId === 'string' && row.matchId.length > 0);
}
assert.equal(writes.size,0,'missing written career');
const results = [...history.results, ...cross.results.filter(row=>row.phase !== 'start')];
assert.equal(results.filter(row=>row.phase !== 'start').length, 126);
mkdirSync(outDir, {recursive:true});
for (const engine of ENGINES) for (const size of ['320x568','390x664']) {
  const name = 'recovery-'+engine+'-'+size+'.png', path=join(historyDir,name);
  assert.equal(readFileSync(path).subarray(0,8).toString('hex'),'89504e470d0a1a0a','missing or invalid recovery screenshot');
  copyFileSync(path,join(outDir,name));
}
const engines = labels.map(label=>label+': open 27/27, write 3/3, read 9/9, refuse 3/3');
const seconds = Math.max(history.seconds,cross.seconds);
const verdict = 'PASS: 126/126 checks in '+seconds+' s';
writeFileSync(join(outDir,'report.json'), JSON.stringify({
  verdict, seconds, splitPhases:true, phaseSeconds:{history:history.seconds,crossWrite:cross.seconds},
  dist:history.dist, candidateSha:candidate,indexSha256:history.indexSha256,
  written:cross.written,engines,node:history.node,results,
  partitionStarts:{history:history.results.filter(row=>row.phase==='start'),crossWrite:cross.results.filter(row=>row.phase==='start')},
},null,1));
console.log(verdict, 'phase proof seconds',JSON.stringify({history:history.seconds,crossWrite:cross.seconds}));
