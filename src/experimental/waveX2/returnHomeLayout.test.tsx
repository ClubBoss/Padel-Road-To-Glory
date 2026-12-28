import { renderToStaticMarkup } from 'react-dom/server';
import { expect,it } from 'vitest';
import { ReturnSummaryCard } from './ReturnSummaryCard';
const noop=()=>{};
it('gives the real single bank action a compact side-by-side treatment without dropping the fact',()=>{
  const html=renderToStaticMarkup(<ReturnSummaryCard compact awayMs={5*3_600_000}
    lines={[{id:'income',en:'Earned while away: $12',ru:''}]} collectable={1200} onCollect={noop} onClose={noop} t={en=>en} ru={false}/>);
  expect(html).toContain('data-bank-only="true"');
  expect(html).toContain('Earned while away: $12');
  expect(html).toContain('Collect $12');
  expect(html).not.toContain('return-summary-play');
  const noBank=renderToStaticMarkup(<ReturnSummaryCard compact awayMs={5*3_600_000}
    lines={[{id:'sets',en:'2 career wins so far',ru:''}]} collectable={0} onClose={noop} t={en=>en} ru={false}/>);
  expect(noBank).not.toContain('data-bank-only');
});
