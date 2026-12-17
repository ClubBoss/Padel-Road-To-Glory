import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { createArchiveCareer } from '../v10g/sportFirst';
import { startHomeProgram } from '../v10c/development';
import { WaveX2Home } from './WaveX2Home';
import { WaveX2Athlete } from './WaveX2Athlete';

const state = createArchiveCareer(1000, 'sport-stable');
const ready = { axis: 'power', gain: 1, effort: 60 } as const;
const effortOnly = { axis: 'control', gain: 0, effort: 12 } as const;
const noOp = () => {};
const handoff = { rival: 'Nora & Sam', open: noOp };
const en = (english: string) => english;
const ru = (_english: string, russian: string) => russian;

function home(opts: Partial<Parameters<typeof WaveX2Home>[0]> = {}) {
  return renderToStaticMarkup(<WaveX2Home state={state} playtest experience complete ru={false} t={en}
    disabled={false} busyPlay={false} onPlay={noOp} onOpenMatchday={noOp} onOpenWardrobe={noOp}
    onOpenTraining={noOp} onUpgradeHome={noOp} onCollect={noOp} drillStatusButton
    drillReceipt={ready} {...opts} />);
}
function athlete(opts: Partial<Parameters<typeof WaveX2Athlete>[0]> = {}) {
  return renderToStaticMarkup(<WaveX2Athlete state={state} playtest convergence ru={false} t={en}
    disabled={false} tab="training" onTab={noOp} onEquip={noOp} onBuyCase={noOp} onTrainAxis={noOp}
    onToggleHomeProgram={noOp} onCancelHomeProgram={noOp} onStartCoach={noOp} onImproveAxis={noOp}
    onSelectSide={noOp} onInviteTrial={noOp} onSwitchPartner={noOp} onChoosePerk={noOp}
    drillReceipt={ready} {...opts} />);
}

describe('completed training → Matchday', () => {
  it('keeps Home Play first and gives the committed rank and named Match setup action a single clear place', () => {
    const html = home({ trainingMatch: handoff });
    expect(html).toContain('Training complete · Power: +60 effort · rank +1');
    expect(html).toContain('Shot pace · New base rank carries into Live.');
    expect(html).toContain('Next: Nora &amp; Sam');
    expect(html).toContain('>Match setup</button>');
    expect(html.indexOf('data-testid="wx-home-play"')).toBeGreaterThanOrEqual(0);
    expect(html.indexOf('data-testid="wx-home-play"')).toBeLessThan(html.indexOf('data-testid="training-match-setup"'));
    expect(html).not.toContain('data-testid="hd-home-status"');
  });

  it('distinguishes saved effort from a rank-up in Russian on Athlete', () => {
    const html = athlete({ trainingMatch: handoff, drillReceipt: effortOnly, ru: true, t: ru });
    expect(html).toContain('Занятие завершено · Контроль: +12 усилий');
    expect(html).toContain('Усилия сохранены. Ранг пока не вырос.');
    expect(html).toContain('Далее: Nora &amp; Sam');
    expect(html).toContain('>Подготовка к матчу</button>');
    expect(html).not.toContain('ранг +1');
  });

  it('does not offer a stale action during training, a committed match, or on other screens', () => {
    const active = startHomeProgram(state, 'power');
    const draft = { ...state, draft: {} as NonNullable<typeof state.draft> };
    for (const html of [
      home({ state: active, trainingMatch: handoff }), athlete({ state: active, trainingMatch: handoff }),
      home({ state: draft, trainingMatch: handoff }), athlete({ state: draft, trainingMatch: handoff }),
      home({ disabled: true, trainingMatch: handoff }), athlete({ disabled: true, trainingMatch: handoff }),
      home({ drillReceipt: undefined, trainingMatch: handoff }), athlete({ drillReceipt: undefined, trainingMatch: handoff }),
      athlete({ earthActive: true, trainingMatch: handoff }), athlete({ tab: 'equipment', trainingMatch: handoff }),
    ]) expect(html).not.toContain('data-testid="training-match-setup"');
  });

  it('keeps historical receipt surfaces unchanged when the V2 route is not offered', () => {
    expect(home()).toContain('data-testid="hd-home-status"');
    expect(home()).not.toContain('data-testid="training-match-setup"');
    expect(athlete()).toContain('data-testid="wx-training-receipt"');
    expect(athlete()).not.toContain('data-testid="training-match-setup"');
  });
});

