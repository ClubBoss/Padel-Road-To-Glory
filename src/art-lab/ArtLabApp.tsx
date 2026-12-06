import { useState } from 'react';
import { Download, ExternalLink, Info, Loader2, Smartphone, CheckCircle2 } from 'lucide-react';
import { AnimationStateWorkbench } from './AnimationStateWorkbench';
import { ModularPaperDollRig } from './ModularPaperDollRig';
import { ScaleCourtLab } from './ScaleCourtLab';
import {
  ANIMATION_STATES,
  assetUrl,
  INDEPENDENT_ASSETS,
  RIG_LAYER_STACK,
  RIG_SOCKETS,
  type AthleteAnimState,
} from './rigTypes';

type LabTab = 'scale' | 'rig' | 'states' | 'environments' | 'specs';
type EnvSceneKey = 'home' | 'workshop_gym' | 'workshop_proshop' | 'athlete_card' | 'court';
type EnvStyleKey = 'dir_b_lod' | 'dir_a' | 'control';

interface ArtLabAppProps {
  onOpenExistingGame?: () => void;
  isStandalone?: boolean;
}

export function ArtLabApp({ onOpenExistingGame, isStandalone = false }: ArtLabAppProps) {
  const [tab, setTab] = useState<LabTab>('scale');
  const [envScene, setEnvScene] = useState<EnvSceneKey>('home');
  const [envStyle, setEnvStyle] = useState<EnvStyleKey>('dir_b_lod');
  const [envState, setEnvState] = useState<AthleteAnimState>('idle');
  const [envFrame, setEnvFrame] = useState<'responsive' | '393x852' | '430x932'>('responsive');
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  const handleDownloadBundle = async () => {
    if (downloading) return;
    setDownloading(true);
    setDownloadError(null);
    const filename = isStandalone ? 'manifest.json' : 'padel-art-lab-ii-complete.zip';
    const targetUrl = isStandalone
      ? assetUrl('assets/art-lab/v2/manifest.json')
      : assetUrl('assets/art-lab/padel-art-lab-ii-complete.zip');

    try {
      const response = await fetch(targetUrl, {
        method: 'GET',
        credentials: 'same-origin',
        cache: 'no-store',
        headers: isStandalone
          ? { Accept: 'application/json' }
          : { Accept: 'application/zip, application/octet-stream' },
      });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const buffer = await response.arrayBuffer();
      const bytes = new Uint8Array(buffer);

      if (!isStandalone) {
        // Verify valid ZIP header ("PK") and non-trivial payload so HTML fallbacks can never be saved as .zip
        const isZipSignature = bytes.length >= 4 && bytes[0] === 0x50 && bytes[1] === 0x4b;
        if (!isZipSignature || bytes.length < 100_000) {
          throw new Error(
            `Unexpected response (${bytes.length} bytes, not a valid ZIP archive). Please reload the page and try again.`,
          );
        }
      }

      const blob = new Blob([bytes], {
        type: isStandalone ? 'application/json' : 'application/zip',
      });
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.setTimeout(() => URL.revokeObjectURL(blobUrl), 60_000);
    } catch (err) {
      setDownloadError(err instanceof Error ? err.message : 'Download failed');
    } finally {
      setDownloading(false);
    }
  };

  const resolveEnvAthleteSrc = (style: EnvStyleKey, state: AthleteAnimState, isCourt: boolean) => {
    if (style === 'control') {
      if (state === 'victory') return assetUrl('assets/art-lab/control_alex_victory.png');
      if (state === 'defeat') return assetUrl('assets/art-lab/control_alex_defeat.png');
      return assetUrl('assets/art-lab/control_alex_base.png');
    }
    if (style === 'dir_a') {
      if (state === 'victory') return assetUrl('assets/art-lab/dir_a_alex_victory.png');
      if (state === 'defeat') return assetUrl('assets/art-lab/dir_a_alex_defeat.png');
      return assetUrl('assets/art-lab/dir_a_alex_base.png');
    }
    // Direction B automatic 2-tier LOD: Match-LOD on Court for Ready, Detailed LOD in Home/Workshop/Athlete!
    if (isCourt && state === 'ready') {
      return assetUrl(INDEPENDENT_ASSETS.matchLod.alex);
    }
    const spec = ANIMATION_STATES.find((s) => s.id === state) ?? ANIMATION_STATES[0];
    return assetUrl(spec.asset);
  };

  const envConfigs: Record<
    Exclude<EnvSceneKey, 'athlete_card'>,
    {
      label: string;
      bg: string;
      provenance: string;
      lodNote: string;
      pos: string;
      bottomPct: number;
      heightPct: number;
      leftPct: number;
    }
  > = {
    home: {
      label: 'Home Loft',
      bg: 'assets/w07/home.webp',
      provenance: 'Actual existing game backdrop (/assets/w07/home.webp)',
      lodNote: 'Uses LOD-High Detailed (~160px+) for cozy closeup identity',
      pos: 'center 52%',
      bottomPct: 12,
      heightPct: 48,
      leftPct: 50,
    },
    workshop_gym: {
      label: 'Workshop / Gym Studio',
      bg: 'assets/w08/gym.webp',
      provenance: 'Actual existing game backdrop (/assets/w08/gym.webp)',
      lodNote: 'Uses LOD-High Detailed (~160px+) for gear & training view',
      pos: 'center 56%',
      bottomPct: 11,
      heightPct: 50,
      leftPct: 50,
    },
    workshop_proshop: {
      label: 'Pro-Shop Counter',
      bg: 'assets/w13/pro-shop.png',
      provenance: 'Actual existing game backdrop (/assets/w13/pro-shop.png)',
      lodNote: 'Uses LOD-High Detailed (~160px+) inside existing W13 Pro-Shop',
      pos: 'center 55%',
      bottomPct: 10,
      heightPct: 50,
      leftPct: 50,
    },
    court: {
      label: 'Indoor Padel Court',
      bg: 'assets/w07/court.webp',
      provenance: 'Actual existing game backdrop (/assets/w07/court.webp)',
      lodNote: 'Switches cleanly to LOD-Match bold contour at 64px / 40px court scale',
      pos: 'center 54%',
      bottomPct: 13,
      heightPct: 38,
      leftPct: 50,
    },
  };

  const envFrameClass =
    envFrame === '393x852'
      ? 'max-w-[393px] mx-auto border-2 border-[#E8A449]/45 rounded-[28px] p-3.5 bg-[#0B1217] shadow-[0_24px_60px_rgba(0,0,0,0.65)]'
      : envFrame === '430x932'
        ? 'max-w-[430px] mx-auto border-2 border-[#E8A449]/45 rounded-[28px] p-3.5 bg-[#0B1217] shadow-[0_24px_60px_rgba(0,0,0,0.65)]'
        : 'w-full';

  return (
    <div className="min-h-[100dvh] bg-[#0B1217] text-[#FDF3E3] flex flex-col">
      {/* Strict 3-Zone Top Bar Contract (<= 56px, single-line controls) */}
      <header className="sticky top-0 z-40 h-14 bg-[#0B1217]/92 backdrop-blur-md border-b border-[#F4D096]/15">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4 sm:gap-8">
          <button
            type="button"
            onClick={() => setTab('scale')}
            className="font-display text-lg font-bold tracking-tight text-[#FDF3E3] whitespace-nowrap shrink-0 hover:text-[#F4C87A] transition-colors"
          >
            Padel Art Lab II
          </button>

          <nav aria-label="Art Lab II sections" className="hidden md:flex items-center gap-6 text-sm font-medium">
            {(
              [
                { id: 'scale', label: 'Scale & Court' },
                { id: 'rig', label: 'Modular Rig' },
                { id: 'states', label: '5 States' },
                { id: 'environments', label: 'Environments' },
                { id: 'specs', label: 'Specs & Audit' },
              ] as const
            ).map((nav) => (
              <button
                key={nav.id}
                type="button"
                onClick={() => setTab(nav.id)}
                aria-current={tab === nav.id ? 'page' : undefined}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                  tab === nav.id
                    ? 'text-[#FDF3E3] border-[#E8A449]'
                    : 'text-[#B7C3C5] border-transparent hover:text-[#FDF3E3]'
                }`}
              >
                {nav.label}
              </button>
            ))}
          </nav>

          <button
            type="button"
            onClick={handleDownloadBundle}
            disabled={downloading}
            className="min-h-[38px] px-3.5 py-2 rounded-lg bg-[#E8A449] hover:bg-[#F3B55A] disabled:opacity-75 text-[#111B21] text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {downloading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>
              {downloading
                ? 'Preparing ZIP…'
                : isStandalone
                  ? 'Export Manifest'
                  : 'Export Full Lab (9.5 MB)'}
            </span>
          </button>
        </div>
      </header>

      {downloadError && (
        <div
          role="alert"
          className="bg-[#3B1D1E] border-b border-[#E37A74]/40 text-[#FDF3E3] text-xs px-4 py-2 flex items-center justify-between gap-3"
        >
          <span>ZIP download error: {downloadError}</span>
          <button
            type="button"
            onClick={() => setDownloadError(null)}
            className="text-[#F4C87A] underline shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Mobile Non-Sticky Navigation Strip (keeps sticky chrome strictly at 56px = 6.6% of 852px!) */}
      <div className="md:hidden border-b border-[#F4D096]/12 bg-[#111B21] px-2.5 py-2">
        <div className="grid grid-cols-5 gap-1 p-1 rounded-lg bg-[#0B1217]">
          {(
            [
              { id: 'scale', label: 'Scale' },
              { id: 'rig', label: 'Rig' },
              { id: 'states', label: 'States' },
              { id: 'environments', label: 'Rooms' },
              { id: 'specs', label: 'Specs' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              aria-current={tab === item.id ? 'page' : undefined}
              className={`min-h-[40px] px-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap ${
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

      {/* Active Workspace */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {tab === 'scale' && <ScaleCourtLab />}
        {tab === 'rig' && <ModularPaperDollRig />}
        {tab === 'states' && <AnimationStateWorkbench />}

        {/* WORKSPACE 4: ACTUAL EXISTING GAME ENVIRONMENTS */}
        {tab === 'environments' && (
          <section className="space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3 pb-4 border-b border-[#F4D096]/15">
              <div>
                <p className="text-xs text-[#F4C87A] font-medium">
                  Actual Existing Game Backdrops · Two-Tier LOD Placement
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#FDF3E3] tracking-tight mt-1">
                  Home, Athlete, Workshop &amp; Court Integration
                </h2>
                <p className="text-xs sm:text-sm text-[#B7C3C5] mt-1">
                  Verify how Direction B’s Detailed LOD sits naturally inside Home, Athlete, and Workshop while automatically tightening into Match-LOD on Court.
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
                      onClick={() => setEnvFrame(vf.id)}
                      className={`min-h-[36px] px-2.5 text-xs font-mono-nums font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                        envFrame === vf.id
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

            {/* Scene & Style Controls */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'home', label: 'Home Loft' },
                    { id: 'athlete_card', label: 'Athlete Locker' },
                    { id: 'workshop_gym', label: 'Workshop (Gym)' },
                    { id: 'workshop_proshop', label: 'Pro-Shop' },
                    { id: 'court', label: 'Court' },
                  ] as const
                ).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setEnvScene(s.id)}
                    className={`min-h-[40px] px-3 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                      envScene === s.id
                        ? 'bg-[#21333B] border-[#E8A449] text-[#F4C87A]'
                        : 'bg-[#18252C] border-[#F4D096]/15 text-[#B7C3C5] hover:text-[#FDF3E3]'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'dir_b_lod', label: 'Direction B (2-LOD)' },
                    { id: 'dir_a', label: 'Direction A (Pixel)' },
                    { id: 'control', label: 'Control (V8.C)' },
                  ] as const
                ).map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setEnvStyle(st.id)}
                    className={`min-h-[40px] px-3 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                      envStyle === st.id
                        ? 'bg-[#E8A449] border-[#E8A449] text-[#111B21]'
                        : 'bg-[#18252C] border-[#F4D096]/15 text-[#B7C3C5] hover:text-[#FDF3E3]'
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
            </div>

            {/* State Selector */}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-[#B7C3C5]">Pose State:</span>
              {ANIMATION_STATES.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setEnvState(st.id)}
                  className={`min-h-[36px] px-3 rounded-md border font-medium transition-colors whitespace-nowrap shrink-0 ${
                    envState === st.id
                      ? 'bg-[#21333B] border-[#E8A449] text-[#FDF3E3]'
                      : 'bg-[#18252C] border-[#F4D096]/12 text-[#B7C3C5] hover:text-[#FDF3E3]'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>

            <div className={envFrameClass}>
              {envScene === 'athlete_card' ? (
                <div className="bg-[#18252C] border border-[#F4D096]/15 rounded-2xl p-5 space-y-4">
                  {/* Faithful Recreation of Actual AthleteScreen Locker Header Using Detailed LOD */}
                  <div
                    className="relative overflow-hidden rounded-xl border border-[#5B4B3F] min-h-[210px] sm:min-h-[240px] flex items-end justify-between p-4 sm:p-6 bg-cover bg-center"
                    style={{
                      backgroundImage: `linear-gradient(90deg, rgba(17,27,33,0.92) 0%, rgba(17,27,33,0.62) 56%, rgba(17,27,33,0.28) 100%), url('${assetUrl('assets/w08/gym.webp')}')`,
                    }}
                  >
                    <div className="max-w-md z-10 space-y-1.5">
                      <div className="text-xs text-[#F4C87A] font-semibold">
                        Athlete Locker Header · Detailed LOD (~160px+)
                      </div>
                      <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#FDF3E3]">
                        Alex Morales
                      </h3>
                      <p className="text-xs sm:text-sm text-[#FDF3E3]/85">
                        Municipal Club Challenger · Right Side (Drive) · Partner: Sofia Vega
                      </p>
                      <p className="text-xs text-[#F4C87A] font-medium pt-1">
                        Kit: Sea-Teal Club Polo · Racket: Obsidian-Gold Teardrop
                      </p>
                    </div>

                    <div className="relative z-10 h-[175px] sm:h-[205px] aspect-[512/640] shrink-0">
                      <img
                        src={resolveEnvAthleteSrc(envStyle, envState, false)}
                        alt="Alex in Athlete Locker"
                        referrerPolicy="no-referrer"
                        className={`w-full h-full object-contain drop-shadow-[0_6px_14px_rgba(0,0,0,0.55)] ${
                          envStyle === 'control' ? 'pixelated' : ''
                        }`}
                      />
                    </div>
                  </div>
                  <p className="text-xs text-[#B7C3C5]">
                    Mirrors the exact `.athlete-locker` component framing from the existing game (`w08/gym.webp` + left-to-right contrast scrim) to verify hero portrait presence.
                  </p>
                </div>
              ) : (
                <div className="bg-[#18252C] border border-[#F4D096]/15 rounded-2xl p-4 sm:p-5 space-y-3">
                  <div className="relative w-full aspect-[4/3.2] sm:aspect-[16/10] overflow-hidden rounded-xl border border-[#F4D096]/18 bg-[#0E171C]">
                    <img
                      src={assetUrl(envConfigs[envScene].bg)}
                      alt={envConfigs[envScene].label}
                      referrerPolicy="no-referrer"
                      style={{ objectPosition: envConfigs[envScene].pos }}
                      className="absolute inset-0 w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/15" />

                    <div
                      className="absolute -translate-x-1/2 flex items-end justify-center"
                      style={{
                        left: `${envConfigs[envScene].leftPct}%`,
                        bottom: `${envConfigs[envScene].bottomPct}%`,
                        height: `${envConfigs[envScene].heightPct}%`,
                      }}
                    >
                      <div className="relative h-full aspect-[512/640]">
                        <div
                          aria-hidden="true"
                          className="absolute bottom-[3%] left-1/2 -translate-x-1/2 w-[56%] h-[7%] rounded-full bg-black/55 blur-[3px]"
                        />
                        <img
                          src={resolveEnvAthleteSrc(envStyle, envState, envScene === 'court')}
                          alt={`${envStyle} Alex inside ${envConfigs[envScene].label}`}
                          referrerPolicy="no-referrer"
                          className={`w-full h-full object-contain ${
                            envStyle === 'control' ? 'pixelated' : ''
                          }`}
                        />
                      </div>
                    </div>

                    <div className="absolute bottom-2 left-3 right-3 flex items-center justify-between text-[11px] text-[#FDF3E3] drop-shadow">
                      <span className="font-semibold">
                        {envConfigs[envScene].label} · {envStyle === 'dir_b_lod' ? 'Direction B (2-LOD)' : envStyle === 'dir_a' ? 'Direction A' : 'Control V8.C'}
                      </span>
                      <span className="font-mono-nums">State: {envState}</span>
                    </div>
                  </div>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs text-[#B7C3C5]">
                    <span>{envConfigs[envScene].provenance}</span>
                    <span className="text-[#F4C87A]">{envConfigs[envScene].lodNote}</span>
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

        {/* WORKSPACE 5: PRODUCTION SPECS, RIG MANIFEST & EXPLICIT REMAINING LIMITATIONS */}
        {tab === 'specs' && (
          <section className="space-y-8">
            <div className="pb-5 border-b border-[#F4D096]/15">
              <p className="text-xs text-[#F4C87A] font-medium">
                Production Feasibility Audit · Final Owner Approval Remains OPEN
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#FDF3E3] tracking-tight mt-1">
                Rig Specification, LOD Rules &amp; Remaining Production Limitations
              </h2>
              <p className="text-sm text-[#B7C3C5] mt-1.5 max-w-3xl">
                Canonical coordinate system, attachment sockets, 8-layer draw order, LOD switching threshold, and an honest accounting of what remains before full game rollout.
              </p>
            </div>

            {/* Production Verdict & LOD Rules */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-7 bg-[#18252C] border border-[#E8A449]/45 rounded-2xl p-6 space-y-3">
                <div className="text-xs font-semibold text-[#57C492]">
                  Feasibility Verdict: Practical &amp; Scalable Visual Standard
                </div>
                <h3 className="font-display text-xl font-semibold text-[#FDF3E3]">
                  Direction B Scales Cleanly via Two-Tier LOD + Socketed Paper-Doll Rig
                </h3>
                <p className="text-xs sm:text-sm text-[#FDF3E3]/90 leading-relaxed">
                  Splitting Direction B into <strong>LOD-High Detailed</strong> (&ge;110px display height for Home, Athlete, Workshop) and <strong>LOD-Match Bold Contour</strong> (&lt;110px for 64px/40px 4-player court matches) resolves the exact small-scale readability gap identified during Manager’s 160px/64px/40px inspection—while keeping Alex and Sofia 100% recognizable across every screen.
                </p>
                <p className="text-xs text-[#B7C3C5] leading-relaxed">
                  Authoring independent base body, hollow apparel, socketed rackets, footwear, and accessories proves linear <span className="font-mono-nums text-[#F4C87A]">N + M + K</span> content scaling without regenerating whole athletes per unlock. Final art direction approval remains explicitly open for the owner.
                </p>
              </div>

              <div className="lg:col-span-5 bg-[#18252C] border border-[#F4D096]/15 rounded-2xl p-6 space-y-2.5 text-xs">
                <h3 className="font-display text-lg font-semibold text-[#FDF3E3]">
                  Canonical Dimensions &amp; LOD Switch
                </h3>
                <ul className="space-y-2 text-[#B7C3C5]">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#57C492] shrink-0 mt-0.5" aria-hidden="true" />
                    <span><strong className="text-[#FDF3E3]">Source Canvas:</strong> 512×640 PNG (alpha), normalized feet baseline at <span className="font-mono-nums text-[#F4C87A]">(256, 616)</span>.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#57C492] shrink-0 mt-0.5" aria-hidden="true" />
                    <span><strong className="text-[#FDF3E3]">LOD-High (&ge;110px):</strong> Used in Home (160–220px), Athlete Locker (180px), and Workshop (160–210px).</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#57C492] shrink-0 mt-0.5" aria-hidden="true" />
                    <span><strong className="text-[#FDF3E3]">LOD-Match (&lt;110px):</strong> Used in 4-Player Court near team (~64px) and far rivals (~40px) with 2× ink contour and bright racket core.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#57C492] shrink-0 mt-0.5" aria-hidden="true" />
                    <span><strong className="text-[#FDF3E3]">Manifest File:</strong> Exported at <span className="font-mono-nums">assets/art-lab/v2/manifest.json</span> inside the complete ZIP bundle.</span>
                  </li>
                </ul>
              </div>
            </div>

            {/* Canonical Attachment Sockets Table */}
            <div className="space-y-3">
              <h3 className="font-display text-xl font-semibold text-[#FDF3E3]">
                Canonical Pivots &amp; Attachment Sockets (512×640 Space)
              </h3>
              <div className="overflow-x-auto rounded-2xl border border-[#F4D096]/15 bg-[#18252C]">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#F4D096]/15 bg-[#111B21] text-[#B7C3C5]">
                      <th className="py-3 px-4 font-semibold">Socket ID</th>
                      <th className="py-3 px-4 font-semibold">Z-Order</th>
                      <th className="py-3 px-4 font-semibold">Position (x, y)</th>
                      <th className="py-3 px-4 font-semibold">Slot Size (w × h)</th>
                      <th className="py-3 px-4 font-semibold">Anchor Pivot</th>
                      <th className="py-3 px-4 font-semibold">Default Angle</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F4D096]/10 font-mono-nums">
                    {Object.values(RIG_SOCKETS).map((sk) => (
                      <tr key={sk.id} className="hover:bg-[#21333B]/40">
                        <td className="py-2.5 px-4 font-sans font-semibold text-[#FDF3E3]">
                          {sk.label} <span className="font-mono-nums text-[#B7C3C5] font-normal">({sk.id})</span>
                        </td>
                        <td className="py-2.5 px-4 text-[#E8A449]">Z-0{sk.zIndex}</td>
                        <td className="py-2.5 px-4 text-[#FDF3E3]">({sk.x}, {sk.y})</td>
                        <td className="py-2.5 px-4 text-[#B7C3C5]">{sk.width} × {sk.height}</td>
                        <td className="py-2.5 px-4 text-[#B7C3C5]">({sk.anchorX}, {sk.anchorY})</td>
                        <td className="py-2.5 px-4 text-[#F4C87A]">{sk.rotationDeg}°</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Layer Order Table */}
            <div className="space-y-3">
              <h3 className="font-display text-xl font-semibold text-[#FDF3E3]">
                8-Layer Draw Order Contract
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5">
                {RIG_LAYER_STACK.map((layer) => (
                  <div
                    key={layer.id}
                    className="bg-[#18252C] border border-[#F4D096]/15 rounded-xl p-4 space-y-1.5 text-xs"
                  >
                    <div className="flex items-center justify-between font-mono-nums">
                      <span className="text-[#E8A449] font-semibold">Z-0{layer.zIndex}</span>
                      <span className="text-[#B7C3C5]">({layer.pivotX}, {layer.pivotY})</span>
                    </div>
                    <div className="font-semibold text-[#FDF3E3]">{layer.label}</div>
                    <div className="font-mono-nums text-[10px] text-[#F4C87A]/85 truncate">{layer.source}</div>
                    <p className="text-[#B7C3C5] leading-relaxed pt-0.5">{layer.purpose}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Explicit Remaining Production Limitations */}
            <div className="bg-[#18252C] border border-[#F4D096]/15 rounded-2xl p-5 space-y-2.5">
              <h3 className="text-sm font-semibold text-[#FDF3E3] inline-flex items-center gap-2">
                <Info className="w-4 h-4 text-[#E8A449]" aria-hidden="true" />
                <span>Explicit Remaining Production Limitations</span>
              </h3>
              <ul className="space-y-1.5 text-xs text-[#B7C3C5] leading-relaxed list-disc pl-5">
                <li>
                  <strong className="text-[#FDF3E3]">Static Key-Pose States vs Skeletal Rigging:</strong> The 5 animation states (Idle, Ready, Swing, Victory, Defeat) prove pose readability and baseline consistency in Club kit, while the modular paper-doll rig operates on the Ready stance. Full production will require a lightweight 2D skeletal/cutout rig (e.g. Spine, Rive, or Phaser multi-part bone container) so swapped outfits automatically deform across Swing, Victory, and Defeat without redrawing each outfit per pose.
                </li>
                <li>
                  <strong className="text-[#FDF3E3]">Back-Facing / 3/4-Rear Court Angle:</strong> Near-side court players currently display in front-3/4 orientation for maximum facial recognition and silhouette readability. If production prefers classic rear-3/4 views for the near doubles team, one rear-facing Match-LOD torso/head set per character will be required.
                </li>
                <li>
                  <strong className="text-[#FDF3E3]">Full Roster Coverage:</strong> This feasibility slice covers Alex (Detailed + Match-LOD + Modular Rig + 5 States), Sofia (Detailed + Match-LOD), and two Match-LOD rivals (Dario, Valeria). Remaining club partners (Mateo, Lucas, Elena) and higher-tier tour champions will follow the same manifest template after owner approval.
                </li>
                <li>
                  <strong className="text-[#FDF3E3]">Footwear Rig vs Catalog Source:</strong> Standalone footwear pairs are included for catalog/shop UI (`b_shoes_*_catalog.png`), while the live ankle-mounted footwear overlays (`b_footwear_*_layer.png`) use exact perspective-matched foot silhouettes so both left and right feet align with zero skew in the 3/4 stance; in a bone-rigged runtime, each shoe attaches as an independent left/right foot bone sprite.
                </li>
                <li>
                  <strong className="text-[#FDF3E3]">Pre-Existing Repo Lint Note:</strong> Five pre-existing TypeScript issues remain in untouched `w19` experimental files outside `src/art-lab/`; no production game code, saves, or Atlas data were modified.
                </li>
              </ul>
            </div>
          </section>
        )}
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-[#F4D096]/12 bg-[#0B1217] py-4 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#B7C3C5]">
          <div>
            Padel: Road to Glory · Art Lab II Production Feasibility · Final Owner Approval OPEN
          </div>
          <div className="flex items-center gap-5">
            <a
              href={assetUrl('assets/art-lab/v2/manifest.json')}
              target="_blank"
              rel="noreferrer"
              className="hover:text-[#FDF3E3] transition-colors whitespace-nowrap"
            >
              View manifest.json
            </a>
            {!isStandalone && (
              <button
                type="button"
                onClick={handleDownloadBundle}
                disabled={downloading}
                className="hover:text-[#FDF3E3] transition-colors whitespace-nowrap cursor-pointer"
              >
                {downloading ? 'Preparing ZIP…' : 'Download Complete Lab (.zip · 9.5 MB)'}
              </button>
            )}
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
