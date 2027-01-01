import { expect, it } from 'vitest';
import { sourceModuleCaseClashes, workingSourcePaths } from '../../scripts/ci/module-name-case.mjs';

/** macOS and Windows see case-only module spellings as the same import path; Linux CI does not. */
it('has no source modules whose import paths differ only by letter case', () => {
  expect(sourceModuleCaseClashes(workingSourcePaths())).toEqual([]);
});

it('detects a PR361-style index collision even if a filesystem cannot expose both spellings', () => {
  expect(sourceModuleCaseClashes([
    'src/album/CollectionMilestones.tsx',
    'src/album/collectionMilestones.ts',
    'src/other/collectionMilestones.ts',
  ])).toEqual(['src/album/CollectionMilestones / src/album/collectionMilestones']);
  expect(sourceModuleCaseClashes([
    'src/album/CollectionMilestones.tsx',
    'src/album/collectionMilestoneModel.ts',
    'src/other/collectionMilestones.ts',
  ])).toEqual([]);
});
