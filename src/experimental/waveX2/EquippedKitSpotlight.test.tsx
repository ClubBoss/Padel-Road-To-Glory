import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { archiveModel } from '../bplus/archive';
import { buildEquipmentCoverageReport, mapNativeArchiveToEquipmentLoadout } from '../integratedMatch/contract';
import { EquippedKitSpotlight, KitComparisonStage } from './EquippedKitSpotlight';
import { gearValue } from './gearCompare';

it('identifies the actually equipped racket without calling shared court art an exact model', () => {
  const id = '4:racket:legendary';
  const mode = buildEquipmentCoverageReport(mapNativeArchiveToEquipmentLoadout({ racket: id }))
    .find(entry => entry.channel === 'racket')?.renderMode;
  expect(mode).toBe('fallback_base');
  const html = renderToStaticMarkup(<EquippedKitSpotlight slot="racket" id={id} mode={mode} ru={false} t={en => en} />);
  expect(html).toContain('The court uses a shared model.');
  expect(html).toContain('data-art="court"');
  expect(html).toContain('+' + gearValue(archiveModel(id).bonus.power));
  expect(html).not.toContain('<button');
});

it('shows independent stats without promising shoe art on the court', () => {
  const id = '1:shoes:common';
  const html = renderToStaticMarkup(<EquippedKitSpotlight slot="shoes" id={id} mode="unsupported" ru t={(_en, ru) => ru} />);
  expect(html).toContain('Только характеристики. Вид на корте не меняется.');
  expect(html).toContain('+' + gearValue(archiveModel(id).bonus.agility));
  const starter = renderToStaticMarkup(<EquippedKitSpotlight slot="shorts" id={undefined} mode="unsupported" ru t={(_en, ru) => ru} />);
  expect(starter).toContain('Стартовый комплект');
  expect(starter).not.toContain('club-worn-bonuses');
});

it('distinguishes the exact kit choice on a new Live court, separately from card art and stats', () => {
  const render = (props: Omit<Parameters<typeof KitComparisonStage>[0], 't'>, ru = false) =>
    renderToStaticMarkup(<KitComparisonStage {...props} t={(en, local) => ru ? local : en} />);
  const same = render({slot:'racket',worn:'3:racket:common',alternative:'4:racket:legendary'});
  expect(same).toContain('Same on-court appearance');
  expect(same).not.toContain('Racket shape changes');
  expect(render({slot:'racket',worn:'1:racket:common',alternative:'1:racket:epic'})).toContain('Racket shape changes');
  expect(render({slot:'jersey',alternative:'1:jersey:common'},true)).toContain('Цвет снаряжения изменится');
  expect(render({slot:'shoes',alternative:'1:shoes:common'})).toContain('Stats only; court appearance stays the same.');
  expect(render({slot:'shorts',alternative:'1:shorts:rare'},true)).toContain('Только характеристики');
});
