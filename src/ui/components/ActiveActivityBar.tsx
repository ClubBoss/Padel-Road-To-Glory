import { Briefcase, Dumbbell, Eye, Home, Moon, Square, Utensils } from 'lucide-react';
import { useGameStore } from '../../application/store/gameStore';
import { ACTIVITIES_CATALOG } from '../../content/catalogs/gameCatalog';
import { formatCashCents } from '../../core/economy/ledger';
import { getActiveActivityProgressMetrics } from '../../core/engine';

function formatSec(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return m > 0 ? `${m}m ${rem.toString().padStart(2, '0')}s` : `${s}s`;
}

/**
 * Persistent cross-tab active activity bar.
 * Shows honest progress units, credited vs expected rewards, view-only Follow/My Room toggle
 * when the athlete is away, and a quiet Stop control.
 */
export function ActiveActivityBar({ embedded = false }: { embedded?: boolean }) {
  const state = useGameStore((s) => s.state);
  const nowMs = useGameStore((s) => s.nowMs);
  const activeTab = useGameStore((s) => s.activeTab);
  const roomCameraMode = useGameStore((s) => s.roomCameraMode);
  const cmdSetRoomCameraMode = useGameStore((s) => s.cmdSetRoomCameraMode);
  const cmdStopActivity = useGameStore((s) => s.cmdStopActivity);

  const active = state.activeActivity;
  if (!active) return null;
  const act = ACTIVITIES_CATALOG[active.activityId];
  if (!act) return null;

  const metrics = getActiveActivityProgressMetrics(active, nowMs);
  const pct = Math.min(100, Math.round(metrics.progressFraction * 100));
  const isAway = act.location !== 'home';

  const CategoryIcon =
    act.category === 'work'
      ? Briefcase
      : act.category === 'training'
        ? Dumbbell
        : act.category === 'rest'
          ? Moon
          : Utensils;

  return (
    <div
      data-testid="active-activity-bar"
      className={(embedded ? 'activity-scene-bar' : 'activity-scene-bar sticky top-[61px] z-20') + ' shrink-0'}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <CategoryIcon className="w-4 h-4 text-[#E8A449] shrink-0" aria-hidden="true" />
          <div className="min-w-0">
            <div className="text-xs font-bold text-[#F5EFE6] truncate">
              {act.shortLabel}
              <span className="font-mono-nums font-normal text-[#B5ABA0] ml-1.5">
                {metrics.completedUnits}/{metrics.totalUnits}
              </span>
            </div>
            <div className="text-[11px] font-mono-nums text-[#B5ABA0] truncate">
              {formatSec(metrics.remainingMs)} left
              {metrics.expectedTotalCashCents > 0
                ? ` · ${formatCashCents(metrics.creditedCashCents)}/${formatCashCents(metrics.expectedTotalCashCents)}`
                : ''}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {isAway && activeTab === 'home' && (
            <button
              type="button"
              data-testid="camera-mode-toggle"
              onClick={() =>
                cmdSetRoomCameraMode(
                  roomCameraMode === 'my_room' ? 'follow_athlete' : 'my_room',
                )
              }
              className="min-h-[44px] px-2.5 rounded-lg padel-control text-[11px] font-semibold text-[#F5EFE6] inline-flex items-center gap-1 transition-colors"
            >
              {roomCameraMode === 'my_room' ? (
                <>
                  <Eye className="w-3.5 h-3.5 text-[#E8A449]" aria-hidden="true" />
                  <span>Follow</span>
                </>
              ) : (
                <>
                  <Home className="w-3.5 h-3.5 text-[#62BF94]" aria-hidden="true" />
                  <span>My Room</span>
                </>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={cmdStopActivity}
            aria-label={`Stop ${act.name}`}
            className="min-h-[44px] px-2.5 rounded-lg border border-[#FFE8C8]/15 hover:bg-[#2B202A] text-[11px] font-semibold text-[#E37A74] inline-flex items-center gap-1 transition-colors"
          >
            <Square className="w-3 h-3" aria-hidden="true" />
            <span>Stop</span>
          </button>
        </div>
      </div>

      <div className="h-1.5 w-full rounded-full bg-[#31413d] overflow-hidden" role="progressbar" aria-label={act.shortLabel + " progress"} aria-valuenow={pct}>
        <div
          className="h-full bg-[#E8A449] transition-[width] duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
