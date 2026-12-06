import { useState } from 'react';
import { Columns2, Smartphone } from 'lucide-react';
import { assetUrl, INDEPENDENT_ASSETS } from './rigTypes';

type CourtCandidateId = 'control' | 'dir_a' | 'dir_b_detailed' | 'dir_b_match' | 'split_a_vs_b_match';
type SurfaceBg = 'court_blue' | 'club_dark';

export function ScaleCourtLab() {
  const [courtMode, setCourtMode] = useState<CourtCandidateId>('dir_b_match');
  const [surfaceBg, setSurfaceBg] = useState<SurfaceBg>('court_blue');
  const [silhouetteOnly, setSilhouetteOnly] = useState(false);
  const [highContrastRim, setHighContrastRim] = useState(true);
  const [viewportFrame, setViewportFrame] = useState<'responsive' | '393x852' | '430x932'>('responsive');

  const scaleCandidates = [
    {
      id: 'control',
      label: 'Control (V8.C)',
      tier: '48×52 Legacy Sprite',
      src: assetUrl('assets/art-lab/control_alex_base.png'),
      partnerSrc: assetUrl('assets/art-lab/control_sofia.png'),
      pixelated: true,
      verdict: 'Readable block at 40px, but coarse face & racket fail at 160px Home/Athlete scale.',
    },
    {
      id: 'dir_a',
      label: 'Direction A · Refined Pixel',
      tier: 'Alternative (Single LOD)',
      src: assetUrl('assets/art-lab/dir_a_alex_base.png'),
      partnerSrc: assetUrl('assets/art-lab/dir_a_sofia.png'),
      pixelated: false,
      verdict: 'Charming at 160px; internal pixel shading softens slightly at 40px court height.',
    },
    {
      id: 'dir_b_detailed',
      label: 'Direction B · Detailed LOD',
      tier: 'Home / Athlete / Workshop',
      src: assetUrl('assets/art-lab/dir_b_alex_base.png'),
      partnerSrc: assetUrl('assets/art-lab/dir_b_sofia.png'),
      pixelated: false,
      verdict: 'Ideal hero fidelity at 160px+; thinner internal ink folds compress at 40px.',
    },
    {
      id: 'dir_b_match',
      label: 'Direction B · Match LOD',
      tier: 'Court-Optimized (64px / 40px)',
      src: assetUrl(INDEPENDENT_ASSETS.matchLod.alex),
      partnerSrc: assetUrl(INDEPENDENT_ASSETS.matchLod.sofia),
      pixelated: false,
      verdict: '2× bold outer contour + flat color blocks keep silhouette, racket & team crystal clear at 40px.',
    },
  ] as const;

  const swatchClass =
    surfaceBg === 'court_blue'
      ? 'bg-[#1D5B84] border-[#7AB8EC]/30'
      : 'bg-[#111B21] border-[#F4D096]/15';

  const rimFilter = highContrastRim
    ? 'drop-shadow(0 0 1px rgba(255,250,235,0.75)) drop-shadow(0 2px 3px rgba(0,0,0,0.65))'
    : 'drop-shadow(0 2px 3px rgba(0,0,0,0.55))';

  const render4PlayerCourt = (mode: Exclude<CourtCandidateId, 'split_a_vs_b_match'>, compact = false) => {
    const isCtrl = mode === 'control';
    const isMatchLod = mode === 'dir_b_match';

    const homeAlex =
      mode === 'control'
        ? assetUrl('assets/art-lab/control_alex_base.png')
        : mode === 'dir_a'
          ? assetUrl('assets/art-lab/dir_a_alex_base.png')
          : mode === 'dir_b_detailed'
            ? assetUrl('assets/art-lab/dir_b_alex_base.png')
            : assetUrl(INDEPENDENT_ASSETS.matchLod.alex);

    const homeSofia =
      mode === 'control'
        ? assetUrl('assets/art-lab/control_sofia.png')
        : mode === 'dir_a'
          ? assetUrl('assets/art-lab/dir_a_sofia.png')
          : mode === 'dir_b_detailed'
            ? assetUrl('assets/art-lab/dir_b_sofia.png')
            : assetUrl(INDEPENDENT_ASSETS.matchLod.sofia);

    // Direction B Match-LOD uses dedicated contrasting rivals Dario & Valeria!
    const farRival1 =
      mode === 'control'
        ? assetUrl('assets/art-lab/control_rival_a.png')
        : mode === 'dir_b_match'
          ? assetUrl(INDEPENDENT_ASSETS.matchLod.rivalDario)
          : homeAlex;

    const farRival2 =
      mode === 'control'
        ? assetUrl('assets/art-lab/control_rival_b.png')
        : mode === 'dir_b_match'
          ? assetUrl(INDEPENDENT_ASSETS.matchLod.rivalValeria)
          : homeSofia;

    const nonBMatchRivalTone =
      mode === 'dir_a' || mode === 'dir_b_detailed'
        ? 'brightness-[0.82] contrast-[1.08] saturate-[0.72]'
        : '';

    const pxCls = isCtrl ? 'pixelated' : '';
    const silCls = silhouetteOnly ? 'brightness-0 contrast-200' : '';

    const modeTitle =
      mode === 'control'
        ? 'Control (V8.C Legacy)'
        : mode === 'dir_a'
          ? 'Direction A · Refined Pixel'
          : mode === 'dir_b_detailed'
            ? 'Direction B · Detailed LOD'
            : 'Direction B · Match-Scale LOD';

    return (
      <div className="space-y-2.5">
        <div
          className={`relative w-full overflow-hidden rounded-xl border bg-[#0E171C] ${
            isMatchLod ? 'border-[#E8A449]/55' : 'border-[#F4D096]/18'
          } ${compact ? 'aspect-[4/4.5]' : 'aspect-[4/3.4] sm:aspect-[16/10]'}`}
        >
          <img
            src={assetUrl('assets/w07/court.webp')}
            alt="Actual V8.C Indoor Padel Court"
            referrerPolicy="no-referrer"
            style={{ objectPosition: 'center 54%' }}
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/25" />

          {/* Court Net Line */}
          <div
            aria-hidden="true"
            className="absolute left-[14%] right-[14%] top-[53%] h-[2px] bg-[#FDF3E3]/40"
          />

          {/* Far Rivals — Exact ~40–48px Mobile Scale (21% stage height) */}
          <div
            className="absolute left-[34%] bottom-[49%] -translate-x-1/2 flex flex-col items-center"
            style={{ height: '22%' }}
          >
            <div className="relative h-full aspect-[512/640]">
              <div className="absolute bottom-[2%] left-1/2 -translate-x-1/2 w-[56%] h-[8%] rounded-full bg-black/55 blur-[2px]" />
              <img
                src={farRival1}
                alt="Far Rival Dario"
                referrerPolicy="no-referrer"
                style={{ filter: silhouetteOnly ? undefined : rimFilter }}
                className={`w-full h-full object-contain ${mode === 'dir_b_match' ? '' : '-scale-x-100'} ${pxCls} ${nonBMatchRivalTone} ${silCls}`}
              />
            </div>
          </div>

          <div
            className="absolute left-[66%] bottom-[49%] -translate-x-1/2 flex flex-col items-center"
            style={{ height: '22%' }}
          >
            <div className="relative h-full aspect-[512/640]">
              <div className="absolute bottom-[2%] left-1/2 -translate-x-1/2 w-[56%] h-[8%] rounded-full bg-black/55 blur-[2px]" />
              <img
                src={farRival2}
                alt="Far Rival Valeria"
                referrerPolicy="no-referrer"
                style={{ filter: silhouetteOnly ? undefined : rimFilter }}
                className={`w-full h-full object-contain ${pxCls} ${nonBMatchRivalTone} ${silCls}`}
              />
            </div>
          </div>

          {/* Illustrated Pressurized Padel Ball */}
          <img
            src={assetUrl(INDEPENDENT_ASSETS.matchLod.padelBall)}
            alt="Live padel ball"
            referrerPolicy="no-referrer"
            className="absolute left-[54%] top-[49%] w-3.5 h-3.5 object-contain drop-shadow-[0_0_6px_rgba(229,255,46,0.95)]"
          />

          {/* Near Home Team (Alex + Sofia) — Exact ~64–74px Mobile Scale (31% stage height) */}
          <div
            className="absolute left-[32%] bottom-[13%] -translate-x-1/2 flex flex-col items-center"
            style={{ height: '31%' }}
          >
            <div className="relative h-full aspect-[512/640]">
              <div className="absolute bottom-[2%] left-1/2 -translate-x-1/2 w-[58%] h-[7%] rounded-full bg-black/60 blur-[2px]" />
              <img
                src={homeAlex}
                alt={`${modeTitle} Alex`}
                referrerPolicy="no-referrer"
                style={{ filter: silhouetteOnly ? undefined : rimFilter }}
                className={`w-full h-full object-contain ${pxCls} ${silCls}`}
              />
            </div>
          </div>

          <div
            className="absolute left-[68%] bottom-[15%] -translate-x-1/2 flex flex-col items-center"
            style={{ height: '30%' }}
          >
            <div className="relative h-full aspect-[512/640]">
              <div className="absolute bottom-[2%] left-1/2 -translate-x-1/2 w-[58%] h-[7%] rounded-full bg-black/60 blur-[2px]" />
              <img
                src={homeSofia}
                alt={`${modeTitle} Sofia`}
                referrerPolicy="no-referrer"
                style={{ filter: silhouetteOnly ? undefined : rimFilter }}
                className={`w-full h-full object-contain ${mode === 'dir_b_match' ? '' : '-scale-x-100'} ${pxCls} ${silCls}`}
              />
            </div>
          </div>

          <div className="absolute bottom-2 left-2.5 right-2.5 flex items-center justify-between text-[11px] text-[#FDF3E3] drop-shadow">
            <span className="font-semibold">{modeTitle}</span>
            <span className="font-mono-nums">Near ~64px · Far ~42px</span>
          </div>
        </div>

        <div className="text-xs text-[#B7C3C5]">
          {mode === 'dir_b_match'
            ? 'Dedicated Match-LOD 4-player roster: Alex (Teal) + Sofia (Coral/Cyan) vs Dario (Indigo/Gold Visor) + Valeria (Plum/White Braids).'
            : mode === 'control'
              ? 'Existing V8.C sprite sheet (hero, sofia, rival_a, rival_b) on /assets/w07/court.webp.'
              : 'Single-LOD comparison using mirrored/shaded far rivals to highlight why Match-LOD + distinct rival silhouettes improve clarity.'}
        </div>
      </div>
    );
  };

  const frameClass =
    viewportFrame === '393x852'
      ? 'max-w-[393px] mx-auto border-2 border-[#E8A449]/45 rounded-[28px] p-3.5 bg-[#0B1217] shadow-[0_24px_60px_rgba(0,0,0,0.65)]'
      : viewportFrame === '430x932'
        ? 'max-w-[430px] mx-auto border-2 border-[#E8A449]/45 rounded-[28px] p-3.5 bg-[#0B1217] shadow-[0_24px_60px_rgba(0,0,0,0.65)]'
        : 'w-full';

  return (
    <div className="space-y-8">
      {/* Section 1: Exact 160px, 64px, and 40px Scale Calibration Bench */}
      <div className="space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[#F4D096]/15">
          <div className="max-w-3xl">
            <p className="text-xs text-[#F4C87A] font-medium">
              Art Lab II · Production Feasibility · Manager Scale Audit (160px / 64px / 40px)
            </p>
            <h1 className="font-display text-2xl sm:text-4xl font-semibold text-[#FDF3E3] tracking-tight mt-1">
              Two-Tier LOD Readability at 160px, 64px &amp; 40px
            </h1>
            <p className="text-sm text-[#B7C3C5] mt-2 leading-relaxed">
              Every character below is rendered at exact 1:1 CSS pixel heights matching Home/Workshop (160px), Near-Court Doubles (64px), and Far-Court Doubles (40px)—proving how Direction B’s dedicated Match-LOD preserves bold silhouettes, racket visibility, and identity where fine detail compresses.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="inline-flex p-1 rounded-lg bg-[#18252C] border border-[#F4D096]/15">
              <button
                type="button"
                onClick={() => setSurfaceBg('court_blue')}
                className={`min-h-[38px] px-3 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  surfaceBg === 'court_blue'
                    ? 'bg-[#E8A449] text-[#111B21]'
                    : 'text-[#B7C3C5] hover:text-[#FDF3E3]'
                }`}
              >
                Court Blue
              </button>
              <button
                type="button"
                onClick={() => setSurfaceBg('club_dark')}
                className={`min-h-[38px] px-3 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  surfaceBg === 'club_dark'
                    ? 'bg-[#E8A449] text-[#111B21]'
                    : 'text-[#B7C3C5] hover:text-[#FDF3E3]'
                }`}
              >
                Dark Neutral
              </button>
            </div>

            <button
              type="button"
              onClick={() => setHighContrastRim((v) => !v)}
              className={`min-h-[42px] px-3 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                highContrastRim
                  ? 'bg-[#21333B] border-[#E8A449] text-[#F4C87A]'
                  : 'bg-[#18252C] border-[#F4D096]/20 text-[#B7C3C5]'
              }`}
            >
              Rim Contrast: {highContrastRim ? 'On' : 'Off'}
            </button>

            <button
              type="button"
              onClick={() => setSilhouetteOnly((v) => !v)}
              className={`min-h-[42px] px-3 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                silhouetteOnly
                  ? 'bg-[#FDF3E3] text-[#111B21] border-[#FDF3E3]'
                  : 'bg-[#18252C] text-[#FDF3E3] border-[#F4D096]/20 hover:border-[#E8A449]/60'
              }`}
            >
              {silhouetteOnly ? 'Full Color' : 'Silhouettes'}
            </button>
          </div>
        </div>

        {/* Exact 160px / 64px / 40px Matrix Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {scaleCandidates.map((cand) => {
            const isFrontrunner = cand.id === 'dir_b_match' || cand.id === 'dir_b_detailed';
            return (
              <article
                key={cand.id}
                className={`bg-[#18252C] rounded-2xl border p-4 flex flex-col justify-between ${
                  cand.id === 'dir_b_match'
                    ? 'border-[#E8A449]/60'
                    : isFrontrunner
                      ? 'border-[#E8A449]/30'
                      : 'border-[#F4D096]/15'
                }`}
              >
                <div>
                  <div className="text-xs text-[#F4C87A] font-medium">{cand.tier}</div>
                  <h2 className="font-display text-lg font-semibold text-[#FDF3E3] mt-0.5">
                    {cand.label}
                  </h2>

                  {/* Exact 160px / 64px / 40px True CSS Pixel Strip */}
                  <div
                    className={`mt-3 rounded-xl border p-3 flex items-end justify-around gap-2 min-h-[192px] ${swatchClass}`}
                  >
                    {[
                      { h: 160, tag: '160px' },
                      { h: 64, tag: '64px' },
                      { h: 40, tag: '40px' },
                    ].map((tier) => (
                      <div key={tier.h} className="flex flex-col items-center">
                        <img
                          src={cand.src}
                          alt={`${cand.label} at ${tier.tag}`}
                          referrerPolicy="no-referrer"
                          style={{
                            height: `${tier.h}px`,
                            width: 'auto',
                            filter: silhouetteOnly ? undefined : rimFilter,
                          }}
                          className={`object-contain ${cand.pixelated ? 'pixelated' : ''} ${
                            silhouetteOnly ? 'brightness-0 contrast-200' : ''
                          }`}
                        />
                        <span className="mt-1.5 text-[10px] font-mono-nums text-[#FDF3E3]/85">
                          {tier.tag}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Match-Scale Pair Preview at 64px (Alex + Sofia) */}
                  <div className="mt-3 rounded-lg bg-[#0E171C] border border-[#F4D096]/12 px-3 py-2 flex items-center justify-between gap-2">
                    <span className="text-[11px] text-[#B7C3C5]">64px Duo Check</span>
                    <div className="flex items-end gap-2">
                      <img
                        src={cand.src}
                        alt={`${cand.label} Alex 64px`}
                        referrerPolicy="no-referrer"
                        style={{ height: '64px', width: 'auto' }}
                        className={`object-contain ${cand.pixelated ? 'pixelated' : ''} ${
                          silhouetteOnly ? 'brightness-0 contrast-200' : ''
                        }`}
                      />
                      <img
                        src={cand.partnerSrc}
                        alt={`${cand.label} Sofia 64px`}
                        referrerPolicy="no-referrer"
                        style={{ height: '64px', width: 'auto' }}
                        className={`object-contain ${cand.pixelated ? 'pixelated' : ''} ${
                          silhouetteOnly ? 'brightness-0 contrast-200' : ''
                        }`}
                      />
                    </div>
                  </div>

                  <p className="mt-3 text-xs text-[#B7C3C5] leading-relaxed">{cand.verdict}</p>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* Section 2: 4-Player Actual Court-Scale Arena */}
      <div className="space-y-4 pt-3 border-t border-[#F4D096]/15">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#FDF3E3]">
              4-Player Actual Court-Scale Differentiation
            </h2>
            <p className="text-xs sm:text-sm text-[#B7C3C5] mt-1">
              Compare Direction B Match-LOD (bold contours + dedicated Dario &amp; Valeria rival silhouettes) directly against Direction A and the V8.C Control inside the actual court backdrop.
            </p>
          </div>

          <div className="hidden md:flex items-center gap-2 shrink-0">
            <span className="text-xs text-[#B7C3C5] inline-flex items-center gap-1">
              <Smartphone className="w-3.5 h-3.5 text-[#E8A449]" aria-hidden="true" />
              <span>Frame:</span>
            </span>
            <div className="inline-flex p-1 rounded-lg bg-[#18252C] border border-[#F4D096]/15">
              {(
                [
                  { id: 'responsive', label: 'Full' },
                  { id: '393x852', label: '393×852' },
                  { id: '430x932', label: '430×932' },
                ] as const
              ).map((vf) => (
                <button
                  key={vf.id}
                  type="button"
                  onClick={() => setViewportFrame(vf.id)}
                  className={`min-h-[36px] px-2.5 text-xs font-mono-nums font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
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

        {/* Mode Selector */}
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'dir_b_match', label: 'B · Match LOD (New)' },
              { id: 'dir_b_detailed', label: 'B · Detailed LOD' },
              { id: 'dir_a', label: 'A · Refined Pixel' },
              { id: 'control', label: 'Control (V8.C)' },
              { id: 'split_a_vs_b_match', label: 'Split: A vs B Match-LOD' },
            ] as const
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setCourtMode(m.id)}
              className={`min-h-[42px] px-3.5 text-xs font-semibold rounded-lg border inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                courtMode === m.id
                  ? 'bg-[#E8A449] border-[#E8A449] text-[#111B21]'
                  : 'bg-[#18252C] border-[#F4D096]/15 text-[#B7C3C5] hover:text-[#FDF3E3]'
              }`}
            >
              {m.id === 'split_a_vs_b_match' && <Columns2 className="w-3.5 h-3.5" aria-hidden="true" />}
              <span>{m.label}</span>
            </button>
          ))}
        </div>

        <div className={frameClass}>
          {courtMode === 'split_a_vs_b_match' ? (
            <div
              className={`grid gap-4 ${
                viewportFrame === 'responsive' ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'
              }`}
            >
              <div className="bg-[#18252C] border border-[#F4D096]/15 rounded-2xl p-4">
                {render4PlayerCourt('dir_a', viewportFrame !== 'responsive')}
              </div>
              <div className="bg-[#18252C] border border-[#E8A449]/50 rounded-2xl p-4">
                {render4PlayerCourt('dir_b_match', viewportFrame !== 'responsive')}
              </div>
            </div>
          ) : (
            <div className="bg-[#18252C] border border-[#F4D096]/15 rounded-2xl p-4 sm:p-5">
              {render4PlayerCourt(courtMode, viewportFrame !== 'responsive')}
            </div>
          )}
        </div>

        {/* 4-Player Match-LOD Roster Differentiation Strip */}
        <div className="bg-[#18252C] border border-[#F4D096]/15 rounded-2xl p-4 sm:p-5">
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 mb-3">
            <h3 className="text-sm font-semibold text-[#FDF3E3]">
              Direction B Match-LOD 4-Player Differentiation Roster
            </h3>
            <span className="text-xs text-[#B7C3C5]">
              Distinct silhouette + jersey hue + bright racket core for every player on court
            </span>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { name: 'Alex (Home L)', trait: 'Teal polo · Gold rim', src: INDEPENDENT_ASSETS.matchLod.alex },
              { name: 'Sofia (Home R)', trait: 'High ponytail · Cyan face', src: INDEPENDENT_ASSETS.matchLod.sofia },
              { name: 'Dario (Rival L)', trait: 'White visor · Yellow core', src: INDEPENDENT_ASSETS.matchLod.rivalDario },
              { name: 'Valeria (Rival R)', trait: 'Twin braids · Lime core', src: INDEPENDENT_ASSETS.matchLod.rivalValeria },
            ].map((p) => (
              <div
                key={p.name}
                className="rounded-xl bg-[#0E171C] border border-[#F4D096]/12 p-3 flex flex-col items-center text-center"
              >
                <div className="h-[115px] flex items-end justify-center gap-3">
                  <img
                    src={assetUrl(p.src)}
                    alt={p.name}
                    referrerPolicy="no-referrer"
                    style={{ height: '108px', width: 'auto' }}
                    className={`object-contain ${silhouetteOnly ? 'brightness-0 contrast-200' : ''}`}
                  />
                  <img
                    src={assetUrl(p.src)}
                    alt={`${p.name} at 40px`}
                    referrerPolicy="no-referrer"
                    style={{ height: '40px', width: 'auto' }}
                    className={`object-contain ${silhouetteOnly ? 'brightness-0 contrast-200' : ''}`}
                  />
                </div>
                <div className="mt-2 text-xs font-semibold text-[#FDF3E3]">{p.name}</div>
                <div className="text-[11px] text-[#B7C3C5]">{p.trait}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
