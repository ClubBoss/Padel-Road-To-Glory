import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { createArchiveCareer } from '../v10g/sportFirst';
import type { DeltaState } from '../w19/deltaEngine';
import { KitFittingPanel, MatchdayKitFittingScope, SportingKitCards } from './KitFittingPanel';
import { createKitFitting } from './kitFitting';
import { WaveX2Athlete } from './WaveX2Athlete';

describe('Equipment fitting entry (synthetic inventory)', () => {
  it('offers known owned options on opt-in Gear only and does not write on opening', () => {
    const base = createArchiveCareer(1000, 'sport-stable');
    const state: DeltaState = {...base,archive:{...base.archive!,
      owned:['1:racket:common','1:racket:rare','1:shoes:common','1:shoes:rare'],
      equipped:{racket:'1:racket:common',shoes:'1:shoes:common'},
    }};
    const before = JSON.stringify(state);
    const noOp = vi.fn();
    const confirm = vi.fn(async () => true);
    const render = (opts: Partial<Parameters<typeof WaveX2Athlete>[0]> = {}, ru = false) =>
      renderToStaticMarkup(<WaveX2Athlete playtest clubhouse convergence state={state} ru={ru} t={(en, local) => ru ? local : en}
        tab="equipment" disabled={false} onConfirmKitFitting={confirm}
        onTab={noOp} onEquip={noOp} onBuyCase={noOp} onTrainAxis={noOp} onToggleHomeProgram={noOp}
        onCancelHomeProgram={noOp} onBuyHomeEquipment={noOp} onStartCoach={noOp} onImproveAxis={noOp}
        onSelectSide={noOp} onInviteTrial={noOp} onSwitchPartner={noOp} onChoosePerk={noOp} {...opts} />);
    const id = 'data-testid="wx-kit-fitting"';
    const html = render();
    expect(html).toContain(id);
    expect(html).toContain('Fit a match kit');
    expect(html).toContain('data-testid="wx-kit-fit-racket"');
    expect(html).toContain('data-testid="wx-kit-fit-shoes"');
    expect(html).not.toContain('data-testid="wx-kit-fit-confirm"');
    expect(html).not.toContain('data-testid="wx-kit-fit-saved"');
    expect(html).toContain('data-testid="wx-kit-focus-power"');
    expect(html).toContain('data-testid="wx-kit-focus-agility"');
    expect(html).toContain('data-testid="wx-kit-lean"');
    expect(render({},true)).toContain('Подобрать комплект');
    expect(render({},true)).toContain('Усилить:');
    const open = vi.fn();
    const ordinary = {rival:'Marcos & Elena', mode:'live' as const, open};
    const presets = {ownedKitPresetNamespace:'career-integrity',developmentMatch:ordinary};
    const kitPresetId = 'data-testid="wx-owned-kit-presets"';
    expect(html).not.toContain(kitPresetId);
    expect(render(presets)).toContain(kitPresetId);
    expect(render(presets)).toContain('Save worn as A');
    expect(render(presets)).not.toContain('Equip original kit');
    expect(render({...presets,developmentMatch:{...ordinary, mode:'quick'}})).not.toContain(kitPresetId);
    expect(render({...presets,developmentMatch:undefined})).not.toContain(kitPresetId);
    expect(render(presets,true)).toContain('Сохранённые комплекты');
    expect(open).not.toHaveBeenCalled();
    for (const blocked of [render({ clubhouse:false }), render({ onConfirmKitFitting:undefined }), render({tab:'training'}),
      render({state:{...state,draft:{} as NonNullable<DeltaState['draft']>}}),
      render({state:{...state,archive:{...state.archive!,owned:['1:racket:rare'],equipped:{}}}})]) expect(blocked).not.toContain(id);
    expect(noOp).not.toHaveBeenCalled();
    expect(confirm).not.toHaveBeenCalled();
    expect(JSON.stringify(state)).toBe(before);
  });

  it('offers an older saved kit only in the ordinary Matchday fitting, marking new gear as retained', () => {
    const base = createArchiveCareer(1000, 'sport-stable');
    const worn = {racket:'1:racket:common', shoes:'1:shoes:common'} as const;
    const state: DeltaState = {...base,archive:{...base.archive!,
      owned:[worn.racket, worn.shoes, '1:racket:rare'], equipped:worn,
    }};
    const setItem = vi.fn();
    vi.stubGlobal('window', {localStorage: {getItem: () => JSON.stringify({version:1,career:1000,
      kits:{A:{racket:'1:racket:rare'}}}), setItem}});
    try {
      const confirm = vi.fn(async () => true);
      const panel = <KitFittingPanel state={state} disabled={false} ru={false} t={en => en}
        presetNamespace="ordinary" confirm={confirm} />;
      const html = renderToStaticMarkup(<MatchdayKitFittingScope.Provider value={{}}>{panel}</MatchdayKitFittingScope.Provider>);
      expect(html).toContain('data-testid="wx-owned-kit-older-review-A"');
      expect(html).toContain('keeping newly equipped gear');
      expect(html).not.toContain('data-testid="wx-owned-kit-review-A"');
      expect(html).not.toContain('data-testid="wx-kit-fit-confirm"');
      expect(renderToStaticMarkup(panel)).not.toContain('data-testid="wx-owned-kit-older-review-A"');
      expect(confirm).not.toHaveBeenCalled();
      expect(setItem).not.toHaveBeenCalled();
    } finally { vi.unstubAllGlobals(); }
  });

  it('opens a valid handed-off fitting as a draft only, and discards a stale archive revision', () => {
    const base = createArchiveCareer(1000, 'sport-stable');
    const state: DeltaState = {...base,archive:{...base.archive!,
      owned:['1:racket:common','1:overgrip:common'], equipped:{racket:'1:racket:common'},
    }};
    const fitting = createKitFitting(state, {overgrip:'1:overgrip:common'}, 'ordinary-collection')!;
    const confirm = vi.fn(async () => true);
    const render = (current: DeltaState) => renderToStaticMarkup(
      <MatchdayKitFittingScope.Provider value={{}}>
        <KitFittingPanel state={current} disabled={false} ru={false} t={en => en}
          confirm={confirm} initialFitting={fitting} />
      </MatchdayKitFittingScope.Provider>);
    expect(render(state)).toContain('data-testid="wx-kit-fit-preview"');
    expect(render(state)).toContain('data-testid="wx-kit-fit-confirm"');
    expect(render(state)).not.toContain('data-testid="wx-kit-fit-saved"');
    expect(render({...state,archive:{...state.archive!,revision:state.archive!.revision + 1}})).not.toContain('data-testid="wx-kit-fit-preview"');
    expect(confirm).not.toHaveBeenCalled();
  });

});

