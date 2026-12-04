import { Home, MapPin, Shield, User } from 'lucide-react';
import { useGameStore, type ActiveTab } from '../../application/store/gameStore';
import { getUnlockedNavTabs } from '../../core/discovery/discovery';
import { t } from '../../content/locales/en';

const NAV_SLOTS: { id: ActiveTab; labelKey: string; Icon: typeof Home }[] = [
  { id: 'home', labelKey: 'nav.home', Icon: Home },
  { id: 'town', labelKey: 'nav.town', Icon: MapPin },
  { id: 'court', labelKey: 'nav.court', Icon: Shield },
  { id: 'athlete', labelKey: 'nav.athlete', Icon: User },
];

/**
 * Stable, zero-shift bottom navigation bar.
 * Hidden at Minute-0 until the player finishes their first shift/drill (or skips guidance).
 * Uses a fixed 4-column grid so Home never shifts horizontally when additional tabs unlock.
 */
export function BottomNav() {
  const state = useGameStore((s) => s.state);
  const activeTab = useGameStore((s) => s.activeTab);
  const setActiveTab = useGameStore((s) => s.setActiveTab);

  const unlocked = getUnlockedNavTabs(state);
  if (unlocked.length === 0) return null;

  return (
    <nav
      aria-label="Primary navigation"
      className="sticky bottom-0 z-30 bg-[#14131A]/96 border-t border-[#FFE8C8]/12 px-2 py-1.5 safe-bottom shrink-0"
    >
      <div className="grid grid-cols-4 gap-1">
        {NAV_SLOTS.map(({ id, labelKey, Icon }) => {
          const isUnlocked = unlocked.includes(id);
          if (!isUnlocked) {
            return <div key={id} aria-hidden="true" className="min-h-[48px]" />;
          }
          const active = activeTab === id;
          const hasBadge =
            id === 'athlete' && state.unspentAxisPoints > 0;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              aria-current={active ? 'page' : undefined}
              className={`min-h-[48px] rounded-xl flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
                active
                  ? 'bg-[#262238] text-[#E8A449]'
                  : 'text-[#B5ABA0] hover:text-[#F5EFE6] hover:bg-[#1E1B2B]'
              }`}
            >
              <div className="relative">
                <Icon className="w-4 h-4" aria-hidden="true" />
                {hasBadge && (
                  <span className="sr-only">Unspent axis points available</span>
                )}
              </div>
              <span className="truncate max-w-full px-1">
                {t(labelKey)}
                {hasBadge ? ` (+${state.unspentAxisPoints})` : ''}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
