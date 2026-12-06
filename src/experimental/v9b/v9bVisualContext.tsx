import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type {
  SemanticEquipmentAppearance,
  SemanticFootwearId,
  SemanticOutfitId,
  SemanticRacketId,
  V9bVisualMode,
} from './types';

export interface V9bPreviewOverride {
  outfit: SemanticOutfitId;
  racket: SemanticRacketId;
  footwear: SemanticFootwearId;
  wristband: boolean;
  headband: boolean;
}

interface V9bVisualContextValue {
  mode: V9bVisualMode;
  setMode: (mode: V9bVisualMode) => void;
  courtScaleBoost: 1 | 1.12;
  setCourtScaleBoost: (scale: 1 | 1.12) => void;
  /** Explicitly labelled illustrative preview override; null = live equipped career state. */
  previewOverride: V9bPreviewOverride | null;
  setPreviewOverride: (override: V9bPreviewOverride | null) => void;
  resolveEffectiveAppearance: (live: SemanticEquipmentAppearance) => SemanticEquipmentAppearance;
}

const SESSION_KEY = 'padel_v9b_visual_flag_v1';

function parseQueryMode(): V9bVisualMode | null {
  if (typeof window === 'undefined') return null;
  const raw = new URLSearchParams(window.location.search).get('v9b')?.toLowerCase();
  if (raw === 'a' || raw === 'unified_a') return 'unified_a';
  if (raw === 'b' || raw === 'unified_b') return 'unified_b';
  if (raw === 'c' || raw === 'match_lod_c') return 'match_lod_c';
  if (raw === 'control' || raw === 'v8d' || raw === 'off') return 'control';
  return null;
}

function parseQueryScale(): 1 | 1.12 | null {
  if (typeof window === 'undefined') return null;
  const raw = new URLSearchParams(window.location.search).get('v9bScale');
  if (raw === '1.12' || raw === 'boost') return 1.12;
  if (raw === '1' || raw === '1.0') return 1;
  return null;
}

function readInitialMode(defaultMode: V9bVisualMode): V9bVisualMode {
  const fromQuery = parseQueryMode();
  if (fromQuery) return fromQuery;
  try {
    const saved = sessionStorage.getItem(SESSION_KEY);
    if (saved === 'unified_a' || saved === 'unified_b' || saved === 'match_lod_c' || saved === 'control') {
      return saved;
    }
  } catch {
    // ignore storage restriction
  }
  return defaultMode;
}

const V9bVisualContext = createContext<V9bVisualContextValue>({
  mode: 'control',
  setMode: () => {},
  courtScaleBoost: 1,
  setCourtScaleBoost: () => {},
  previewOverride: null,
  setPreviewOverride: () => {},
  resolveEffectiveAppearance: (live) => live,
});

export function V9bVisualProvider({
  children,
  defaultMode = 'unified_a',
}: {
  children: ReactNode;
  defaultMode?: V9bVisualMode;
}) {
  const [mode, setModeState] = useState<V9bVisualMode>(() => readInitialMode(defaultMode));
  const [courtScaleBoost, setCourtScaleBoost] = useState<1 | 1.12>(() => parseQueryScale() ?? 1);
  const [previewOverride, setPreviewOverride] = useState<V9bPreviewOverride | null>(null);

  const setMode = (next: V9bVisualMode) => {
    setModeState(next);
    try {
      sessionStorage.setItem(SESSION_KEY, next);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    document.body.dataset.v9bMode = mode;
    return () => {
      delete document.body.dataset.v9bMode;
    };
  }, [mode]);

  const value = useMemo<V9bVisualContextValue>(
    () => ({
      mode,
      setMode,
      courtScaleBoost,
      setCourtScaleBoost,
      previewOverride,
      setPreviewOverride,
      resolveEffectiveAppearance: (live) =>
        previewOverride
          ? {
              ...previewOverride,
              source: 'illustrative_preview',
            }
          : live,
    }),
    [mode, courtScaleBoost, previewOverride],
  );

  return <V9bVisualContext.Provider value={value}>{children}</V9bVisualContext.Provider>;
}

export function useV9bVisual(): V9bVisualContextValue {
  return useContext(V9bVisualContext);
}
