import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { createArchiveCareer } from '../v10g/sportFirst';
import { AthletePlayingProfile } from './AthletePlayingProfile';

it('separates earned base, allocated ranks and worn kit without attributing them to a saved set', () => {
  const state = createArchiveCareer(1000, 'sport-stable');
  for (const ru of [false, true]) {
    const t = (en: string, local: string) => ru ? local : en;
    const html = renderToStaticMarkup(<AthletePlayingProfile state={state} ru={ru} t={t} ranks={{power:3}} openTraining={()=>{}} />);
    expect(html).toContain(ru ? 'Быстрый сет Арены учитывает базу' : 'Arena Quick uses the base column');
    expect(html).toMatch(/wx-playing-profile-power".*?<td>4<\/td><td>\+3<\/td><td>\+[^<]+<\/td>/);
    expect(html).toContain(ru ? 'К тренировкам' : 'Open training');
    expect(html).toContain(ru ? 'Выносливость тренируется отдельно; здесь её модификатор не показан.' : 'Endurance trains separately; this comparison shows no Endurance modifier.');
    expect(html).not.toContain('wx-playing-profile-endurance');
    const frozen = {...state, draft:{plan:'balanced',rivalName:'Mia & Leo'}} as typeof state;
    const draft = renderToStaticMarkup(<AthletePlayingProfile state={frozen} ru={ru} t={t} ranks={{}} />);
    expect(draft).toContain(ru ? 'Подготовленный сет сохраняет' : 'The prepared set keeps its saved setup');
    expect(draft).not.toContain('Open training');
    expect(renderToStaticMarkup(<AthletePlayingProfile state={{...state,archive:undefined}} ru={ru} t={t} ranks={{}} />)).toBe('');
  }
});
