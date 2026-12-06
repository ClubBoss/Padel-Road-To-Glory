import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { RallyCourt } from '../../../ui/components/RallyCourt';
import { MasterclassAthlete } from './MasterclassAthlete';
import { MasterclassRewardFeedback } from './MasterclassRewardFeedback';
import { MasterclassGoalRibbon, MasterclassResourceStrip } from './MasterclassHud';
import type { CompetitionTier } from '../../../core/match/competitionLadder';

const courtProps = { leftName: 'Alex', rightName: 'Mateo', rivalNames: ['One', 'Two'], playerSide: 'left' as const };
const tiers: readonly CompetitionTier[] = ['local', 'regional', 'champion'];

describe('Masterclass Delta-only presentation', () => {
  it('preserves the canonical court and does not introduce the Delta art there', () => {
    const html = renderToStaticMarkup(<RallyCourt {...courtProps}/>);
    expect(html).toContain('/assets/w13/municipal-court.png');
    expect(html).not.toContain('masterclass-court-backdrop');
    expect(html.match(/data-actor=/g)).toHaveLength(4);
  });
  it.each(tiers)('renders the recorded venue and four independent actors: %s', tier => {
    const html = renderToStaticMarkup(<RallyCourt {...courtProps} deltaPresentation tier={tier} reducedMotion/>);
    expect(html).toContain('data-masterclass-tier="' + tier + '"');
    expect(html.match(/data-actor=/g)).toHaveLength(4);
    expect(html.match(/data-player="true"/g)).toHaveLength(1);
    expect(html.match(/data-masterclass-athlete=/g)).toHaveLength(4);
  });
  it('renders separate contact and celebration poses with the same identity', () => {
    const smash = renderToStaticMarkup(<svg><MasterclassAthlete athlete="hero_pro" pose="overhead"/></svg>);
    const win = renderToStaticMarkup(<svg><MasterclassAthlete athlete="hero_pro" pose="celebrate"/></svg>);
    expect(smash).toContain('data-masterclass-athlete="hero_pro"');
    expect(win).toContain('data-masterclass-athlete="hero_pro"');
    expect(smash).not.toEqual(win);
  });
  it('uses only caller-supplied reward text and disables milestone motion on request', () => {
    const html = renderToStaticMarkup(<MasterclassRewardFeedback tone="milestone" testId="receipt" reducedMotion>+$12 / 24 XP</MasterclassRewardFeedback>);
    expect(html).toContain('+$12 / 24 XP');
    expect(html).toContain('data-reward-tone="milestone"');
    expect(html).not.toContain('masterclass-reward');
  });
  it('shows exact resources and the caller-supplied goal without owning state', () => {
    const html = renderToStaticMarkup(<><MasterclassResourceStrip cashLabel="Cash" cash="$12.00" xpLabel="XP" xp={24}/><MasterclassGoalRibbon label="Goal">Win one set</MasterclassGoalRibbon></>);
    expect(html).toContain('$12.00');
    expect(html).toContain('delta-cash');
    expect(html).toContain('delta-next-goal');
    expect(html).toContain('Win one set');
  });
});
