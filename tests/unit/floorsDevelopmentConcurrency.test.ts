import { describe, expect, it } from 'vitest';
import { allocate, availableSp, axes, creditSet, creditTraining, freshRpg, learnAngle, level, permanentRank, toggleAngle } from '../../src/lib/legacies/progression';
import { CandidateCareer } from '../../src/experimental/liveSettlement/candidateCareer';
import { MemoryAuthority } from '../../src/experimental/liveSettlement/authority';

const time = 1796800400000;
describe('Development floors: budget, unlock and isolated save receipts', () => {
  it('retains the distinct Earth drill and earned-point pools through cap and repeated receipts', () => {
    let s = freshRpg();
    expect(learnAngle(s)).toBe(s); expect(toggleAngle(s)).toBe(s);
    for (let i = 0; i < 16; i++) s = creditSet(s, {id: 'live:' + i, won: false});
    expect(level(s)).toBe(8); expect(availableSp(s)).toBe(8);
    expect(creditSet(s,{id:'live:0',won:true})).toBe(s);
    for (const axis of axes) s = allocate(s, axis);
    expect(availableSp(s)).toBe(4);
    expect(s.ranks).toEqual({power:1,agility:1,control:1,endurance:1});
    s = learnAngle(s);
    expect(availableSp(s)).toBe(4); expect(s.learnedAngle).toBe(true);
    s = toggleAngle(s); expect(availableSp(s)).toBe(3);
    for(let i=0;i<6;i++) s=creditTraining(s,{id:'earth:'+i,axis:'endurance',effort:15});
    expect(permanentRank(s,'endurance')).toBe(3); expect(availableSp(s)).toBe(3);
    expect(creditTraining(s,{id:'earth:0',axis:'endurance',effort:99})).toBe(s);
    for (let i = 0; i < 3; i++) s = allocate(s, 'control');
    expect(availableSp(s)).toBe(0); expect(allocate(s,'power')).toBe(s);
    s=toggleAngle(s); expect(availableSp(s)).toBe(1);
  });
  it('credits one Earth session through concurrent stale tabs and discards only an unfinished session', async () => {
    const au = new MemoryAuthority();
    const a = new CandidateCareer(au,true), b = new CandidateCareer(au,true);
    const fresh = await a.open(time);
    expect(await a.write(fresh,{type:'train-earth'})).toBe('applied');
    const x = await a.open(), y = await b.open();
    const results = await Promise.all([a.write(x,{type:'advance',now:time+60000}),b.write(y,{type:'advance',now:time+60000})]);
    expect(results.filter(z=>z==='applied')).toHaveLength(1);
    const done = await a.open(); expect(done.save.rpg?.effort.endurance).toBe(15);
    expect(await a.write(done,{type:'train-earth'})).toBe('applied');
    const restarted=await b.open(); expect(await b.write(restarted,{type:'cancel-earth'})).toBe('applied');
    const cancelled=await a.open(); expect(cancelled.save.earth).toBeUndefined();
    expect(cancelled.save.rpg?.effort.endurance).toBe(15);
  });
});
