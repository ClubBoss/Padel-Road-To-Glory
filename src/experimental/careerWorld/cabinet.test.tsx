import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { createArchiveCareer } from '../v10g/sportFirst';
import type { IncState } from '../incrementalV02/state';
import { cabinetTitleIds } from './cabinet';
import { TitleLog } from './CareerWorld';
import { freshWorldBlock } from './model';

it('presents actual titles after loss of diary without inventing opponent, score or date', () => {
  const delta={...createArchiveCareer(1800000000000,'sport-stable'),cleared:1,arenaMedals:['glass' as const]};
  const world=freshWorldBlock(delta);
  const held=cabinetTitleIds(delta,{open:1},world.titles);
  expect(held).toEqual(['club-0','medal-glass','cup-open']);
  const html=renderToStaticMarkup(<TitleLog owned={held} inc={{world} as IncState} t={en=>en} ru={false}/>);
  expect(html.match(/data-testid="cw-undated-title"/g)).toHaveLength(3);
  expect(html).not.toMatch(/World Cup|Mia|\d:\d|Set \d/);
  expect(cabinetTitleIds(delta,{open:1},[['cup-world',50,'X',4,0]])).toEqual(held);
});