it('shows real item identifiers and same-feed observed contact in compact cards without action side effects',()=>{
  const base=createArchiveCareer(1000,'sport-stable');
  const state:DeltaState={...base,archive:{...base.archive!,owned:['1:racket:common','2:racket:common'],equipped:{racket:'2:racket:common'}}};
  const fitting=createKitFitting(state,{racket:'1:racket:common'})!;
  const onTry=vi.fn();
  // Presentation fixture only. Numeric contact proof remains in the existing authority journey.
  const hit={speed:21.76,tick:124,action:'smash' as const,preparation:1,technique:undefined,offGlass:false,x:-1.31,y:2.39,z:2.28,incoming:7.57};
  for(const ru of [false,true]){
    const t=(en:string,local:string)=>ru?local:en;
    const html=renderToStaticMarkup(<SportingKitCards fitting={fitting} matched={{worn:hit,proposed:{...hit,speed:21.6}}} t={t} ru={ru} onTry={onTry}/>);
    expect(html).toContain('data-model="2:racket:common"');
    expect(html).toContain('data-model="1:racket:common"');
    expect(html).toContain('wx-kit-practice-worn');expect(html).toContain('wx-kit-practice-proposed');
    expect(html).toContain(ru?'Не надето':'Not equipped');
    expect(html).toContain('21.76');expect(html).toContain('21.60');
    expect(html).toContain('<img');expect(html).not.toContain('100%');
  }
  expect(onTry).not.toHaveBeenCalled();
});

it('explains an unavailable Gear fitting without pretending to offer a usable fit', () => {
  const base=createArchiveCareer(1000,'sport-stable');
  const state:DeltaState={...base,archive:{...base.archive!,owned:['1:racket:common'],equipped:{racket:'1:racket:common'}}};
  const confirm=vi.fn(async()=>true);
  const render=(current:DeltaState)=>renderToStaticMarkup(<KitFittingPanel state={current} disabled={false} ru={false} t={en=>en}
    confirm={confirm} explainUnavailable />);
  expect(render(state)).toContain('data-testid="wx-kit-fit-unavailable"');
  expect(render(state)).toContain('two different equipment slots');
  expect(render({...state,draft:{} as NonNullable<DeltaState['draft']>})).toContain('Finish your prepared set');
  expect(render(state)).not.toContain('wx-kit-fit-confirm');
  expect(confirm).not.toHaveBeenCalled();
});
