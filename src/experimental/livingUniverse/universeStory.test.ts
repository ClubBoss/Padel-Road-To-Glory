import { expect, it } from 'vitest';
import { getUniverseStory } from './universeStory';

it('keeps both localizations on the same four schools and three optional scenes', () => {
  const en = getUniverseStory('en');
  const ru = getUniverseStory('ru-RU');
  expect(en.schools.map(s => s.id)).toEqual(['tide','slipstream','kiln','bedrock']);
  expect(ru.schools.map(s => s.id)).toEqual(en.schools.map(s => s.id));
  expect(ru.schools.map(s => s.name)).toEqual(['Прилив','Поток','Горн','Опора']);
  expect(en.schools.map(s => s.philosophy.split(':')[0])).toEqual(['Control','Agility','Power','Endurance']);
  const structure = (s: typeof en) => s.scenes.map(({id,schoolId,previewOnly}) => [id,schoolId,previewOnly]);
  expect(structure(en)).toEqual([['opening','tide',false],['testimony','kiln',false],['final','bedrock',true]]);
  expect(structure(ru)).toEqual(structure(en));
  expect(en.scenes[2]?.caption).toMatch(/^Concept:/);
  expect(ru.scenes[2]?.caption).toMatch(/^Концепт:/);
  expect(getUniverseStory('unknown')).toEqual(en);
  for(const [i,scene] of en.scenes.entries()) expect(ru.scenes[i]?.caption).not.toBe(scene.caption);
});

it('gives all four schools distinct witness details and separates the local payoff from the older mystery', () => {
  for (const lang of ['en', 'ru']) {
    const story = getUniverseStory(lang);
    const witnesses = story.schools.map(s => s.witness);
    expect(new Set(witnesses).size).toBe(4);
    expect(witnesses.every(line => typeof line === 'string' && line.length > 10 && line.length < 115)).toBe(true);
    expect(story.scenes[0]?.caption).toContain(lang === 'ru' ? 'жетон' : 'keepsake');
    expect(story.scenes[1]?.caption).toContain(lang === 'ru' ? 'напарник' : 'partner');
    expect(story.scenes[2]?.caption).toContain(lang === 'ru' ? 'местный финал' : 'local final');
    expect(story.scenes[2]?.previewOnly).toBe(true);
  }
});
