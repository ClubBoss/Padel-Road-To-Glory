import { expect, it, vi } from 'vitest';
import { IdbAuthority, MemoryAuthority, type CareerRow } from './authority';
import { CandidateCareer } from './candidateCareer';

const id='active-disposable-career';

/** Focused request-order fixture. Real IndexedDB recovery is checked in Chrome. */
function fixture(history:boolean, original?:CareerRow) {
  let tx: {oncomplete?:()=>void;onabort?:()=>void;objectStore:(name:string)=>unknown;abort:()=>void};
  let aborted=false, queued=0;
  const request=(result:unknown)=>{
    queued++;
    const req:{result:unknown;onsuccess?:(ev:unknown)=>void}={result};
    queueMicrotask(()=>{
      if(!aborted) req.onsuccess?.({target:req});
      queued--;
      if(!aborted&&!queued) tx.oncomplete?.();
    });
    return req;
  };
  const put=vi.fn();
  const cursor=vi.fn(()=>request(history?{key:'recorded-match-slot'}:null));
  const stores={career:{get:()=>request(original),put,get transaction(){return tx;}},claims:{openKeyCursor:cursor}};
  const transaction=vi.fn((names:string[])=>{
    tx={objectStore:(name)=>{if(!names.includes(name))throw Error('Store outside transaction');return stores[name as keyof typeof stores];},
      abort:()=>{aborted=true;tx.onabort?.();}};
    return tx;
  });
  const factory={open:()=>{
    const req:{result:unknown;onsuccess?:()=>void}={result:{transaction}};
    queueMicrotask(()=>req.onsuccess?.());
    return req;
  }} as unknown as IDBFactory;
  return {authority:new IdbAuthority('local-test',factory),put,cursor,transaction};
}

it('does not silently replace an absent career when its existing settlement ledger survives',async()=>{
  const m=fixture(true);
  await expect(m.authority.adopt(id,'{fresh}',{rejectIfLedgerExists:true})).rejects.toThrow('unavailable');
  expect(m.transaction).toHaveBeenCalledWith(['career','claims'],'readwrite');
  expect(m.cursor).toHaveBeenCalledOnce();
  expect(m.put).not.toHaveBeenCalled();
});

it('keeps legitimate fresh admission and existing-row reopen intact in a guarded profile',async()=>{
  const m=fixture(false);
  const row=await m.authority.adopt(id,'{fresh}',{rejectIfLedgerExists:true});
  expect(row).toEqual({careerId:id,rev:1,payload:'{fresh}'});
  expect(m.put).toHaveBeenCalledOnce();
  const existing=fixture(true,row);
  expect(await existing.authority.adopt(id,'{replacement}',{rejectIfLedgerExists:true})).toEqual(row);
  expect(existing.put).not.toHaveBeenCalled();
  expect(existing.cursor).not.toHaveBeenCalled();
});

it('uses the atomic guard only in the isolated solo Stamina profiles',async()=>{
  for(const staminaCareer of [true,false]) {
    const db=new MemoryAuthority();
    const adopt=vi.spyOn(db,'adopt');
    const career=new CandidateCareer(db,true,true,undefined,true,false,{staminaCareer});
    await career.open(1796800400000);
    if(staminaCareer) expect(adopt).toHaveBeenCalledWith(id,expect.any(String),{rejectIfLedgerExists:true});
    else expect(adopt).toHaveBeenCalledWith(id,expect.any(String));
  }
});
