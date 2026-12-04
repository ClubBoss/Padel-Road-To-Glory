import { ACTIVITIES_CATALOG } from '../../../content/catalogs/gameCatalog';
import { useGameStore } from '../../../application/store/gameStore';
import { formatCashCents, getDiscretionaryCashCents } from '../../../core/economy/ledger';
import { HOMES, homeId, movingOptions } from '../../../core/progression/housing';
import { HOME_ART } from '../../../game/assets/housingArt';

export function HousingChoices({ expanded, onMoved }: { expanded: boolean; onMoved: () => void }) {
  const state = useGameStore(s => s.state);
  const move = useGameStore(s => s.cmdMoveHome);
  const locked = useGameStore(s => s.careerMatchSaving || s.futureSchemaLocked || s.multiTabConflict);
  const home = homeId(state);
  const choices = movingOptions(state);
  const baseRest = ACTIVITIES_CATALOG.rest_bed_recovery!.durationSec;
  const spare = getDiscretionaryCashCents(state.economy);

  return <details open={expanded || undefined} className="padel-panel border rounded-xl px-3" data-testid="housing-choices">
    <summary className="min-h-[44px] flex items-center justify-between gap-2 cursor-pointer text-sm font-bold">
      Homes <span className="text-xs text-[var(--padel-muted)]">{HOMES[home].name}</span>
    </summary>
    <div className="flex flex-col gap-3 pb-3">
      <p className="text-xs text-[var(--padel-muted)]">A move is a one-time expense. Your furniture comes with you.</p>
      {choices.length === 0 && <p className="text-xs text-[var(--padel-sand)]">Loft recovery: {baseRest - HOMES.loft.restSecondsSaved} seconds per bed rest.</p>}
      {choices.map(choice => <article className="padel-inset border rounded-lg overflow-hidden" key={choice.id}>
        <img src={HOME_ART[choice.id]} alt="" className="housing-preview" />
        <div className="p-2.5 flex flex-col gap-1">
          <h3 className="text-sm font-bold">{choice.name} · {formatCashCents(choice.costCents)}</h3>
          <p className="text-xs text-[var(--padel-muted)]">Bed rest takes {baseRest - choice.restSecondsSaved}s.</p>
          {choice.creditCents > 0 && <p className="text-xs text-[var(--padel-muted)]">Includes {formatCashCents(choice.creditCents)} credit for your studio.</p>}
          {!choice.check.allowed && <div className="flex flex-col gap-1">
            <p className="text-xs text-[var(--padel-sand)]">{formatCashCents(choice.costCents - spare)} more above your living reserve</p>
            <progress className="w-full h-2 accent-[#e8a449]" max={choice.costCents} value={spare}
              aria-label={'Savings for ' + choice.name}/>
          </div>}
          {state.activeActivity && <p className="text-xs text-[var(--padel-muted)]">Finish this activity before moving.</p>}
          <button type="button" data-testid={'move-home-' + choice.id}
            className="min-h-[44px] w-full rounded-lg padel-control text-xs font-bold disabled:opacity-65"
            disabled={locked || Boolean(state.activeActivity) || !choice.check.allowed}
            onClick={async () => { if (await move(choice.id)) onMoved(); }}>
            Move to {choice.name} · {formatCashCents(choice.costCents)}
          </button>
        </div>
      </article>)}
    </div>
  </details>;
}
