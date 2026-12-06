import {
  Compass,
  Download,
  RotateCcw,
  Sparkles,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useState } from 'react';
import { useGameStore } from '../../application/store/gameStore';
import { clearDiagnostics, getDiagnostics } from '../../adapters/diagnostics/localDiagnostics';
import { BACKGROUNDS_CATALOG } from '../../content/catalogs/gameCatalog';
import { PRODUCT_ID, SAVE_SCHEMA_VERSION } from '../../core/types';
import { BottomSheet } from './BottomSheet';
import { NpcPortrait } from './NpcPortrait';

export function ProfileSettingsSheet({
  open,
  onClose,
  onOpenCompareLab,
}: {
  open: boolean;
  onClose: () => void;
  onOpenCompareLab?: () => void;
}) {
  const state = useGameStore((s) => s.state);
  const cmdToggleMute = useGameStore((s) => s.cmdToggleMute);
  const cmdToggleReducedMotion = useGameStore((s) => s.cmdToggleReducedMotion);
  const cmdToggleTextScale = useGameStore((s) => s.cmdToggleTextScale);
  const cmdSetGuidanceSkipped = useGameStore((s) => s.cmdSetGuidanceSkipped);
  const cmdResetSave = useGameStore((s) => s.cmdResetSave);
  const cmdImportSaveJson = useGameStore((s) => s.cmdImportSaveJson);
  const exportSaveJson = useGameStore((s) => s.exportSaveJson);

  const [importDraft, setImportDraft] = useState('');
  const [showImport, setShowImport] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [exportCopied, setExportCopied] = useState(false);
  const [showDiag, setShowDiag] = useState(false);

  const bg = BACKGROUNDS_CATALOG[state.backgroundId];
  const diagnostics = showDiag ? getDiagnostics().slice(-8).reverse() : [];

  const handleExport = async () => {
    const json = exportSaveJson();
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(json);
        setExportCopied(true);
        window.setTimeout(() => setExportCopied(false), 2500);
      } else {
        setImportDraft(json);
        setShowImport(true);
      }
    } catch {
      setImportDraft(json);
      setShowImport(true);
    }
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Athlete Profile & Settings"
      subtitle={`${PRODUCT_ID} · Schema v${SAVE_SCHEMA_VERSION} · Local Save`}
    >
      {/* Athlete Summary */}
      <div className="rounded-xl padel-inset border p-3 flex items-center gap-3">
        <NpcPortrait portraitKey="portrait_hero" alt={state.athleteName} size={48} />
        <div className="min-w-0">
          <div className="text-sm font-bold text-[var(--padel-paper)] truncate">{state.athleteName}</div>
          <div className="text-xs text-[var(--padel-muted)] truncate">
            {bg?.name ?? state.backgroundId} · Career Lv {state.careerLevel}
          </div>
          <div className="text-[11px] font-mono-nums text-[var(--padel-muted)]/85 mt-0.5">
            Power {state.axes.power} · Agility {state.axes.agility} · Control {state.axes.control}
          </div>
        </div>
      </div>

      {/* Accessibility & Audio */}
      <div className="flex flex-col gap-2">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--padel-muted)]">
          Display &amp; Audio
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={cmdToggleMute}
            className="min-h-[44px] px-3 rounded-xl padel-control text-xs font-semibold flex items-center justify-center gap-1.5"
          >
            {state.settings.muted ? (
              <VolumeX className="w-4 h-4 text-[#E37A74]" aria-hidden="true" />
            ) : (
              <Volume2 className="w-4 h-4 text-[#62BF94]" aria-hidden="true" />
            )}
            <span>{state.settings.muted ? 'Sound Off' : 'Sound On'}</span>
          </button>

          <button
            type="button"
            onClick={cmdToggleReducedMotion}
            className="min-h-[44px] px-3 rounded-xl padel-control text-xs font-semibold flex items-center justify-center gap-1.5"
          >
            <Sparkles className="w-4 h-4 text-[#E8A449]" aria-hidden="true" />
            <span>{state.settings.reducedMotion ? 'Motion: Low' : 'Motion: Full'}</span>
          </button>
        </div>

        <button
          type="button"
          onClick={cmdToggleTextScale}
          className="min-h-[44px] px-3.5 rounded-xl padel-control text-xs font-semibold flex items-center justify-between"
        >
          <span>Text Size</span>
          <span className="text-[#E8A449]">
            {state.settings.textScale === 'large' ? 'Large (112%)' : 'Standard (100%)'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => cmdSetGuidanceSkipped(!state.discovery.guidanceSkipped)}
          className="min-h-[44px] px-3.5 rounded-xl padel-control text-xs font-semibold flex items-center justify-between"
        >
          <span className="inline-flex items-center gap-1.5">
            <Compass className="w-4 h-4 text-[#7AB8EC]" aria-hidden="true" />
            <span>Progressive Discovery</span>
          </span>
          <span className="text-[#E8A449]">
            {state.discovery.guidanceSkipped ? 'All Tabs Open' : 'Guided'}
          </span>
        </button>
      </div>

      {/* Save Backup & Isolation */}
      <div className="flex flex-col gap-2 pt-1 border-t border-[var(--padel-line-soft)]">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--padel-muted)]">
          Isolated Local Save (Rev {state.saveRevision})
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => void handleExport()}
            className="min-h-[44px] px-3 rounded-xl padel-control text-xs font-semibold inline-flex items-center justify-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5 text-[#62BF94]" aria-hidden="true" />
            <span>{exportCopied ? 'Copied JSON' : 'Export Save'}</span>
          </button>
          <button
            type="button"
            onClick={() => setShowImport((v) => !v)}
            className="min-h-[44px] px-3 rounded-xl padel-control text-xs font-semibold inline-flex items-center justify-center gap-1.5"
          >
            <Upload className="w-3.5 h-3.5 text-[#7AB8EC]" aria-hidden="true" />
            <span>Import Save</span>
          </button>
        </div>

        {showImport && (
          <div className="flex flex-col gap-2">
            <textarea
              value={importDraft}
              onChange={(e) => setImportDraft(e.target.value)}
              rows={3}
              placeholder="Paste exported Padel: Road to Glory JSON envelope..."
              className="w-full rounded-xl bg-[#13111B] border border-[#FFE8C8]/15 p-2.5 text-xs font-mono text-[#F5EFE6]"
            />
            <button
              type="button"
              onClick={async () => {
                const ok = await cmdImportSaveJson(importDraft);
                if (ok) {
                  setImportDraft('');
                  setShowImport(false);
                  onClose();
                }
              }}
              className="min-h-[44px] rounded-xl bg-[#E8A449] text-[#14131A] text-xs font-bold"
            >
              Verify & Restore Save
            </button>
          </div>
        )}

        {!confirmReset ? (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="min-h-[44px] px-3.5 rounded-xl border border-[#E37A74]/30 hover:bg-[#2B1D24] text-xs font-semibold text-[#E37A74] inline-flex items-center justify-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset Padel Career Save</span>
          </button>
        ) : (
          <div className="rounded-xl bg-[#2B1D24] border border-[#E37A74]/40 p-3 flex flex-col gap-2">
            <p className="text-xs text-[#F5EFE6]">
              Clear local Padel: Road to Glory progress? This cannot be undone.
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="min-h-[40px] rounded-lg bg-[#232032] text-xs font-semibold text-[#F5EFE6]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  await cmdResetSave();
                  setConfirmReset(false);
                  onClose();
                }}
                className="min-h-[40px] rounded-lg bg-[#D95F59] text-xs font-bold text-[#14131A]"
              >
                Confirm Reset
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Temporary Owner Comparative Playtest Entry (Strictly Isolated Sandbox) */}
      {onOpenCompareLab && (
        <div className="pt-1 border-t border-[var(--padel-line-soft)] flex flex-col gap-1.5">
          <button
            type="button"
            data-testid="settings-open-w181-lab"
            onClick={onOpenCompareLab}
            className="min-h-[44px] px-3.5 rounded-xl padel-control text-xs font-semibold flex items-center justify-between"
          >
            <span>Compare Variants (W19 Delta Sandbox)</span>
            <span className="text-[#62BF94]">Save Safe</span>
          </button>
        </div>
      )}

      {/* Local Diagnostics Toggle */}
      <div className="pt-1 border-t border-[#FFE8C8]/10 flex flex-col gap-2">
        <button
          type="button"
          onClick={() => setShowDiag((v) => !v)}
          className="min-h-[40px] px-3 rounded-xl bg-[#13111B] text-xs text-[#B5ABA0] flex items-center justify-between"
        >
          <span>Local Diagnostics Log (Offline Only)</span>
          <span className="text-[#E8A449]">{showDiag ? 'Hide' : 'Show'}</span>
        </button>
        {showDiag && (
          <div className="rounded-xl bg-[#13111B] p-2.5 flex flex-col gap-1.5 text-[11px] font-mono text-[#B5ABA0]">
            {diagnostics.length === 0 ? (
              <span>No events recorded.</span>
            ) : (
              diagnostics.map((d) => (
                <div key={d.id} className="truncate">
                  [{d.type}] {d.detail}
                </div>
              ))
            )}
            <button
              type="button"
              onClick={() => {
                clearDiagnostics();
                setShowDiag(false);
              }}
              className="self-end text-[#E37A74] underline mt-1"
            >
              Clear Log
            </button>
          </div>
        )}
      </div>
    </BottomSheet>
  );
}
