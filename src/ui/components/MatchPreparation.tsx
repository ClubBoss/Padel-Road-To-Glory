import { useGameStore } from '../../application/store/gameStore';
import { ACTIVITIES_CATALOG } from '../../content/catalogs/gameCatalog';
import { preparationPlan, type PreparationMode } from '../../core/progression/preparation';

export function MatchPreparation({ urgent = false }: { urgent?: boolean }) {
  const state = useGameStore((s) => s.state);
  const start = useGameStore((s) => s.cmdStartPreparation);
  const navigate = useGameStore((s) => s.setActiveTab);
  const locked = useGameStore((s) => s.careerMatchSaving || s.futureSchemaLocked || s.multiTabConflict);
  const quick = preparationPlan(state, 'quick');
  const fresh = preparationPlan(state, 'fresh');
  const choices = [quick, fresh].filter((p) => p !== undefined);
  if (!choices.length) return null;
  const distinct = choices.filter(
    (p, i) => i === 0 || p.activities.join(',') !== choices[0]!.activities.join(','),
  );
  return (
    <details
      open={urgent || undefined}
      data-testid="match-preparation-plans"
      className="rounded-xl padel-inset border px-3 py-1"
    >
      <summary className="min-h-[44px] flex items-center justify-between gap-2 cursor-pointer text-xs font-bold text-[var(--padel-paper)]">
        <span>1-tap match prep</span>
        <span className="text-[11px] font-semibold text-[#62BF94]">Free reset</span>
      </summary>
      <p className="text-[11px] text-[var(--padel-muted)] pb-1">
        Free automatic warm-up &amp; recovery based on how you feel right now.
      </p>
      <div className="flex flex-col gap-1.5 pb-2.5">
        {distinct.map((p) => (
          <button
            key={p.mode}
            type="button"
            data-testid={'preparation-' + p.mode}
            disabled={locked}
            onClick={() => {
              start(p.mode as PreparationMode);
              navigate('home');
            }}
            className="w-full min-h-[44px] rounded-xl padel-control p-2.5 text-left disabled:opacity-50"
          >
            <span className="block text-xs font-bold text-[var(--padel-paper)]">
              {p.mode === 'quick' ? 'Quick reset' : 'Full match form'} · {p.seconds}s
            </span>
            <span className="block text-[11px] text-[var(--padel-muted)]">
              {p.activities.map((id) => ACTIVITIES_CATALOG[id]!.shortLabel).join(' → ')} · Free
            </span>
            <span className="block text-[11px] text-[#62BF94] mt-0.5">
              {p.mode === 'quick'
                ? 'Gets you eligible for court fast'
                : 'Restores fresh form for stronger rallies'}
            </span>
          </button>
        ))}
      </div>
    </details>
  );
}
