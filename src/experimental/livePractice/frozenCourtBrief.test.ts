import { describe, expect, it } from 'vitest';
import { MemoryAuthority } from '../liveSettlement/authority';
import { CandidateCareer } from '../liveSettlement/candidateCareer';
import { preparedLiveSetup } from '../liveSettlement/deltaAdapter';
import { incExtension } from '../incrementalV02/extension';
import { CONVERGENCE_SCALE, setupBuilds } from './sportingSetup';
import { frozenCourtBrief, frozenCourtPartner } from './frozenCourtBrief';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import { FrozenCourtPausePortrait } from './FrozenCourtPausePortrait';
import type { LoadedSetup } from './careerSetup';

const en = (value:string) => value;
const ru = (_en:string, value:string) => value;
async function fixtures() {
  const memory = new MemoryAuthority();
  const open = () => new CandidateCareer(memory,true,true,incExtension('phase2-200',2),true);
  const first = open();
  const fresh = await first.open(1796800400000);
  expect(await first.write(fresh, { type:'prepare', args:[false,'net_pressure',undefined,false,'Nora & Sam'], courtSideV1:'right' })).toBe('applied');
  const load = async (career:CandidateCareer): Promise<LoadedSetup> => {
    const opened = await career.open();
    const setup = preparedLiveSetup(opened.save.delta,opened.save.rpg)!;
    return {source:'career',setup,builds:setupBuilds(setup,CONVERGENCE_SCALE)};
  };
  return [await load(first),await load(open())] as const;
}
describe('frozen presentation on court break', () => {
  it('shows exactly the same plan and actually applied receiving side on the first open and restored draft', async () => {
    const [initial,restored] = await fixtures();
    expect(initial.setup.partnerId).toBe(restored.setup.partnerId);
    expect(initial.setup.rivalName).toBe(restored.setup.rivalName);
    expect(frozenCourtBrief(true,initial,en)).toBe('Set plan · Net pressure · Receive right');
    expect(frozenCourtBrief(true,initial,en,'patient_defense')).toBe('Plan now · Defend · Receive right');
    expect(frozenCourtBrief(true,restored,en)).toBe(frozenCourtBrief(true,initial,en));
    expect(frozenCourtBrief(true,restored,ru)).toBe('План сета · У сетки · Приём справа');
    expect(frozenCourtBrief(false,initial,en)).toBeUndefined();
  });

  it('never reads a preferred-side guess or claims an explicit receiving side not used by the Live build', async () => {
    const [loaded] = await fixtures();
    expect(frozenCourtBrief(true,{...loaded,setup:{...loaded.setup,courtSideV1:undefined,playerSide:'left'}},en))
      .toBe('Set plan · Net pressure');
    expect(frozenCourtBrief(true,{...loaded,builds:{...loaded.builds,alex:{...loaded.builds.alex!,courtSideV1:'left'}}},en))
      .toBe('Set plan · Net pressure');
    expect(frozenCourtBrief(true,{...loaded,setup:{...loaded.setup,bo3Leg:{version:'bo3-short-v1',ordinal:0,first:'near'}}},en))
      .toBeUndefined();
    expect(frozenCourtBrief(true,undefined,en)).toBeUndefined();
  });
});

it('selects only the catalog partner proven by the frozen ordinary career setup', async () => {
  const [initial, restored] = await fixtures();
  expect(frozenCourtPartner(true, initial)).toEqual({
    name: initial.setup.athletes[1]!.name, src: '/assets/wave-x8/busts/bust-mateo-192.webp',
  });
  expect(frozenCourtPartner(true, restored)).toEqual(frozenCourtPartner(true, initial));
  const sofia = { ...initial, setup: { ...initial.setup, partnerId: 'partner_sofia',
    athletes: [initial.setup.athletes[0], {...initial.setup.athletes[1],name:'Sofia Navarro'}, initial.setup.athletes[2], initial.setup.athletes[3]] } } satisfies LoadedSetup;
  expect(frozenCourtPartner(true, sofia)?.src).toBe('/assets/wave-x/portrait-sofia.webp');
  expect(renderToStaticMarkup(createElement(FrozenCourtPausePortrait, {partner:frozenCourtPartner(true, sofia)})))
    .toContain('alt="Sofia Navarro"');
  const notOnBreak = frozenCourtPartner(false, initial);
  expect(notOnBreak).toBeUndefined();
  expect(renderToStaticMarkup(createElement(FrozenCourtPausePortrait, {partner:notOnBreak}))).toBe('');
  expect(frozenCourtPartner(true, {...sofia,setup:{...sofia.setup,partnerId:'unknown'}})).toBeUndefined();
  expect(frozenCourtPartner(true,{...initial,setup:{...initial.setup,partnerId:'partner_sofia'}})).toBeUndefined();
  expect(frozenCourtPartner(true,{...initial,setup:{...initial.setup,bo3Leg:{version:'bo3-short-v1',ordinal:0,first:'near'}}})).toBeUndefined();
});
