import { CheckCircle2, ClipboardCheck, Clock } from 'lucide-react';
import { useGameStore } from '../../../application/store/gameStore';
import {
  DEVELOPMENT_PROGRAMS,
  developmentAvailable,
  developmentCareerXp,
  developmentXp,
  type DevelopmentProgramId,
} from '../../../core/progression/developmentPrograms';

export function DevelopmentPrograms() {
  const state = useGameStore((s) => s.state);
  const nowMs = useGameStore((s) => s.nowMs);
  const start = useGameStore((s) => s.cmdStartDevelopment);
  const cancel = useGameStore((s) => s.cmdCancelDevelopment);
  if (!developmentAvailable(state)) return null;
  const run = state.developmentRun;
  const last = state.lastDevelopment;
  const minsLeft = run ? Math.max(0, Math.ceil((run.endsAtMs - nowMs) / 60_000)) : 0;
  const duration = run ? Math.max(1, run.endsAtMs - run.startedAtMs) : 1;
  const elapsed = run ? Math.max(0, Math.min(duration, nowMs - run.startedAtMs)) : 0;
  const pct = Math.round((elapsed / duration) * 100);

  return (
    <details
      open={Boolean(run)}
      className="mx-3 my-2 rounded-xl padel-panel border px-3"
      data-testid="development-programs"
    >
      <summary className="min-h-[44px] cursor-pointer flex items-center justify-between gap-2 text-sm font-semibold">
        <span className="inline-flex items-center gap-1.5 min-w-0">
          <ClipboardCheck className="w-4 h-4 text-[#7AB8EC] shrink-0" aria-hidden="true" />
          <span className="truncate">{run ? DEVELOPMENT_PROGRAMS[run.id].name : 'Coach Elena · Offline review'}</span>
        </span>
        {run ? (
          <span className="text-[11px] font-mono-nums text-[#7AB8EC] shrink-0">
            {minsLeft}m left · +{run.xp} XP
          </span>
        ) : (
          <span className="text-[11px] font-semibold text-[#62BF94] shrink-0">Free slot</span>
        )}
      </summary>
      <div className="flex flex-col gap-2 pb-3">
        {run ? (
          <>
            <div className="flex items-center justify-between text-xs text-[var(--padel-paper)]">
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-[#7AB8EC]" aria-hidden="true" />
                {minsLeft} min left · +{run.xp}{' '}
                {DEVELOPMENT_PROGRAMS[run.id].skill.replaceAll('_', ' ')} XP
              </span>
              <span className="font-mono-nums text-[#C6BCB0]">{pct}%</span>
            </div>
            <div
              role="progressbar"
              aria-label="Coaching review progress"
              aria-valuemin={0}
              aria-valuemax={duration}
              aria-valuenow={elapsed}
              className="h-2 rounded-full bg-[#121B22] overflow-hidden"
            >
              <div
                className="h-full rounded-full bg-[#7AB8EC] transition-all duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>
            <p className="text-[11px] text-[var(--padel-muted)]">
              Runs calmly in the background while you play or step away.
            </p>
            <button
              type="button"
              className="min-h-[44px] rounded-lg padel-control text-xs font-semibold"
              onClick={cancel}
            >
              Cancel review
            </button>
          </>
        ) : (
          <>
            {last && (
              <div className="rounded-lg bg-[#142621] border border-[#62BF94]/40 px-2.5 py-2 flex items-center gap-1.5 text-xs text-[#62BF94] font-semibold">
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  {DEVELOPMENT_PROGRAMS[last.id].name} finished · +{last.xp}{' '}
                  {DEVELOPMENT_PROGRAMS[last.id].skill.replaceAll('_', ' ')} XP
                </span>
              </div>
            )}
            <p className="text-xs text-[var(--padel-muted)]">
              Stepping away soon? Pick a free coaching review — Coach Elena finishes it while you play or close the app.
            </p>
            {(Object.keys(DEVELOPMENT_PROGRAMS) as DevelopmentProgramId[]).map((id) => {
              const program = DEVELOPMENT_PROGRAMS[id];
              const skillXp = developmentXp(state, id);
              const careerXp = developmentCareerXp(skillXp);
              const durLabel = program.minutes >= 60 ? `${program.minutes / 60}h` : `${program.minutes} min`;
              return (
                <button
                  key={id}
                  type="button"
                  className="min-h-[48px] rounded-xl padel-control px-3 py-2 text-left text-xs flex items-center justify-between gap-2"
                  onClick={() => start(id)}
                >
                  <span className="min-w-0">
                    <strong className="block text-[#FFF1DD]">{program.name}</strong>
                    <span className="text-[11px] text-[#C6BCB0]">
                      {durLabel} · {program.skill.replaceAll('_', ' ')} (+{careerXp} career XP)
                    </span>
                  </span>
                  <span className="font-mono-nums font-bold text-[#62BF94] shrink-0">
                    +{skillXp} XP
                  </span>
                </button>
              );
            })}
          </>
        )}
      </div>
    </details>
  );
}
