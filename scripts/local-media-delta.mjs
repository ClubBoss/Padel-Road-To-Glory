// P10/P11 local preparation only. Never reads player saves or sends build data.
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { verifyCandidateSeal } from './local-candidate-seal.mjs';

const m5ReceiptDigest = 'ae674fe6122d43a97eb8b8afea548aa808af99f7b32a189fe00ab02ef5580c6b';

function family(path) {
  if (/\.(woff2?|ttf|otf|eot|ttc)$/i.test(path)) return 'font';
  if (/\.(svg|png|webp|jpe?g|gif|avif|ico|bmp|apng|mov|mp4|webm|m4a|ogg|opus|mp3|wav|aac|flac)$/i.test(path)) return 'media';
  if (/(provenance|licen[sc]e|notice|copyright|(^|\/)ofl[-.])/i.test(path)) return 'notice';
  if (/\.json$/i.test(path) && /manifest/i.test(path)) return 'manifest';
  if (path === 'index.html' || /^assets\/[^/]+\.(css|js)$/.test(path)) return 'bundle';
  return 'unclassified';
}

export function compareEntries(previous,current) {
  const rows = {};
  for (const path of [...new Set([...previous.keys(),...current.keys()])].sort()) {
    const kind = family(path);
    const group = rows[kind] ??= { unchanged:0, added:[], modified:[], removed:[] };
    if (!previous.has(path)) group.added.push(path);
    else if (!current.has(path)) group.removed.push(path);
    else if (previous.get(path)!==current.get(path)) group.modified.push(path);
    else group.unchanged++;
  }
  return rows;
}

if (import.meta.url===pathToFileURL(process.argv[1] ?? '').href) {
  try {
    const [checkout,sealPath,m5Path] = process.argv.slice(2);
    if (!checkout || !sealPath || !m5Path || process.argv.length!==5) throw Error('Usage: node scripts/local-media-delta.mjs <built-checkout> <candidate-seal.json> <M5-candidate-inventory.json>');
    const bytes=readFileSync(m5Path);
    if (createHash('sha256').update(bytes).digest('hex')!==m5ReceiptDigest) throw Error('Not the pinned immutable M5 inventory.');
    const m5=JSON.parse(bytes), seal=JSON.parse(readFileSync(sealPath));
    const git=(ref)=>execFileSync('git',['-C',checkout,'rev-parse','--verify',ref],{encoding:'utf8'}).trim();
    const identity={commit:git('HEAD'),tree:git('HEAD^{tree}')};
    verifyCandidateSeal(resolve(checkout,'dist'),seal,identity);
    const rows=compareEntries(new Map(Object.entries(m5.files).map(([p,v])=>[p,v.sha256])),new Map(seal.files.map(({path,sha256})=>[path,sha256])));
    const changed=(r)=>r.added.length+r.modified.length+r.removed.length;
    const standaloneReview=Object.entries(rows).some(([k,r])=>k==='unclassified' || (k!=='bundle' && changed(r)>0));
    console.log(JSON.stringify({reference:m5.candidate,...identity,files:seal.files.length,rows,standaloneReview,changedBundleContentsNotCleared:Boolean(rows.bundle && changed(rows.bundle)),rights:'NOT ASSESSED; includes unchanged material. Bundled/inline/external content and dependency rights are not cleared. No distribution authority.'},null,2));
    if (standaloneReview) process.exitCode=2;
  } catch (error) { console.error(error.message); process.exitCode=1; }
}
