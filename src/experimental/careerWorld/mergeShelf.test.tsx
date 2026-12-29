import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { freshArchive, type ArchiveProgress } from '../bplus/archive';
import { masteryCopies, masteryLevel } from '../bplus/equipmentMastery';
import { MergeShelf } from './MergeShelf';

const base = freshArchive('sport-stable');
const archive: ArchiveProgress = { ...base, equipmentMastery: 1, owned: ['1:jersey:common', '2:shoes:rare'], equipped: { ...base.equipped, jersey: '1:jersey:common' } };
const html = (ru: boolean) => renderToStaticMarkup(<MergeShelf archive={archive} t={(en, rus) => ru ? rus : en} ru={ru} />);
describe('merge shelf', () => {
  it('shows every owned item once with its real level, copies and worn mark', () => {
    for (const id of archive.owned) expect(html(false).split(`equipment-mastery-item-${id}"`).length).toBe(2);
    expect(masteryLevel(masteryCopies(archive.cases).get('1:jersey:common') ?? 0)).toBe(1);
    expect(html(false)).toMatch(/level 1, worn, 0 of \d+ copies to Level 2/);
    expect(html(true)).toMatch(/уровень I, надето, 0 из \d+ копий до II/);
  });
  it('counts a collection from distinct slots', () => { expect(html(false).match(/1\/6/g)).toHaveLength(2); });
});
