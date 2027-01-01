import assert from 'node:assert/strict';
import test from 'node:test';
import { latestPhaseExecutions, choosePhaseArtifacts } from './signed-career-artifact-attempts.mjs';

const runId=100;
const job=(phase,id,conclusion='success',status='completed')=>({id,run_id:runId,name:'signed-careers phase ('+phase+')',status,conclusion});
const attempt=(number,...jobs)=>({attempt:number,jobs});
const h=job('history',1), c=job('cross-write',2);
const name=(phase,n)=>'signed-careers-phase-'+phase+'-attempt-'+n;
const selected=(attempts,n,names)=>choosePhaseArtifacts(names,latestPhaseExecutions(attempts,n,runId),n).map(r=>r.name);

test('normal 1/1 and aggregate-only retry keep exact original successful phases',()=>{
  const names=[name('history',1),name('cross-write',1)];
  assert.deepEqual(selected([attempt(1,h,c)],1,names),names);
  assert.deepEqual(selected([attempt(1,h,c),attempt(2)],2,names),names);
});

test('partial retry selects 1/2, keeps old failed evidence, even if old history job is repeated in metadata',()=>{
  const old=job('cross-write',2,'failure');
  const retry=job('cross-write',3);
  const names=[name('history',1),name('cross-write',1),name('cross-write',2)];
  assert.deepEqual(selected([attempt(1,h,old),attempt(2,retry)],2,names),
    [name('history',1),name('cross-write',2)]);
  assert.deepEqual(selected([attempt(1,h,old),attempt(2,h,retry)],2,names),
    [name('history',1),name('cross-write',2)]);
});

test('latest failed job cannot be replaced by an earlier success',()=>{
  assert.throws(()=>latestPhaseExecutions([attempt(1,h,c),attempt(2,job('cross-write',3,'failure'))],2,runId),
    /latest phase did not succeed/);
});

test('missing latest artifact is an error even if previous report exists',()=>{
  const both=[attempt(1,h,c),attempt(2,job('cross-write',3))];
  assert.throws(()=>selected(both,2,[name('history',1),name('cross-write',1)]),/missing latest phase artifact/);
  assert.throws(()=>selected([attempt(1,h,c)],1,[name('history',1)]),/missing latest phase artifact/);
});

test('numeric ordering supports attempt 10 without selecting attempt 9',()=>{
  const attempts=[attempt(1,h,c),...Array.from({length:8},(_,i)=>attempt(i+2)),attempt(10,job('cross-write',10))];
  assert.deepEqual(selected(attempts,10,[name('history',1),name('cross-write',1),name('cross-write',10)]),
    [name('history',1),name('cross-write',10)]);
});

test('duplicates, future/conflicting artifact, missing or malformed metadata fail closed',()=>{
  const expected=latestPhaseExecutions([attempt(1,h,c),attempt(2)],2,runId);
  const names=[name('history',1),name('cross-write',1)];
  assert.throws(()=>choosePhaseArtifacts([...names,names[0]],expected,2),/duplicate artifact/);
  assert.throws(()=>choosePhaseArtifacts([...names,name('history',2)],expected,2),/newer than latest job/);
  assert.throws(()=>choosePhaseArtifacts([...names,name('history',3)],expected,2),/impossible artifact attempt/);
  assert.throws(()=>choosePhaseArtifacts([...names,name('history',0)],expected,2),/unexpected phase artifact/);
  assert.throws(()=>latestPhaseExecutions([attempt(1,h),attempt(2)],2,runId),/missing phase metadata/);
  assert.throws(()=>latestPhaseExecutions([attempt(1,h,c)],2,runId),/incomplete attempt metadata/);
  assert.throws(()=>latestPhaseExecutions([attempt(2,h,c)],1,runId),/reordered attempt/);
  assert.throws(()=>latestPhaseExecutions([attempt(1,h,h,c)],1,runId),/duplicate phase execution/);
  assert.throws(()=>latestPhaseExecutions([attempt(1,h,c),attempt(2,job('history',1,'failure'))],2,runId),/conflicting repeated job conclusion/);
  assert.throws(()=>latestPhaseExecutions([attempt(1,{...h,run_id:99},c)],1,runId),/wrong phase job identity/);
});
