import { useState } from 'react';
import { Download, Smartphone, Columns2, CheckCircle2, Info, ExternalLink } from 'lucide-react';
import {
  ANIMATION_FEASIBILITY,
  ART_STYLES,
  EVALUATION_MATRIX,
  MODULAR_LAYERS_SPEC,
  SCENE_BACKDROPS,
  STYLE_ORDER,
  type FinalistId,
  type PoseId,
  type SceneId,
  type StyleId,
  type ViewportFrameId,
  type WorkspaceTab,
} from './artLabData';
import { LayeredEquipmentRig } from './LayeredEquipmentRig';

interface ArtLabAppProps {
  onOpenExistingGame?: () => void;
}

export function ArtLabApp({ onOpenExistingGame }: ArtLabAppProps) {
  const [tab, setTab] = useState<WorkspaceTab>('compare');
  const [selectedStyle, setSelectedStyle] = useState<StyleId>('dir_b');
  const [compareMode, setCompareMode] = useState<'all4' | 'vs_control' | 'finalists'>('all4');
  const [compareFraming, setCompareFraming] = useState<'full' | 'closeup'>('full');
  const [compareSilhouette, setCompareSilhouette] = useState(false);

  // Scene comparison state
  const [scene, setScene] = useState<SceneId>('court_4p');
  const [sceneStyle, setSceneStyle] = useState<StyleId | 'split_ab'>('dir_b');
  const [workshopBackdrop, setWorkshopBackdrop] = useState<'workshop_gym' | 'workshop_proshop'>(
    'workshop_gym',
  );
  const [pose, setPose] = useState<PoseId>('base');
  const [viewportFrame, setViewportFrame] = useState<ViewportFrameId>('responsive');
  const [equipmentFinalist, setEquipmentFinalist] = useState<FinalistId>('dir_b');

  // Helper to resolve sprite URL for a given style + pose with clean fallback
  const getPoseSprite = (styleId: StyleId, requestedPose: PoseId): { src: string; note?: string } => {
    const st = ART_STYLES[styleId];
    if (requestedPose === 'victory') {
      if (st.sprites.victory) return { src: st.sprites.victory };
      return { src: st.sprites.base, note: 'Not refined past initial concept (showing Ready stance)' };
    }
    if (requestedPose === 'defeat') {
      if (st.sprites.defeat) return { src: st.sprites.defeat };
      return { src: st.sprites.base, note: 'Not refined past initial concept (showing Ready stance)' };
    }
    return { src: st.sprites.base };
  };

  // Renders a single matched environment diorama (Home, Workshop, Solo Court, or 4-Player Court Match Scale)
  const renderMatchedScene = (styleId: StyleId, compactSplit = false) => {
    const st = ART_STYLES[styleId];
    const isPixelCtrl = Boolean(st.pixelated);
    const pxClass = isPixelCtrl ? 'pixelated' : '';

    if (scene === 'poses') {
      const vic = getPoseSprite(styleId, 'victory');
      const def = getPoseSprite(styleId, 'defeat');
      return (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-[radial-gradient(circle_at_50%_30%,#243C36_0%,#111B21_75%)] border border-[#F4D096]/15 p-3 flex flex-col items-center">
              <div className="relative aspect-[512/640] h-[215px] sm:h-[260px]">
                <div
                  aria-hidden="true"
                  className="absolute bottom-[3%] left-1/2 -translate-x-1/2 w-[54%] h-[6%] rounded-full bg-black/45 blur-[3px]"
                />
                <img
                  src={vic.src}
                  alt={`${st.shortLabel} Victory pose`}
                  referrerPolicy="no-referrer"
                  className={`w-full h-full object-contain ${pxClass}`}
                />
              </div>
              <span className="mt-2 text-xs font-semibold text-[#57C492]">Victory Pose</span>
              <span className="text-[11px] text-[#B7C3C5] text-center">
                {vic.note ?? 'Match point celebration'}
              </span>
            </div>

            <div className="rounded-xl bg-[radial-gradient(circle_at_50%_30%,#352527_0%,#111B21_75%)] border border-[#F4D096]/15 p-3 flex flex-col items-center">
              <div className="relative aspect-[512/640] h-[215px] sm:h-[260px]">
                <div
                  aria-hidden="true"
                  className="absolute bottom-[3%] left-1/2 -translate-x-1/2 w-[54%] h-[6%] rounded-full bg-black/45 blur-[3px]"
                />
                <img
                  src={def.src}
                  alt={`${st.shortLabel} Defeat pose`}
                  referrerPolicy="no-referrer"
                  className={`w-full h-full object-contain ${pxClass}`}
                />
              </div>
              <span className="mt-2 text-xs font-semibold text-[#E8A449]">Defeat / Reset Pose</span>
              <span className="text-[11px] text-[#B7C3C5] text-center">
                {def.note ?? 'Determined recovery — motivates rematch'}
              </span>
            </div>
          </div>
          <div className="text-xs text-[#B7C3C5] flex items-center justify-between">
            <span className="font-semibold text-[#FDF3E3]">{st.title}</span>
            <span>{st.tier}</span>
          </div>
        </div>
      );
    }

    if (scene === 'court_4p') {
      const bg = SCENE_BACKDROPS.court;
      const partnerSrc = st.sprites.partner ?? st.sprites.base;
      const rivalASrc = styleId === 'control' ? '/assets/art-lab/control_rival_a.png' : st.sprites.base;
      const rivalBSrc = styleId === 'control' ? '/assets/art-lab/control_rival_b.png' : partnerSrc;
      const rivalFilter =
        styleId === 'control'
          ? ''
          : 'brightness-[0.84] contrast-[1.08] saturate-[0.72]';

      return (
        <div className="space-y-2.5">
          <div
            className={`relative w-full overflow-hidden rounded-xl border border-[#F4D096]/18 bg-[#0E171C] ${
              compactSplit ? 'aspect-[4/4.6]' : 'aspect-[4/3.4] sm:aspect-[16/10]'
            }`}
          >
            <img
              src={bg.image}
              alt="Indoor Padel Court 4-Player Match Scale"
              referrerPolicy="no-referrer"
              style={{ objectPosition: 'center 54%' }}
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-black/25" />

            {/* Subtle Court Net Guide Line */}
            <div
              aria-hidden="true"
              className="absolute left-[14%] right-[14%] top-[53%] h-[2px] bg-[#FDF3E3]/35"
            />

            {/* Far Side Rivals (Actual Match Perspective Scale: ~22% height = 56–64px on 393px phone) */}
            <div
              className="absolute left-[34%] bottom-[49%] -translate-x-1/2 flex flex-col items-center"
              style={{ height: '24%' }}
            >
              <div className="relative h-full aspect-[512/640]">
                <div className="absolute bottom-[3%] left-1/2 -translate-x-1/2 w-[56%] h-[8%] rounded-full bg-black/50 blur-[2px]" />
                <img
                  src={rivalASrc}
                  alt="Far Rival A"
                  referrerPolicy="no-referrer"
                  className={`w-full h-full object-contain -scale-x-100 ${pxClass} ${rivalFilter}`}
                />
              </div>
            </div>

            <div
              className="absolute left-[66%] bottom-[49%] -translate-x-1/2 flex flex-col items-center"
              style={{ height: '24%' }}
            >
              <div className="relative h-full aspect-[512/640]">
                <div className="absolute bottom-[3%] left-1/2 -translate-x-1/2 w-[56%] h-[8%] rounded-full bg-black/50 blur-[2px]" />
                <img
                  src={rivalBSrc}
                  alt="Far Rival B"
                  referrerPolicy="no-referrer"
                  className={`w-full h-full object-contain ${pxClass} ${rivalFilter}`}
                />
              </div>
            </div>

            {/* Live Padel Ball in Mid-Court */}
            <div
              aria-hidden="true"
              className="absolute left-[54%] top-[50%] w-2.5 h-2.5 rounded-full bg-[#E5FF2E] shadow-[0_0_8px_rgba(229,255,46,0.9)] border border-black/30"
            />

            {/* Near Side Home Team: Alex (Left) + Sofia (Right) at actual match scale (~31% height = 74–88px on mobile) */}
            <div
              className="absolute left-[32%] bottom-[13%] -translate-x-1/2 flex flex-col items-center"
              style={{ height: '33%' }}
            >
              <div className="relative h-full aspect-[512/640]">
                <div className="absolute bottom-[3%] left-1/2 -translate-x-1/2 w-[58%] h-[7%] rounded-full bg-black/55 blur-[2px]" />
                <img
                  src={getPoseSprite(styleId, pose).src}
                  alt={`${st.shortLabel} Alex on Court`}
                  referrerPolicy="no-referrer"
                  className={`w-full h-full object-contain ${pxClass}`}
                />
              </div>
            </div>

            <div
              className="absolute left-[68%] bottom-[15%] -translate-x-1/2 flex flex-col items-center"
              style={{ height: '32%' }}
            >
              <div className="relative h-full aspect-[512/640]">
                <div className="absolute bottom-[3%] left-1/2 -translate-x-1/2 w-[58%] h-[7%] rounded-full bg-black/55 blur-[2px]" />
                <img
                  src={partnerSrc}
                  alt={`${st.shortLabel} Partner Sofia on Court`}
                  referrerPolicy="no-referrer"
                  className={`w-full h-full object-contain -scale-x-100 ${pxClass}`}
                />
              </div>
            </div>

            {/* Minimal Bottom Scrim Provenance */}
            <div className="absolute bottom-2 left-2.5 right-2.5 flex items-center justify-between text-[11px] text-[#FDF3E3]/90 drop-shadow">
              <span className="font-semibold">{st.shortLabel}</span>
              <span className="font-mono-nums">4P Doubles · Near 33% / Far 24%</span>
            </div>
          </div>
          <div className="text-xs text-[#B7C3C5]">
            {bg.provenance}
            {styleId !== 'control' && ' · Far rivals use mirrored/tinted silhouettes for scale testing'}
          </div>
        </div>
      );
    }

    // Single-athlete matched scene (Home, Workshop, or Solo Court)
    const backdropKey =
      scene === 'home'
        ? 'home'
        : scene === 'workshop'
          ? workshopBackdrop
          : 'court';
    const bg = SCENE_BACKDROPS[backdropKey];
    const resolvedPose = getPoseSprite(styleId, pose);

    return (
      <div className="space-y-2.5">
        <div
          className={`relative w-full overflow-hidden rounded-xl border border-[#F4D096]/18 bg-[#0E171C] ${
            compactSplit ? 'aspect-[4/4.6]' : 'aspect-[4/3.2] sm:aspect-[16/10]'
          }`}
        >
          <img
            src={bg.image}
            alt={bg.label}
            referrerPolicy="no-referrer"
            style={{ objectPosition: bg.objectPosition }}
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/15" />

          {/* Identical normalized athlete placement & scale across every candidate */}
          <div
            className="absolute -translate-x-1/2 flex items-end justify-center"
            style={{
              left: `${bg.athleteLeftPct}%`,
              bottom: `${bg.athleteBottomPct}%`,
              height: `${bg.athleteHeightPct}%`,
            }}
          >
            <div className="relative h-full aspect-[512/640]">
              <div
                aria-hidden="true"
                className="absolute bottom-[3%] left-1/2 -translate-x-1/2 w-[56%] h-[7%] rounded-full bg-black/55 blur-[3px]"
              />
              <img
                src={resolvedPose.src}
                alt={`${st.shortLabel} Alex inside ${bg.label}`}
                referrerPolicy="no-referrer"
                className={`w-full h-full object-contain ${pxClass}`}
              />
            </div>
          </div>

          <div className="absolute bottom-2 left-2.5 right-2.5 flex items-center justify-between text-[11px] text-[#FDF3E3]/90 drop-shadow">
            <span className="font-semibold">
              {st.shortLabel} · {bg.label}
            </span>
            <span className="font-mono-nums">Scale Locked · {bg.athleteHeightPct}% H</span>
          </div>
        </div>
        <div className="text-xs text-[#B7C3C5]">
          {bg.provenance}
          {resolvedPose.note ? ` · ${resolvedPose.note}` : ''}
        </div>
      </div>
    );
  };

  // Frame wrapper to simulate exact iPhone 393x852 or 430x932 mobile gameplay width on desktop
  const viewportWrapperClass =
    viewportFrame === '393x852'
      ? 'max-w-[393px] mx-auto border-2 border-[#E8A449]/45 rounded-[28px] p-3.5 bg-[#0B1217] shadow-[0_24px_60px_rgba(0,0,0,0.65)]'
      : viewportFrame === '430x932'
        ? 'max-w-[430px] mx-auto border-2 border-[#E8A449]/45 rounded-[28px] p-3.5 bg-[#0B1217] shadow-[0_24px_60px_rgba(0,0,0,0.65)]'
        : 'w-full';

  return (
    <div className="min-h-[100dvh] bg-[#0B1217] text-[#FDF3E3] flex flex-col">
      {/* Strict 3-Zone Top Bar Contract (<= 56px tall, single-line controls) */}
      <header className="sticky top-0 z-40 h-14 bg-[#0B1217]/92 backdrop-blur-md border-b border-[#F4D096]/15">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4 sm:gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => setTab('compare')}
            className="font-display text-lg font-bold tracking-tight text-[#FDF3E3] whitespace-nowrap shrink-0 hover:text-[#F4C87A] transition-colors"
          >
            Padel Art Lab
          </button>

          {/* Zone 2: 4 Concise Single-Line Navigation Links */}
          <nav aria-label="Art Lab sections" className="hidden md:flex items-center gap-7 text-sm font-medium">
            {(
              [
                { id: 'compare', label: 'Compare' },
                { id: 'scenes', label: 'Scenes' },
                { id: 'equipment', label: 'Equipment' },
                { id: 'evaluation', label: 'Evaluation' },
              ] as const
            ).map((navItem) => (
              <button
                key={navItem.id}
                type="button"
                onClick={() => setTab(navItem.id)}
                aria-current={tab === navItem.id ? 'page' : undefined}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                  tab === navItem.id
                    ? 'text-[#FDF3E3] border-[#E8A449]'
                    : 'text-[#B7C3C5] border-transparent hover:text-[#FDF3E3]'
                }`}
              >
                {navItem.label}
              </button>
            ))}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <a
            href="/assets/art-lab/padel-art-lab-bundle.zip"
            download="padel-art-lab-bundle.zip"
            className="min-h-[38px] px-3.5 py-2 rounded-lg bg-[#E8A449] hover:bg-[#F3B55A] text-[#111B21] text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Download ZIP</span>
          </a>
        </div>
      </header>

      {/* Mobile Compact Section Switcher (Scrolls normally — NOT sticky, keeping sticky chrome strictly <7% of 852px!) */}
      <div className="md:hidden border-b border-[#F4D096]/12 bg-[#111B21] px-3 py-2">
        <div className="grid grid-cols-4 gap-1 p-1 rounded-lg bg-[#0B1217]">
          {(
            [
              { id: 'compare', label: 'Compare' },
              { id: 'scenes', label: 'Scenes' },
              { id: 'equipment', label: 'Gear' },
              { id: 'evaluation', label: 'Review' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              aria-current={tab === item.id ? 'page' : undefined}
              className={`min-h-[40px] px-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                tab === item.id
                  ? 'bg-[#21333B] text-[#F4C87A]'
                  : 'text-[#B7C3C5] hover:text-[#FDF3E3]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Content Container */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {/* WORKSPACE 1: COMPARE (CONTROL vs A, B, C + FINALIST HEAD-TO-HEAD) */}
        {tab === 'compare' && (
          <section className="space-y-7">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[#F4D096]/15">
              <div className="max-w-2xl">
                <p className="text-xs text-[#F4C87A] font-medium">
                  Padel: Road to Glory · Athlete Identity &amp; Visual Direction Laboratory
                </p>
                <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#FDF3E3] tracking-tight mt-1.5">
                  Comparing Three Original Athlete Styles Against Existing Control
                </h1>
                <p className="text-sm text-[#B7C3C5] mt-2 leading-relaxed">
                  Every candidate shares identical athlete identity (Alex), sea-teal club polo, charcoal-gold perforated padel racket, 3/4 ready stance, golden-hour lighting, and normalized height so style quality is judged purely on visual merit.
                </p>
              </div>

              {/* Controls: Layout Mode + Framing + Silhouette */}
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <div className="inline-flex p-1 rounded-lg bg-[#18252C] border border-[#F4D096]/15">
                  {(
                    [
                      { id: 'all4', label: 'All 4' },
                      { id: 'vs_control', label: 'Selected vs Control' },
                      { id: 'finalists', label: 'Finalists A vs B' },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setCompareMode(m.id)}
                      className={`min-h-[38px] px-3 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                        compareMode === m.id
                          ? 'bg-[#E8A449] text-[#111B21]'
                          : 'text-[#B7C3C5] hover:text-[#FDF3E3]'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>

                <div className="inline-flex p-1 rounded-lg bg-[#18252C] border border-[#F4D096]/15">
                  <button
                    type="button"
                    onClick={() => setCompareFraming('full')}
                    className={`min-h-[38px] px-3 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      compareFraming === 'full'
                        ? 'bg-[#21333B] text-[#FDF3E3]'
                        : 'text-[#B7C3C5] hover:text-[#FDF3E3]'
                    }`}
                  >
                    Full Body
                  </button>
                  <button
                    type="button"
                    onClick={() => setCompareFraming('closeup')}
                    className={`min-h-[38px] px-3 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      compareFraming === 'closeup'
                        ? 'bg-[#21333B] text-[#FDF3E3]'
                        : 'text-[#B7C3C5] hover:text-[#FDF3E3]'
                    }`}
                  >
                    Close-Up Face
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setCompareSilhouette((v) => !v)}
                  className={`min-h-[44px] px-3.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                    compareSilhouette
                      ? 'bg-[#FDF3E3] text-[#111B21] border-[#FDF3E3]'
                      : 'bg-[#18252C] text-[#FDF3E3] border-[#F4D096]/20 hover:border-[#E8A449]/60'
                  }`}
                >
                  {compareSilhouette ? 'Full Color' : 'Silhouettes'}
                </button>
              </div>
            </div>

            {/* Candidate Selector Bar when in vs_control mode */}
            {compareMode === 'vs_control' && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-[#B7C3C5] mr-1">Active Candidate:</span>
                {(['dir_a', 'dir_b', 'dir_c'] as StyleId[]).map((id) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setSelectedStyle(id)}
                    className={`min-h-[40px] px-3.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                      selectedStyle === id
                        ? 'bg-[#21333B] border-[#E8A449] text-[#F4C87A]'
                        : 'bg-[#18252C] border-[#F4D096]/15 text-[#B7C3C5] hover:text-[#FDF3E3]'
                    }`}
                  >
                    {ART_STYLES[id].shortLabel}
                  </button>
                ))}
              </div>
            )}

            {/* Main Comparison Grid */}
            <div
              className={`grid gap-5 ${
                compareMode === 'all4'
                  ? 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-4'
                  : 'grid-cols-1 md:grid-cols-2'
              }`}
            >
              {(compareMode === 'all4'
                ? STYLE_ORDER
                : compareMode === 'finalists'
                  ? (['dir_a', 'dir_b'] as StyleId[])
                  : (['control', selectedStyle] as StyleId[])
              ).map((id) => {
                const st = ART_STYLES[id];
                const isFinalist = st.tier === 'Finalist';
                const imgSrc =
                  compareFraming === 'closeup' ? st.sprites.portrait : st.sprites.base;
                return (
                  <article
                    key={id}
                    className={`bg-[#18252C] rounded-2xl border p-5 flex flex-col justify-between transition-colors ${
                      isFinalist ? 'border-[#E8A449]/45' : 'border-[#F4D096]/15'
                    }`}
                  >
                    <div>
                      <div className="flex items-baseline justify-between gap-2 text-xs text-[#B7C3C5]">
                        <span className={isFinalist ? 'text-[#F4C87A] font-semibold' : ''}>
                          {st.tier}
                        </span>
                        <span>{st.productionComplexity} Cost</span>
                      </div>
                      <h2 className="font-display text-lg font-semibold text-[#FDF3E3] mt-1">
                        {st.shortLabel}
                      </h2>

                      {/* Standardized Neutral Stage */}
                      <div className="mt-4 rounded-xl bg-[radial-gradient(circle_at_50%_35%,#263B44_0%,#0E171C_76%)] border border-[#F4D096]/10 flex items-center justify-center p-4 min-h-[270px] sm:min-h-[300px]">
                        {compareFraming === 'closeup' ? (
                          <div className="w-[180px] h-[180px] sm:w-[200px] sm:h-[200px] rounded-2xl overflow-hidden bg-[#16232A] border border-[#F4D096]/15 flex items-center justify-center">
                            <img
                              src={imgSrc}
                              alt={`${st.title} Close-Up Portrait`}
                              referrerPolicy="no-referrer"
                              className={`w-full h-full object-cover ${
                                st.pixelated ? 'pixelated' : ''
                              } ${compareSilhouette ? 'brightness-0 contrast-200' : ''}`}
                            />
                          </div>
                        ) : (
                          <div className="relative aspect-[512/640] h-[250px] sm:h-[275px]">
                            {!compareSilhouette && (
                              <div
                                aria-hidden="true"
                                className="absolute bottom-[3%] left-1/2 -translate-x-1/2 w-[54%] h-[6%] rounded-full bg-black/45 blur-[3px]"
                              />
                            )}
                            <img
                              src={imgSrc}
                              alt={`${st.title} Full-Body Athlete`}
                              referrerPolicy="no-referrer"
                              className={`w-full h-full object-contain ${
                                st.pixelated ? 'pixelated' : ''
                              } ${compareSilhouette ? 'brightness-0 contrast-200' : ''}`}
                            />
                          </div>
                        )}
                      </div>

                      <p className="mt-4 text-xs text-[#FDF3E3]/90 leading-relaxed">{st.summary}</p>
                      <p className="mt-2 text-xs text-[#B7C3C5] leading-relaxed">
                        {st.harmonyNote}
                      </p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-[#F4D096]/10 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSceneStyle(id);
                          setScene('court_4p');
                          setTab('scenes');
                        }}
                        className="text-xs font-semibold text-[#F4C87A] hover:underline whitespace-nowrap"
                      >
                        Test in Court &amp; Home
                      </button>
                      {(id === 'dir_a' || id === 'dir_b') && (
                        <button
                          type="button"
                          onClick={() => {
                            setEquipmentFinalist(id);
                            setTab('equipment');
                          }}
                          className="text-xs font-medium text-[#B7C3C5] hover:text-[#FDF3E3] whitespace-nowrap"
                        >
                          Try Kits &amp; Layers
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Quiet Summary Strip Explaining Finalist Shortlist */}
            <div className="bg-[#18252C] border border-[#F4D096]/15 rounded-2xl p-5 grid grid-cols-1 md:grid-cols-3 gap-5 text-xs">
              <div>
                <div className="font-semibold text-[#F4C87A]">Why Finalists A &amp; B Advanced</div>
                <p className="text-[#B7C3C5] mt-1 leading-relaxed">
                  Both Direction A (Refined 64-Bit Pixel) and Direction B (Stylized 2D) eliminate the coarse sprite clash while keeping crisp mobile silhouettes and practical modular equipment rigs.
                </p>
              </div>
              <div>
                <div className="font-semibold text-[#FDF3E3]">Why Direction C Stopped at Concept</div>
                <p className="text-[#B7C3C5] mt-1 leading-relaxed">
                  Stylized 2.5D looks detached against flat painterly brick walls, loses crisp limb separation at 64px doubles scale, and carries 3–4x higher art &amp; kit production overhead.
                </p>
              </div>
              <div>
                <div className="font-semibold text-[#FDF3E3]">Owner Approval Remains Open</div>
                <p className="text-[#B7C3C5] mt-1 leading-relaxed">
                  No production engine, save schema, or Atlas files were modified. Inspect every scene at real 393x852 and 430x932 mobile scale before choosing a direction.
                </p>
              </div>
            </div>
          </section>
        )}

        {/* WORKSPACE 2: MATCHED ENVIRONMENTS, 4P MATCH SCALE & POSES */}
        {tab === 'scenes' && (
          <section className="space-y-4 sm:space-y-6">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3 pb-3 sm:pb-5 border-b border-[#F4D096]/15">
              <div>
                <h2 className="font-display text-xl sm:text-3xl font-semibold text-[#FDF3E3] tracking-tight">
                  Matched Environment &amp; Mobile Scale Lab
                </h2>
                <p className="text-xs sm:text-sm text-[#B7C3C5] mt-1">
                  Identical framing, ground baseline, and character scale across Control, A, B, and C.
                </p>
              </div>

              {/* Mobile Frame Simulation Toggle (Desktop/Tablet only — phones are already at native mobile width) */}
              <div className="hidden md:flex flex-wrap items-center gap-2">
                <span className="text-xs text-[#B7C3C5] inline-flex items-center gap-1.5 mr-1">
                  <Smartphone className="w-3.5 h-3.5 text-[#E8A449]" aria-hidden="true" />
                  <span>Scale Frame:</span>
                </span>
                <div className="inline-flex p-1 rounded-lg bg-[#18252C] border border-[#F4D096]/15">
                  {(
                    [
                      { id: 'responsive', label: 'Full Width' },
                      { id: '393x852', label: '393×852' },
                      { id: '430x932', label: '430×932' },
                    ] as const
                  ).map((vf) => (
                    <button
                      key={vf.id}
                      type="button"
                      onClick={() => setViewportFrame(vf.id)}
                      className={`min-h-[38px] px-3 text-xs font-semibold font-mono-nums rounded-md transition-colors whitespace-nowrap shrink-0 ${
                        viewportFrame === vf.id
                          ? 'bg-[#E8A449] text-[#111B21]'
                          : 'text-[#B7C3C5] hover:text-[#FDF3E3]'
                      }`}
                    >
                      {vf.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Scene & Style Selector Toolbar */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              {/* Scene Tabs */}
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'home', label: 'Home' },
                    { id: 'workshop', label: 'Workshop' },
                    { id: 'court_solo', label: 'Court (Solo)' },
                    { id: 'court_4p', label: '4P Match Scale' },
                    { id: 'poses', label: 'Victory / Defeat' },
                  ] as const
                ).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setScene(s.id)}
                    className={`min-h-[42px] px-3.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                      scene === s.id
                        ? 'bg-[#21333B] border-[#E8A449] text-[#F4C87A]'
                        : 'bg-[#18252C] border-[#F4D096]/15 text-[#B7C3C5] hover:text-[#FDF3E3]'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>

              {/* Style Selector (Including A vs B Split) */}
              <div className="flex flex-wrap items-center gap-1.5">
                {STYLE_ORDER.map((id) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setSceneStyle(id)}
                    className={`min-h-[42px] px-3 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                      sceneStyle === id
                        ? 'bg-[#E8A449] border-[#E8A449] text-[#111B21]'
                        : 'bg-[#18252C] border-[#F4D096]/15 text-[#B7C3C5] hover:text-[#FDF3E3]'
                    }`}
                  >
                    {ART_STYLES[id].shortLabel}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setSceneStyle('split_ab')}
                  className={`min-h-[42px] px-3 text-xs font-semibold rounded-lg border inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                    sceneStyle === 'split_ab'
                      ? 'bg-[#E8A449] border-[#E8A449] text-[#111B21]'
                      : 'bg-[#18252C] border-[#F4D096]/15 text-[#F4C87A] hover:border-[#E8A449]/60'
                  }`}
                >
                  <Columns2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Split A vs B</span>
                </button>
              </div>
            </div>

            {/* Contextual Sub-Controls: Pose Selector or Workshop Backdrop Toggle */}
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
              {scene !== 'poses' && (
                <div className="flex items-center gap-2">
                  <span className="text-[#B7C3C5]">Athlete Pose:</span>
                  {(
                    [
                      { id: 'base', label: 'Ready' },
                      { id: 'victory', label: 'Victory' },
                      { id: 'defeat', label: 'Defeat' },
                    ] as const
                  ).map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setPose(p.id)}
                      className={`min-h-[36px] px-3 rounded-md border font-medium transition-colors whitespace-nowrap shrink-0 ${
                        pose === p.id
                          ? 'bg-[#21333B] border-[#E8A449] text-[#FDF3E3]'
                          : 'bg-[#18252C] border-[#F4D096]/12 text-[#B7C3C5] hover:text-[#FDF3E3]'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              )}

              {scene === 'workshop' && (
                <div className="flex items-center gap-2">
                  <span className="text-[#B7C3C5]">Workshop Backdrop:</span>
                  <button
                    type="button"
                    onClick={() => setWorkshopBackdrop('workshop_gym')}
                    className={`min-h-[36px] px-3 rounded-md border font-medium whitespace-nowrap shrink-0 ${
                      workshopBackdrop === 'workshop_gym'
                        ? 'bg-[#21333B] border-[#E8A449] text-[#FDF3E3]'
                        : 'bg-[#18252C] border-[#F4D096]/12 text-[#B7C3C5]'
                    }`}
                  >
                    W08 Gym Studio (Stand-In)
                  </button>
                  <button
                    type="button"
                    onClick={() => setWorkshopBackdrop('workshop_proshop')}
                    className={`min-h-[36px] px-3 rounded-md border font-medium whitespace-nowrap shrink-0 ${
                      workshopBackdrop === 'workshop_proshop'
                        ? 'bg-[#21333B] border-[#E8A449] text-[#FDF3E3]'
                        : 'bg-[#18252C] border-[#F4D096]/12 text-[#B7C3C5]'
                    }`}
                  >
                    W13 Pro-Shop (Original)
                  </button>
                </div>
              )}
            </div>

            {/* Live Stage Wrapped in Selected Mobile/Responsive Frame */}
            <div className={viewportWrapperClass}>
              {viewportFrame !== 'responsive' && (
                <div className="flex items-center justify-between text-[11px] font-mono-nums text-[#F4C87A] pb-2.5 mb-2.5 border-b border-[#F4D096]/15">
                  <span>Simulated Mobile Viewport · {viewportFrame}</span>
                  <span>1:1 CSS Pixel Width</span>
                </div>
              )}

              {sceneStyle === 'split_ab' ? (
                <div
                  className={`grid gap-4 ${
                    viewportFrame === 'responsive' ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'
                  }`}
                >
                  <div className="bg-[#18252C] border border-[#F4D096]/15 rounded-2xl p-4">
                    {renderMatchedScene('dir_a', viewportFrame !== 'responsive')}
                  </div>
                  <div className="bg-[#18252C] border border-[#E8A449]/40 rounded-2xl p-4">
                    {renderMatchedScene('dir_b', viewportFrame !== 'responsive')}
                  </div>
                </div>
              ) : (
                <div className="bg-[#18252C] border border-[#F4D096]/15 rounded-2xl p-4 sm:p-5 space-y-4">
                  {renderMatchedScene(sceneStyle, viewportFrame !== 'responsive')}
                  <div className="pt-3 border-t border-[#F4D096]/12 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                    <div className="text-[#FDF3E3] font-medium">
                      {ART_STYLES[sceneStyle].mobileScaleNote}
                    </div>
                    <span className="text-[#B7C3C5] whitespace-nowrap">
                      {ART_STYLES[sceneStyle].tier}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

        {/* WORKSPACE 3: EQUIPMENT & MODULAR LAYERING */}
        {tab === 'equipment' && (
          <LayeredEquipmentRig
            finalist={equipmentFinalist}
            onChangeFinalist={setEquipmentFinalist}
          />
        )}

        {/* WORKSPACE 4: EVALUATION MATRIX, MODULAR ARCHITECTURE, FEASIBILITY & LIMITATIONS */}
        {tab === 'evaluation' && (
          <section className="space-y-9">
            <div className="pb-5 border-b border-[#F4D096]/15">
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#FDF3E3] tracking-tight">
                Art Direction Evaluation, Modular Architecture &amp; Feasibility
              </h2>
              <p className="text-sm text-[#B7C3C5] mt-1 max-w-3xl">
                Structured assessment across all 10 criteria, modular equipment layering architecture, animation cost, non-binding recommendation, and explicit limitations. Final style selection remains with the owner.
              </p>
            </div>

            {/* Recommendation & Smallest Experiment (Non-Binding) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-7 bg-[#18252C] border border-[#E8A449]/45 rounded-2xl p-6 space-y-3">
                <div className="text-xs font-semibold text-[#F4C87A]">
                  Non-Binding Art Direction Recommendation · Awaiting Owner Approval
                </div>
                <h3 className="font-display text-2xl font-semibold text-[#FDF3E3]">
                  Primary Recommendation: Direction B — Stylized 2D Illustrated
                </h3>
                <p className="text-sm text-[#FDF3E3]/90 leading-relaxed">
                  Direction B resolves the core visual conflict immediately: its warm hand-drawn ink linework and golden-hour cel shading sit natively inside the existing brick-and-wood Home loft and cobalt glass Court without feeling pasted in. At 393x852 mobile doubles scale, its clean silhouettes and bold color blocking preserve unmistakable clarity between Alex, Sofia, rivals, and the ball, while enabling a lightweight 2D cutout/socket rig that scales cleanly to dozens of rackets and tour kits.
                </p>
                <p className="text-xs text-[#B7C3C5] leading-relaxed">
                  Strong Runner-Up: Direction A (Refined 64-Bit Pixel Art) is an equally charismatic choice if the owner specifically prefers to preserve retro pixel-RPG heritage, at ~1.6x higher manual cleanup effort when expanding animated outfits.
                </p>
              </div>

              <div className="lg:col-span-5 bg-[#18252C] border border-[#F4D096]/15 rounded-2xl p-6 space-y-3">
                <div className="text-xs font-semibold text-[#57C492]">
                  Smallest Production Implementation Experiment
                </div>
                <h3 className="font-display text-xl font-semibold text-[#FDF3E3]">
                  1-Week Vertical Slice Pilot (Zero Engine Rewrite)
                </h3>
                <ul className="space-y-2 text-xs text-[#B7C3C5] leading-relaxed">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#57C492] shrink-0 mt-0.5" aria-hidden="true" />
                    <span>Author 1 clean layered Base Rig for Alex + 1 Partner (Sofia) in the owner-approved finalist style.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#57C492] shrink-0 mt-0.5" aria-hidden="true" />
                    <span>Deliver 4 core poses (Idle/Ready, Swing, Victory, Defeat) + 2 socketed rackets + 2 kit overlays.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#57C492] shrink-0 mt-0.5" aria-hidden="true" />
                    <span>Drop behind a feature flag inside existing Home and Court screens to verify real-device FPS and readability before replacing the full roster.</span>
                  </li>
                </ul>
              </div>
            </div>

            {/* 10-Point Evaluation Table */}
            <div className="space-y-3">
              <h3 className="font-display text-xl font-semibold text-[#FDF3E3]">
                10-Criterion Comparative Scorecard
              </h3>
              <div className="overflow-x-auto rounded-2xl border border-[#F4D096]/15 bg-[#18252C]">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#F4D096]/15 bg-[#111B21] text-[#B7C3C5]">
                      <th className="py-3 px-4 font-semibold min-w-[180px]">Criterion</th>
                      <th className="py-3 px-4 font-semibold min-w-[160px]">Control (V8.C)</th>
                      <th className="py-3 px-4 font-semibold min-w-[185px] text-[#FDF3E3]">A · Refined Pixel</th>
                      <th className="py-3 px-4 font-semibold min-w-[195px] text-[#F4C87A]">B · Stylized 2D</th>
                      <th className="py-3 px-4 font-semibold min-w-[170px]">C · Stylized 2.5D</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F4D096]/10">
                    {EVALUATION_MATRIX.map((row) => (
                      <tr key={row.criterion} className="hover:bg-[#21333B]/40">
                        <td className="py-3 px-4 font-semibold text-[#FDF3E3] align-top">
                          {row.criterion}
                        </td>
                        <td className="py-3 px-4 text-[#B7C3C5] align-top leading-relaxed">
                          {row.control}
                        </td>
                        <td className="py-3 px-4 text-[#FDF3E3]/90 align-top leading-relaxed">
                          {row.dirA}
                        </td>
                        <td className="py-3 px-4 text-[#FDF3E3] bg-[#E8A449]/[0.05] align-top leading-relaxed">
                          {row.dirB}
                        </td>
                        <td className="py-3 px-4 text-[#B7C3C5] align-top leading-relaxed">
                          {row.dirC}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Proposed Modular Appearance Architecture */}
            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
                <h3 className="font-display text-xl font-semibold text-[#FDF3E3]">
                  Proposed Modular Appearance Architecture
                </h3>
                <span className="text-xs text-[#F4C87A] font-mono-nums">
                  Asset Scaling: N + M + K (Linear) vs N × M × K (Combinatorial)
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {MODULAR_LAYERS_SPEC.map((layer) => (
                  <div
                    key={layer.z}
                    className="bg-[#18252C] border border-[#F4D096]/15 rounded-2xl p-4 space-y-1.5"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono-nums font-semibold text-[#E8A449]">{layer.z}</span>
                      <span className="text-[#B7C3C5]">{layer.swapCost}</span>
                    </div>
                    <div className="text-sm font-semibold text-[#FDF3E3]">{layer.slot}</div>
                    <div className="text-xs text-[#F4C87A]/90">{layer.assetType}</div>
                    <p className="text-xs text-[#B7C3C5] leading-relaxed pt-1">{layer.note}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Animation Feasibility & Relative Production Complexity */}
            <div className="space-y-3">
              <h3 className="font-display text-xl font-semibold text-[#FDF3E3]">
                Animation Feasibility &amp; Relative Production Complexity
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {ANIMATION_FEASIBILITY.map((item) => (
                  <div
                    key={item.direction}
                    className="bg-[#18252C] border border-[#F4D096]/15 rounded-2xl p-5 space-y-2.5 text-xs"
                  >
                    <div className="text-sm font-semibold text-[#FDF3E3]">{item.direction}</div>
                    <div>
                      <span className="text-[#F4C87A] font-semibold">Core States: </span>
                      <span className="text-[#B7C3C5]">{item.coreStates}</span>
                    </div>
                    <div>
                      <span className="text-[#F4C87A] font-semibold">Rig Strategy: </span>
                      <span className="text-[#B7C3C5]">{item.rigStrategy}</span>
                    </div>
                    <div>
                      <span className="text-[#F4C87A] font-semibold">Relative Cost: </span>
                      <span className="text-[#FDF3E3]">{item.relativeCost}</span>
                    </div>
                    <div className="pt-1 border-t border-[#F4D096]/10 text-[#B7C3C5]">
                      <span className="font-semibold text-[#FDF3E3]">Watch-out: </span>
                      {item.risk}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Explicit Limitations */}
            <div className="bg-[#18252C] border border-[#F4D096]/15 rounded-2xl p-5 space-y-2.5">
              <h3 className="text-sm font-semibold text-[#FDF3E3] inline-flex items-center gap-2">
                <Info className="w-4 h-4 text-[#E8A449]" aria-hidden="true" />
                <span>Explicit Scope &amp; Prototype Limitations</span>
              </h3>
              <ul className="space-y-1.5 text-xs text-[#B7C3C5] leading-relaxed list-disc pl-5">
                <li>
                  Direction C (Stylized 2.5D) was evaluated in the initial 3-direction pass and intentionally not expanded into Victory/Defeat, Partner, or Pro-Kit variants to keep art effort focused on the two strongest finalists.
                </li>
                <li>
                  Modular equipment overlays in this lab were extracted cleanly from paired generated full-body poses to prove socket alignment. Production implementation must author clean separated source layers (Base Body without racket/kit, plus independent PNG/Spine slot assets) so overlapping swings never clip.
                </li>
                <li>
                  Workshop comparisons use the authorized V8.C Gym Studio (`/assets/w08/gym.webp`) as a warm sunlit stand-in alongside a one-tap toggle to the original W13 Pro-Shop (`/assets/w13/pro-shop.png`), as a dedicated high-res Workshop room backdrop is outside this character-only wave.
                </li>
                <li>
                  The 4-Player Court match-scale view uses mirrored and palette-shifted silhouettes for the two far-side rivals rather than bespoke rival artwork, focusing strictly on scale and silhouette readability.
                </li>
                <li>
                  No production game mechanics, saves, economy logic, or Masterplan Atlas data were altered.
                </li>
              </ul>
            </div>
          </section>
        )}
      </main>

      {/* Quiet Footer with Real Actions Only */}
      <footer className="border-t border-[#F4D096]/12 bg-[#0B1217] py-4 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#B7C3C5]">
          <div>
            Padel: Road to Glory · Standalone Art Direction Lab · Static Pre-Generated Assets Only
          </div>
          <div className="flex items-center gap-5">
            <a
              href="/assets/art-lab/padel-art-lab-bundle.zip"
              download="padel-art-lab-bundle.zip"
              className="hover:text-[#FDF3E3] transition-colors whitespace-nowrap"
            >
              Export Bundle (.zip)
            </a>
            {onOpenExistingGame && (
              <button
                type="button"
                onClick={onOpenExistingGame}
                className="inline-flex items-center gap-1 hover:text-[#F4C87A] transition-colors whitespace-nowrap"
              >
                <span>Open Existing Game Build</span>
                <ExternalLink className="w-3 h-3" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
