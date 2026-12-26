import { expect, it } from 'vitest';
import { trainingStartCommitted } from './LivingHome';

it('auto-dismisses only a new exercise after an applied matching saved delta', () => {
  const started={livingV1:{now:{drill:'pushups'}}};
  const prompt={op:'home-train',drill:'pushups'} as const;
  expect(trainingStartCommitted(false,prompt,started)).toBe(true);
  for(const rejected of [undefined,null,false,{status:'rejected'},{livingV1:{now:undefined}},{livingV1:{now:{drill:'rope'}}}]) {
    expect(trainingStartCommitted(false,prompt,rejected)).toBe(false);
  }
  expect(trainingStartCommitted(true,prompt,started)).toBe(false);
  expect(trainingStartCommitted(true,{op:'home-stop'},started)).toBe(false);
});