it('labels the committed rank and ordinary Quick return without promising a Live effect', () => {
  const target = { ...handoff, mode: 'quick' as const };
  const enHtml = athlete({ trainingMatch: target });
  expect(enHtml).toContain('New base rank saved.');
  expect(enHtml).toContain('>Quick set setup</button>');
  expect(enHtml).not.toContain('carries into Live');
  const ruHtml = athlete({ trainingMatch: target, ru: true, t: ru });
  expect(ruHtml).toContain('Новый базовый ранг сохранён.');
  expect(ruHtml).toContain('>Подготовка к быстрому сету</button>');
  expect(ruHtml).not.toContain('действует в Live');
});

it('shows the actual Endurance completion on Home and Athlete without implying a sporting advantage', () => {
  const receipt = { axis: 'endurance', effort: 19, gain: 1 } as const;
  for (const html of [home({ trainingMatch: handoff, drillReceipt: receipt }),
    athlete({ trainingMatch: handoff, drillReceipt: receipt })]) {
    expect(html).toContain('Training complete · Endurance: +19 effort · rank +1');
    expect(html).toContain('New permanent Endurance rank saved.');
    expect(html).toContain('>Match setup</button>');
    expect(html).not.toContain('carries into Live');
  }
  const translated = athlete({ trainingMatch: { ...handoff, mode: 'quick' }, drillReceipt: receipt, ru: true, t: ru });
  expect(translated).toContain('Занятие завершено · Выносливость: +19 усилий · ранг +1');
  expect(translated).toContain('Новый постоянный ранг выносливости сохранён.');
  expect(translated).toContain('>Подготовка к быстрому сету</button>');
});

it('labels a saved development continuation separately from starting a match or rematching', () => {
  const html = home({ preparedDevelopment: true, trainingMatch: undefined });
  expect(html).toContain('Continue match setup');
  expect(html).not.toContain('>Play set</button>');
  const ruHtml = home({ preparedDevelopment: true, ru: true, t: ru });
  expect(ruHtml).toContain('Продолжить подготовку к матчу');
});

it('routes back to preparation, the unfinished set, or the finished receipt from Home without calling Play', () => {
  const draft = { ...state, draft: {} as NonNullable<typeof state.draft> };
  const cases = {
    prepared: 'Open prepared set',
    paused: 'Review paused set',
    result: 'Review saved result',
    quick: 'Open Quick setup',
    blocked: 'Review saved set',
  } as const;
  for (const [phase, label] of Object.entries(cases) as [keyof typeof cases, string][]) {
    const html = home({ state: draft, clubhouse: true, savedSet: phase });
    expect(html).toContain(label);
    expect(html).not.toContain('Continue match</button>');
  }
  expect(home({ state: draft, clubhouse: false, savedSet: 'result' }))
    .toContain('Continue match</button>');
});

it('keeps a completed drill actionable on Clubhouse Home even without an eligible match', () => {
  const drillContinuation = {remaining:8,open:noOp};
  const opts = {clubhouse:true,drillReceipt:effortOnly,drillContinuation};
  const english = home(opts);
  expect(english).toContain('Control: +12 effort');
  expect(english).toContain('8 effort to next base rank');
  expect(english).toContain('Review Control drills');
  expect(english).not.toContain('training-match-setup');
  expect(english.indexOf('wx-home-play')).toBeLessThan(english.indexOf('training-review-axis'));
  const russian = home({...opts,ru:true,t:ru,trainingMatch:{...handoff,mode:'quick'}});
  expect(russian).toContain('До следующего базового ранга: 8 усилий');
  expect(russian).toContain('К тренировкам: Контроль');
  expect(russian).toContain('Подготовка к быстрому сету');
  for (const blocked of [
    {...opts,disabled:true}, {...opts,busyPlay:true}, {...opts,clubhouse:false},
    {...opts,state:startHomeProgram(state,'power')},
    {...opts,state:{...state,draft:{} as NonNullable<typeof state.draft>}},
    {...opts,drillReceipt:{axis:'endurance' as const,gain:0,effort:19}},
    {...opts,drillReceipt:undefined},
  ]) expect(home(blocked)).not.toContain('training-review-axis');
});
