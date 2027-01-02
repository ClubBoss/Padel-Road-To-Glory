import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { createDelta, type DeltaState } from '../w19/deltaEngine';
import { freshInc, type IncState } from '../incrementalV02/state';
import { TrainingSheet } from './LivingHome';
import { freshLiving, startLiving } from './rules';

const state: DeltaState = { ...createDelta(0), livingV1: freshLiving() };
const inc = freshInc(state);
const render = (s: DeltaState = state, config: IncState = inc, noir = true) =>
  renderToStaticMarkup(<TrainingSheet state={s} inc={config} courtNoir={noir} act={() => undefined} disabled={false} needed={{axis:'power',target:5,title:'Club title'}} />);
const main = (html: string) => html.match(/<button[^>]+data-testid="cn-lh-action"[^>]*>[\s\S]*?<\/button>/)?.[0] ?? '';

describe('Court Noir Living training presentation', () => {
  it('selects the real needed drill with one explicit command and keeps all exercises discoverable', () => {
    const html = render();
    expect(html).toContain('data-testid="cn-lh-selected" data-drill="pushups"');
    expect(html.match(/data-testid="cn-lh-action"/g)).toHaveLength(1);
    expect(main(html)).toContain('Start training');
    expect(main(html)).toContain('Free');
    expect(html).toContain('Training energy');
    expect(html).toContain('Drive');
    expect(html).toContain('Matches never use it');
    expect(html).toContain('Effort/min');
    expect(html).toContain('home 3');
    expect(html).toContain('home 5');
    expect(html).toContain('home 7');
    expect(html).toContain('/assets/career-art/home/pushups.webp');
    for (const art of ['pushups','footwork','wall','rope']) expect(html).toMatch(new RegExp(`cn-lh-choice-art"[^>]*><img src="/assets/career-art/home/${art}.webp`));
  });
  it('explains long training goals as active time over more than one session, not unexplained effort', () => {
    const high = { ...state, athlete: { ...state.athlete, axes: { ...state.athlete.axes, power: 18 } } };
    const html = render(high);
    expect(html).toMatch(/Lv 19 · ~[0-9hmin s]+ training across sessions/);
    expect(html).not.toContain('effort to Lv 19');
  });
  it('defaults to the running drill and still offers a lawful Stop at the attribute cap', () => {
    const active = startLiving(state,'wall',0)!;
    const capped = {...active, athlete:{ ...active.athlete, axes:{ ...active.athlete.axes, control:30 } }};
    for (const s of [active,capped]) {
      const html=render(s);
      expect(html).toContain('data-testid="cn-lh-selected" data-drill="wall"');
      expect(main(html)).toContain('Stop training');
      expect(main(html)).not.toMatch(/<button[^>]+ disabled/);
      expect(html).toContain('Training now');
    }
  });
  it('makes rest explicit and disables the command without promising an automatic restart', () => {
    const html = render({ ...state, livingV1: { ...state.livingV1!, energyMs:0, tired:true } });
    expect(html).toContain('Resting');
    expect(main(html)).toMatch(/<button[^>]+ disabled/);
    expect(html).toContain('Nothing starts again by itself');
  });
  it('shows both actual axes for a legally opened combined exercise', () => {
    const active = startLiving(state,'ladder',2)!;
    const html = render(active,{...inc,tier:2});
    expect(html).toContain('data-testid="cn-lh-selected" data-drill="ladder"');
    expect(html).toContain('data-testid="cn-lh-axis-agility"');
    expect(html).toContain('data-testid="cn-lh-axis-control"');
    expect(html).toContain('Effort is split between both attributes');
    expect(main(html)).toContain('Stop training');
  });
  it('does not alter the old TrainingSheet rendering', () => {
    const html=render(state,inc,false);
    expect(html).not.toContain('cn-lh-action');
    expect(html).toContain('data-testid="lh-drill-pushups"');
    expect(html).toContain('data-testid="lh-drill-overheads"');
  });
});

it('reopens on the previous legal worked exercise when idle, without starting, but still prioritizes a required title exercise', () => {
  const stopped:DeltaState={...state,livingV1:{...state.livingV1!,energyMs:6000000,last:{drill:'wall',ms:300000,from:[5],to:[6],end:'stopped'}}};
  const optional=(s:DeltaState=stopped,config:IncState=inc)=>renderToStaticMarkup(<TrainingSheet state={s} inc={config} courtNoir act={()=>undefined} disabled={false} suggested="power"/>);
  const resumed=optional();
  expect(resumed).toContain('data-testid="cn-lh-selected" data-drill="wall"');
  expect(resumed).toContain('Last workout');
  expect(main(resumed)).toContain('Start training');
  expect(resumed).toContain('Wall ball, 5 min');
  expect(render(stopped)).toContain('data-testid="cn-lh-selected" data-drill="pushups"');
  const locked={...stopped,livingV1:{...stopped.livingV1!,last:{drill:'throws' as const,ms:300000,from:[4,5],to:[4,5],end:'stopped' as const}}};
  expect(optional(locked)).toContain('data-testid="cn-lh-selected" data-drill="pushups"');
  const full={...stopped,athlete:{...stopped.athlete,axes:{...stopped.athlete.axes,control:30}}};
  expect(optional(full)).toContain('data-testid="cn-lh-selected" data-drill="pushups"');
  const resting={...stopped,livingV1:{...stopped.livingV1!,energyMs:0,tired:true as const}};
  expect(main(optional(resting))).toMatch(/<button[^>]+ disabled/);
});
