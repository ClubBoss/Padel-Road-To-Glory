import {renderToStaticMarkup} from 'react-dom/server';
import {expect, it} from 'vitest';
import {createArchiveCareer} from '../experimental/v10g/sportFirst';
import {ARCHIVE_SLOTS} from '../experimental/bplus/archive';
import {LegacyGearSummary} from './LegacyGearSummary';

it('counts distinct positions and never grants a stat or mutates a save',()=>{
 const s=createArchiveCareer(1800000000000,'sport-stable');
 s.archive!.owned=['1:racket:rare','1:racket:common','2:shoes:common'];
 s.archive!.equipped.racket='1:racket:rare';
 const before=JSON.stringify(s);
 const view=renderToStaticMarkup(<LegacyGearSummary state={s} ru={false}/>);
 expect(view).toContain('1/6');
 expect(view).toContain('No Endurance bonus');
 expect(view).toContain('+1.17');
 const ranked=renderToStaticMarkup(<LegacyGearSummary state={s} ru={false} ranks={{power:2}} />);
 expect(ranked).toContain('<b>'+ (s.athlete.axes.power+2) +'</b>');
 expect(ranked).toContain('+1.17');
 expect(JSON.stringify(s)).toBe(before);
});
it('recognizes a complete native series in Russian',()=>{
 const s=createArchiveCareer(1800000000000,'sport-stable');
 s.archive!.owned=ARCHIVE_SLOTS.map(a=>`1:${a}:common` as const);
 const view=renderToStaticMarkup(<LegacyGearSummary state={s} ru/>);
 expect(view).toContain('6/6');
 expect(view).toContain('✓ Собрано');
 expect(view).toContain('База + снаряжение');
});
