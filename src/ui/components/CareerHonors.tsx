import type { AthleteState } from '../../core/types';
import { careerHonors } from '../../core/progression/careerHonors';

export function CareerHonors({ state }: { state: AthleteState }) {
  const honors = careerHonors(state);
  return (
    <details data-testid="career-honors" className="rounded-xl padel-panel border px-3 py-1.5">
      <summary className="min-h-[44px] cursor-pointer flex items-center justify-between text-sm font-bold text-[var(--padel-paper)]">
        <span>Career honors</span>
        <span className="text-xs font-mono-nums text-[var(--padel-sand)]">
          {honors.filter((h) => h.achieved).length}/{honors.length}
        </span>
      </summary>
      <div className="grid grid-cols-2 gap-2 pb-2">
        {honors.map((h) => (
          <div
            key={h.id}
            className={`rounded-lg p-2 text-xs border ${
              h.achieved
                ? 'bg-[#173028] border-[#57C492]/45 text-[var(--padel-paper)]'
                : 'padel-inset text-[var(--padel-muted)]'
            }`}
          >
            <strong className="block text-[var(--padel-paper)]">{h.name}</strong>
            <p className={h.achieved ? 'text-[#62BF94] font-semibold' : 'text-[var(--padel-muted)]'}>
              {h.achieved ? 'Earned' : `${Math.min(h.value, h.target)}/${h.target}`}
            </p>
          </div>
        ))}
      </div>
      <p className="text-[11px] text-[var(--padel-muted)] pb-2">
        Career milestones earned on court, not extra cash rewards.
      </p>
    </details>
  );
}
