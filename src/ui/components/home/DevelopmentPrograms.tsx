import { useGameStore } from '../../../application/store/gameStore';
import {
  DEVELOPMENT_PROGRAMS, developmentAvailable, developmentXp, type DevelopmentProgramId,
} from '../../../core/progression/developmentPrograms';

export function DevelopmentPrograms() {
  const state = useGameStore(s => s.state);
  const nowMs = useGameStore(s => s.nowMs);
  const start = useGameStore(s => s.cmdStartDevelopment);
  const cancel = useGameStore(s => s.cmdCancelDevelopment);
  if (!developmentAvailable(state)) return null;
  const run = state.developmentRun;
  const last = state.lastDevelopment;
  return <details className="mx-3 my-2 rounded-xl padel-panel border px-3" data-testid="development-programs">
    <summary className="min-h-[44px] cursor-pointer content-center text-sm font-semibold">
      {run ? DEVELOPMENT_PROGRAMS[run.id].name : 'Coaching notes'}
    </summary>
    <div className="flex flex-col gap-2 pb-3">
      {run ? <>
        <p className="text-xs text-[var(--padel-paper)]">
          {Math.max(0, Math.ceil((run.endsAtMs - nowMs) / 60_000))} min left · +{run.xp} XP
        </p>
        <progress aria-label="Coaching review progress" max={run.endsAtMs - run.startedAtMs}
          value={Math.max(0, Math.min(run.endsAtMs - run.startedAtMs, nowMs - run.startedAtMs))}/>
        <button type="button" className="min-h-[44px] rounded-lg padel-control text-xs" onClick={cancel}>Cancel review</button>
      </> : <>
        {last && <p className="text-xs text-[#62BF94]">{DEVELOPMENT_PROGRAMS[last.id].name} finished · +{last.xp} XP</p>}
        <p className="text-xs text-[var(--padel-muted)]">Send notes to your coach. The review continues while you play or are away.</p>
        {(Object.keys(DEVELOPMENT_PROGRAMS) as DevelopmentProgramId[]).map(id => {
          const program = DEVELOPMENT_PROGRAMS[id];
          return <button key={id} type="button" className="min-h-[44px] rounded-lg padel-control px-2 text-left text-xs"
            onClick={() => start(id)}>{program.name} · {program.minutes} min · +{developmentXp(state, id)} {program.skill.replaceAll('_', ' ')} XP</button>;
        })}
      </>}
    </div>
  </details>;
}
