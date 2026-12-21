import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { freshRpg } from '../../lib/legacies/progression';
import { createArchiveCareer } from '../v10g/sportFirst';
import type { FlatDrivePilotView } from './FlatDrivePilotChoice';
import { LiveTechniqueChoice } from './LiveTechniqueChoice';

const active = {pathname:'/playtest', hostname:'127.0.0.1', search:'?closedAlpha1=1&world7=1&career8=1'};
const model: FlatDrivePilotView = {
  unlocked:true, earnedOrdinary:true, learned:false, equipped:false, learn:vi.fn(), toggle:vi.fn(),
};
const id = 'career-mastery-technique-flat-drive';
const manual = 'Manual aim stays yours';

function view(pilot: FlatDrivePilotView | undefined, power = 2, xp = 70, ru = false, frozen = false) {
  const rpg = {...freshRpg(), xp, sets:1, ranks:{...freshRpg().ranks, power}};
  return renderToStaticMarkup(<LiveTechniqueChoice delta={createArchiveCareer(1000,'sport-stable')} rpg={rpg} ru={ru}
    disabled={false} frozen={frozen} act={()=>{}} flatDrivePilot={pilot} />);
}

describe('isolated Flat Drive presentation', () => {
  it('does not add the node to other profiles or an unmarked Closed Alpha save', () => {
    expect(view(model)).not.toContain(id);
    try {
      vi.stubGlobal('window', {location:active});
      expect(view(undefined)).not.toContain(id);
    } finally { vi.unstubAllGlobals(); }
  });

  it('adds exactly one real technique, spends the existing refundable point by explicit action only', () => {
    try {
      vi.stubGlobal('window', {location:active});
      const locked = view({...model, earnedOrdinary:false}, 2);
      expect(locked).toContain('permanent Power rank 2');
      expect(locked).not.toContain(id + '-action');
      expect(view(model,1)).not.toContain(id+'-action');
      const ready = view(model);
      expect(ready.match(/data-talent-primitive="node"/g)).toHaveLength(3);
      expect(ready).toContain(id+'-action');
      expect(ready).toContain('Learn for free');
      expect(ready).toContain(manual);
      expect(ready).toContain('Auto-only · Local pilot');
      const learned = {...model, learned:true};
      expect(view(learned,2,0)).toContain('One free development point is needed');
      expect(view(learned,2,0)).not.toContain(id+'-action');
      expect(view(learned)).toContain('Equip · use 1 point');
      const equipped = {...learned, equipped:true};
      expect(view(equipped)).toContain('Equipped: Flat Drive');
      expect(view(equipped)).toContain('Unequip · return 1 point');
      for (const markup of [view(equipped,2,70,false,true), view({...equipped,locked:true})]) {
        expect(markup).toMatch(new RegExp(id + '-action"[^>]*disabled=""'));
      }
      expect(view(model,2,70,true)).toContain('Только Авто · Локальный тест');
      expect(model.learn).not.toHaveBeenCalled();
      expect(model.toggle).not.toHaveBeenCalled();
    } finally { vi.unstubAllGlobals(); }
  });
});
