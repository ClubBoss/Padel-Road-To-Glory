import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { freshArchive, type ArchiveProgress } from './archive';
import { EquipmentMasteryPanel } from './EquipmentMasteryPanel';

it('distinguishes separate four-piece outfit effects from worn Merge and keeps the legacy profile wording',()=>{
  const base: ArchiveProgress={...freshArchive('sport-stable'),equipmentMastery:1};
  const html=(archive:ArchiveProgress,ru=false)=>renderToStaticMarkup(<EquipmentMasteryPanel archive={archive} ru={ru}/>);
  expect(html(base)).toContain('No full-set bonus');
  const outfit={...base,outfitStyles:1 as const};
  expect(html(outfit)).toContain('Four-piece outfit bonuses are separate');
  expect(html(outfit)).not.toContain('No full-set bonus');
  expect(html(outfit,true)).toContain('Бонусы комплекта из четырёх вещей учитываются отдельно');
  const rpg3={...outfit,incremental3V1:1 as const,economyPilotV1:1 as const};
  expect(html(rpg3)).toContain('Equipment Mastery · Merge');
  expect(html(outfit)).toContain('Equipment Mastery (local test)');
});
