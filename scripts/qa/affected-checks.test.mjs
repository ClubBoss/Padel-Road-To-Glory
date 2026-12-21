import { it as test } from 'vitest';
import assert from 'node:assert/strict';
import { planAffectedChecks, parseGitChanges } from './affected-checks.mjs';

test('combines mapped independent changes and deduplicates recommended browser suites', () => {
  const plan = planAffectedChecks([
    { status:'M', path:'src/experimental/waveX2/WaveX2Career.tsx' },
    { status:'A', path:'scripts/qa/archived-live-receive.ts' },
    { status:'M', path:'src/experimental/livingWorld7/LivingWorld.tsx' },
  ]);
  assert.equal(plan.mode,'targeted');
  assert.deepEqual(plan.domains,['career-world','archived-contact','rival-authoring','fixture-vault','archive-comparator']);
  assert.equal(plan.recommendations.filter(check=>check.id==='fast').length,1);
  assert.ok(plan.recommendations.some(check=>check.command?.includes('scripts/qa/archived-live-receive.test.ts')));
  assert.ok(plan.recommendations.some(check=>check.id==='career-world-tests'));
});

test('unknown, shared, deleted and type-changed paths refuse to narrow any mixed diff', () => {
  const mapped={status:'M',path:'src/experimental/waveX2/WaveX2Career.tsx'};
  const baseline=planAffectedChecks([mapped]);
  for (const risk of [
    {status:'M',path:'src/experimental/waveX2/WaveX2CareerView.tsx'},
    {status:'M',path:'scripts/local-candidate-seal.mjs'},
    {status:'A',path:'src/experimental/livingWorld7/new-widget.tsx'},
    {status:'D',path:'scripts/qa/archived-live-receive.test.ts'},
    {status:'T',path:mapped.path},
  ]) {
    const plan=planAffectedChecks([mapped,risk]);
    assert.equal(plan.mode,'full-manual');
    assert.deepEqual(plan.mandatory,baseline.mandatory);
    assert.ok(plan.recommendations.some(check=>check.id==='deep'));
    assert.ok(!plan.recommendations.some(check=>check.id==='career-world-tests'));
    assert.equal(plan.fallback.at(-1).path,risk.path);
  }
});

test('missing mapped check and empty diff do not certify anything', () => {
  const contact={status:'A',path:'scripts/qa/archived-live-receive.ts'};
  const gate=planAffectedChecks([contact],{ availablePaths:new Set() });
  assert.equal(gate.mode,'full-manual');
  assert.ok(gate.fallback.some(reason=>reason.path==='scripts/qa/archived-live-receive.test.ts'));
  const empty=planAffectedChecks([]);
  assert.equal(empty.mode,'no-committed-changes');
  assert.deepEqual(empty.mandatory,gate.mandatory);
});

test('uses NUL-delimited filenames without guessing word boundaries or accepting incomplete output', () => {
  assert.deepEqual(parseGitChanges('M\0foo title\nline\0A\0other.md\0'),[
    {status:'M',path:'foo title\nline'}, {status:'A',path:'other.md'},
  ]);
  assert.throws(()=>parseGitChanges('D\0'),/Malformed/);
  assert.throws(()=>parseGitChanges('M path without NUL'),/Malformed/);
});

test('recommends every consumer of the reused archive and journey readers without dropping mandatory gates', () => {
  const head = planAffectedChecks([
    {status:'M',path:'scripts/qa/journey-evidence.mjs'},
    {status:'M',path:'scripts/qa/rival-challenge-authoring.ts'},
  ]);
  assert.equal(head.mode,'targeted');
  assert.deepEqual(head.domains,['journey-evidence','rival-authoring','fixture-vault','archive-comparator']);
  assert.ok(head.recommendations.some(check=>check.id==='fixture-vault-tests'));
  assert.ok(head.mandatory.some(check=>check.id==='deep'));
});

test('recommends the standard Vitest runner for the planner tests', () => {
  const plan = planAffectedChecks([{status:'M',path:'scripts/qa/affected-checks.mjs'}]);
  assert.equal(plan.mode,'targeted');
  assert.equal(plan.recommendations.find(check=>check.id==='diff-planner-tests')?.command,
    'npm test -- scripts/qa/affected-checks.test.mjs');
});
