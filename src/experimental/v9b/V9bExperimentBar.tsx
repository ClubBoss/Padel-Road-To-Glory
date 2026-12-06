import { ChevronDown, ChevronUp, Download, Eye, Loader2, Sliders } from 'lucide-react';
import { useState } from 'react';
import type {
  SemanticFootwearId,
  SemanticOutfitId,
  SemanticRacketId,
  V9bVisualMode,
} from './types';
import { useV9bVisual } from './v9bVisualContext';

const MODE_OPTIONS: Array<{ id: V9bVisualMode; short: string; label: string }> = [
  { id: 'unified_a', short: 'A · Dir B', label: 'A · Dir B Scaled' },
  { id: 'unified_b', short: 'B · Court Lift', label: 'B · Minimal Lift' },
  { id: 'match_lod_c', short: 'C · Match-LOD', label: 'C · Match-LOD Ctrl' },
  { id: 'control', short: 'V8.D Ctrl', label: 'V8.D Control' },
];

export function V9bExperimentBar({ onOpenArtLab }: { onOpenArtLab?: () => void }) {
  const {
    mode,
    setMode,
    courtScaleBoost,
    setCourtScaleBoost,
    previewOverride,
    setPreviewOverride,
  } = useV9bVisual();
  const [expanded, setExpanded] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [downloadNote, setDownloadNote] = useState<string | null>(null);

  const toggleIllustrativePreview = (enabled: boolean) => {
    if (!enabled) {
      setPreviewOverride(null);
      return;
    }
    setPreviewOverride({
      outfit: 'pro_terracotta',
      racket: 'crimson_diamond',
      footwear: 'pro_obsidian_gold',
      wristband: true,
      headband: true,
    });
  };

  const updatePreviewField = <K extends 'outfit' | 'racket' | 'footwear' | 'headband'>(
    key: K,
    value: K extends 'outfit'
      ? SemanticOutfitId
      : K extends 'racket'
        ? SemanticRacketId
        : K extends 'footwear'
          ? SemanticFootwearId
          : boolean,
  ) => {
    const base = previewOverride ?? {
      outfit: 'club_teal' as SemanticOutfitId,
      racket: 'obsidian_teardrop' as SemanticRacketId,
      footwear: 'club_white_teal' as SemanticFootwearId,
      wristband: true,
      headband: false,
    };
    setPreviewOverride({ ...base, [key]: value });
  };

  const handleDownloadHandover = async () => {
    if (downloading) return;
    setDownloading(true);
    setDownloadNote(null);
    try {
      const res = await fetch('/assets/art-lab/padel-v9b-unified-character-handover.zip', {
        credentials: 'same-origin',
        cache: 'no-store',
        headers: { Accept: 'application/zip, application/octet-stream' },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const buf = await res.arrayBuffer();
      const bytes = new Uint8Array(buf);
      if (bytes.length < 10_000 || bytes[0] !== 0x50 || bytes[1] !== 0x4b) {
        throw new Error(`Invalid archive response (${bytes.length} bytes)`);
      }
      const url = URL.createObjectURL(new Blob([bytes], { type: 'application/zip' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = 'padel-v9b-unified-character-handover.zip';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (e) {
      setDownloadNote(e instanceof Error ? e.message : 'Download unavailable');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <aside
      aria-label="V9.B Unified Character visual experiment controls"
      data-testid="v9b-experiment-bar"
      className="w-full max-w-[460px] mx-auto bg-[#0D171D] border-b border-[#F4D096]/20 px-2.5 py-2 text-[#FDF3E3]"
    >
      {/* Compact single-row mode switcher */}
      <div className="flex items-center justify-between gap-1.5">
        <div className="flex items-center gap-1 min-w-0">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#F4C87A] shrink-0">
            V9.B
          </span>
          <div className="inline-flex items-center rounded-md bg-[#16242C] p-0.5 gap-0.5 overflow-x-auto">
            {MODE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                data-testid={`v9b-mode-${opt.id}`}
                aria-pressed={mode === opt.id}
                onClick={() => setMode(opt.id)}
                className={`min-h-[30px] px-1.5 rounded text-[10px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  mode === opt.id
                    ? 'bg-[#E8A449] text-[#111B21]'
                    : 'text-[#B7C3C5] hover:text-[#FDF3E3]'
                }`}
              >
                {opt.short}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          data-testid="v9b-drawer-toggle"
          aria-expanded={expanded}
          onClick={() => setExpanded((v) => !v)}
          className="min-h-[30px] px-2 rounded-md bg-[#16242C] border border-[#F4D096]/20 text-[10px] font-semibold text-[#F4C87A] inline-flex items-center gap-1 shrink-0 cursor-pointer"
        >
          <Sliders className="w-3 h-3" aria-hidden="true" />
          <span>{expanded ? 'Hide' : 'Rig'}</span>
          {expanded ? (
            <ChevronUp className="w-3 h-3" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-3 h-3" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Collapsible visual inspection drawer (Zero gameplay impact) */}
      {expanded && (
        <div className="mt-2 pt-2 border-t border-[#F4D096]/15 space-y-2.5 text-[11px]">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[#B7C3C5]">
            <span>
              Base: <code className="text-[#F4C87A]">V8.D e45b0e3</code> · Owner approval{' '}
              <strong className="text-[#FDF3E3]">OPEN</strong>
            </span>
            <div className="flex items-center gap-1.5">
              <span className="text-[10px]">Court scale:</span>
              {([1, 1.12] as const).map((sc) => (
                <button
                  key={sc}
                  type="button"
                  data-testid={`v9b-scale-${sc}`}
                  aria-pressed={courtScaleBoost === sc}
                  onClick={() => setCourtScaleBoost(sc)}
                  className={`min-h-[28px] px-2 rounded text-[10px] font-semibold border cursor-pointer ${
                    courtScaleBoost === sc
                      ? 'bg-[#21333B] border-[#E8A449] text-[#F4C87A]'
                      : 'bg-[#16242C] border-[#F4D096]/15 text-[#B7C3C5]'
                  }`}
                >
                  {sc === 1 ? '1.0× Std' : '1.12× Lift'}
                </button>
              ))}
            </div>
          </div>

          {/* Appearance source toggle: Live Equipped vs Explicitly Labelled Illustrative Preview */}
          <div className="rounded-lg bg-[#132027] border border-[#F4D096]/15 p-2 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-[#FDF3E3] inline-flex items-center gap-1">
                <Eye className="w-3.5 h-3.5 text-[#E8A449]" aria-hidden="true" />
                <span>Appearance Source</span>
              </span>
              <div className="inline-flex rounded bg-[#0B1217] p-0.5 gap-0.5">
                <button
                  type="button"
                  data-testid="v9b-appearance-live"
                  aria-pressed={!previewOverride}
                  onClick={() => toggleIllustrativePreview(false)}
                  className={`min-h-[26px] px-2 rounded text-[10px] font-semibold cursor-pointer ${
                    !previewOverride ? 'bg-[#57C492] text-[#0B1217]' : 'text-[#B7C3C5]'
                  }`}
                >
                  Live Equipped
                </button>
                <button
                  type="button"
                  data-testid="v9b-appearance-preview"
                  aria-pressed={Boolean(previewOverride)}
                  onClick={() => toggleIllustrativePreview(true)}
                  className={`min-h-[26px] px-2 rounded text-[10px] font-semibold cursor-pointer ${
                    previewOverride ? 'bg-[#E8A449] text-[#0B1217]' : 'text-[#B7C3C5]'
                  }`}
                >
                  Illustrative Preview
                </button>
              </div>
            </div>

            {previewOverride ? (
              <div className="space-y-1.5" data-testid="v9b-illustrative-controls">
                <p className="text-[10px] text-[#F4C87A]">
                  Illustrative visual preview only — live inventory, stats, prices &amp; save are untouched.
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      updatePreviewField(
                        'outfit',
                        previewOverride.outfit === 'club_teal' ? 'pro_terracotta' : 'club_teal',
                      )
                    }
                    className="min-h-[30px] px-2 rounded bg-[#1B2B33] border border-[#F4D096]/20 text-left text-[10px] cursor-pointer"
                  >
                    Outfit: <strong className="text-[#F4C87A]">{previewOverride.outfit === 'club_teal' ? 'Club Teal' : 'Pro Terracotta'}</strong>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updatePreviewField(
                        'racket',
                        previewOverride.racket === 'obsidian_teardrop' ? 'crimson_diamond' : 'obsidian_teardrop',
                      )
                    }
                    className="min-h-[30px] px-2 rounded bg-[#1B2B33] border border-[#F4D096]/20 text-left text-[10px] cursor-pointer"
                  >
                    Racket: <strong className="text-[#F4C87A]">{previewOverride.racket === 'obsidian_teardrop' ? 'Obsidian' : 'Crimson'}</strong>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updatePreviewField(
                        'footwear',
                        previewOverride.footwear === 'club_white_teal' ? 'pro_obsidian_gold' : 'club_white_teal',
                      )
                    }
                    className="min-h-[30px] px-2 rounded bg-[#1B2B33] border border-[#F4D096]/20 text-left text-[10px] cursor-pointer"
                  >
                    Shoes: <strong className="text-[#F4C87A]">{previewOverride.footwear === 'club_white_teal' ? 'Club White' : 'Pro Obsidian'}</strong>
                  </button>
                  <button
                    type="button"
                    onClick={() => updatePreviewField('headband', !previewOverride.headband)}
                    className="min-h-[30px] px-2 rounded bg-[#1B2B33] border border-[#F4D096]/20 text-left text-[10px] cursor-pointer"
                  >
                    Headband: <strong className="text-[#F4C87A]">{previewOverride.headband ? 'On' : 'Off'}</strong>
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-[10px] text-[#B7C3C5]">
                Reflecting live V8.D equipped racket, workshop tier, and earned champion kit automatically.
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleDownloadHandover}
              disabled={downloading}
              className="min-h-[32px] px-2.5 rounded-md bg-[#E8A449] text-[#111B21] text-[10px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              {downloading ? (
                <Loader2 className="w-3 h-3 animate-spin" aria-hidden="true" />
              ) : (
                <Download className="w-3 h-3" aria-hidden="true" />
              )}
              <span>{downloading ? 'Preparing ZIP…' : 'Export V9.B Handover (.zip)'}</span>
            </button>

            <div className="flex items-center gap-3 text-[10px]">
              <a
                href="/assets/v9b/manifest.json"
                target="_blank"
                rel="noreferrer"
                className="text-[#B7C3C5] hover:text-[#FDF3E3] underline"
              >
                v9b manifest.json
              </a>
              {onOpenArtLab && (
                <button
                  type="button"
                  onClick={onOpenArtLab}
                  className="text-[#F4C87A] hover:underline cursor-pointer"
                >
                  Open Art Lab II
                </button>
              )}
            </div>
          </div>
          {downloadNote && <p className="text-[10px] text-[#E37A74]">{downloadNote}</p>}
        </div>
      )}
    </aside>
  );
}
