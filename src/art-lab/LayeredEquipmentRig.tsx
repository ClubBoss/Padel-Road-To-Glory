import { useState } from 'react';
import { Eye, EyeOff, Layers, RotateCcw } from 'lucide-react';
import { ART_STYLES, type FinalistId, SCENE_BACKDROPS } from './artLabData';

type OutfitChoice = 'club' | 'pro';
type RacketChoice = 'obsidian' | 'crimson';
type ShoesChoice = 'court' | 'pro';
type AccessoryChoice = 'wristband' | 'pro_band';

interface LayeredEquipmentRigProps {
  finalist: FinalistId;
  onChangeFinalist: (id: FinalistId) => void;
}

export function LayeredEquipmentRig({ finalist, onChangeFinalist }: LayeredEquipmentRigProps) {
  const [outfit, setOutfit] = useState<OutfitChoice>('pro');
  const [racket, setRacket] = useState<RacketChoice>('crimson');
  const [shoes, setShoes] = useState<ShoesChoice>('pro');
  const [accessory, setAccessory] = useState<AccessoryChoice>('pro_band');
  const [renderMode, setRenderMode] = useState<'modular' | 'full_reference'>('modular');
  const [showControlRef, setShowControlRef] = useState(false);
  const [silhouetteOnly, setSilhouetteOnly] = useState(false);

  // Exploded layer visibility toggles for architectural inspection
  const [visibleLayers, setVisibleLayers] = useState({
    shadow: true,
    base: true,
    outfit: true,
    shoes: true,
    racket: true,
    accessory: true,
  });

  const style = ART_STYLES[finalist];
  const layers = style.sprites.layers!;
  const allProSelected =
    outfit === 'pro' && racket === 'crimson' && shoes === 'pro' && accessory === 'pro_band';

  const resetStarter = () => {
    setOutfit('club');
    setRacket('obsidian');
    setShoes('court');
    setAccessory('wristband');
  };

  const applyFullPro = () => {
    setOutfit('pro');
    setRacket('crimson');
    setShoes('pro');
    setAccessory('pro_band');
  };

  const toggleLayer = (key: keyof typeof visibleLayers) => {
    setVisibleLayers((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  // Renders Alex with current modular layer selections at any size (used both in main stage and cross-location strip)
  const renderConfiguredAthlete = (heightClass: string, altPrefix: string) => {
    const silhouetteFilter = silhouetteOnly ? 'brightness-0 contrast-200' : '';

    // If full_reference mode OR all 4 slots are Pro and all layers visible, show the seamless full generated asset for comparison
    const useDirectProSprite =
      renderMode === 'full_reference'
        ? outfit === 'pro'
        : allProSelected &&
          visibleLayers.base &&
          visibleLayers.outfit &&
          visibleLayers.shoes &&
          visibleLayers.racket &&
          visibleLayers.accessory;

    return (
      <div className={`relative select-none aspect-[512/640] ${heightClass}`}>
        {visibleLayers.shadow && !silhouetteOnly && (
          <div
            aria-hidden="true"
            className="absolute bottom-[3%] left-1/2 -translate-x-1/2 w-[56%] h-[6%] rounded-full bg-black/45 blur-[3px]"
          />
        )}

        {useDirectProSprite ? (
          <img
            src={style.sprites.prokit!}
            alt={`${altPrefix} Championship Pro Kit (${style.shortLabel})`}
            referrerPolicy="no-referrer"
            className={`absolute inset-0 w-full h-full object-contain transition-[filter] duration-150 ${silhouetteFilter}`}
          />
        ) : (
          <>
            {visibleLayers.base && (
              <img
                src={style.sprites.base}
                alt={`${altPrefix} Base Athlete (${style.shortLabel})`}
                referrerPolicy="no-referrer"
                className={`absolute inset-0 w-full h-full object-contain transition-[filter] duration-150 ${silhouetteFilter}`}
              />
            )}
            {visibleLayers.outfit && outfit === 'pro' && (
              <img
                src={layers.outfitPro}
                alt="Championship Kit Overlay Layer"
                referrerPolicy="no-referrer"
                className={`absolute inset-0 w-full h-full object-contain transition-[filter] duration-150 ${silhouetteFilter}`}
              />
            )}
            {visibleLayers.shoes && shoes === 'pro' && (
              <img
                src={layers.shoesPro}
                alt="Obsidian-Gold Pro Footwear Layer"
                referrerPolicy="no-referrer"
                className={`absolute inset-0 w-full h-full object-contain transition-[filter] duration-150 ${silhouetteFilter}`}
              />
            )}
            {visibleLayers.racket && racket === 'crimson' && (
              <img
                src={layers.racketPro}
                alt="Crimson Carbon Diamond Racket Layer"
                referrerPolicy="no-referrer"
                className={`absolute inset-0 w-full h-full object-contain transition-[filter] duration-150 ${silhouetteFilter}`}
              />
            )}
            {visibleLayers.accessory && accessory === 'pro_band' && (
              <img
                src={layers.accessoryPro}
                alt="Coral-Gold Headband and Wristband Layer"
                referrerPolicy="no-referrer"
                className={`absolute inset-0 w-full h-full object-contain transition-[filter] duration-150 ${silhouetteFilter}`}
              />
            )}
          </>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-8">
      {/* Top Toolbar: Finalist Switch + Mode Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#F4D096]/15">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#FDF3E3] tracking-tight">
            Equipment Variation &amp; Modular Layer Rig
          </h2>
          <p className="text-sm text-[#B7C3C5] mt-1">
            Swap rackets, kits, shoes, and accessories independently over a single base rig—zero full-character redraws per item.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex p-1 rounded-lg bg-[#0E171C] border border-[#F4D096]/15">
            {(['dir_a', 'dir_b'] as FinalistId[]).map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => onChangeFinalist(id)}
                className={`min-h-[40px] px-3.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  finalist === id
                    ? 'bg-[#E8A449] text-[#111B21]'
                    : 'text-[#B7C3C5] hover:text-[#FDF3E3]'
                }`}
              >
                {ART_STYLES[id].shortLabel}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setSilhouetteOnly((v) => !v)}
            className={`min-h-[44px] px-3.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
              silhouetteOnly
                ? 'bg-[#FDF3E3] text-[#111B21] border-[#FDF3E3]'
                : 'bg-[#18252C] text-[#FDF3E3] border-[#F4D096]/20 hover:border-[#E8A449]/60'
            }`}
          >
            {silhouetteOnly ? 'Show Full Color' : 'Silhouette Check'}
          </button>
        </div>
      </div>

      {/* Main 2-Column Interactive Stage + Equipment Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Live Composited Athlete Preview */}
        <div className="lg:col-span-6 bg-[#18252C] border border-[#F4D096]/15 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2 text-xs text-[#B7C3C5]">
            <span className="font-semibold text-[#FDF3E3]">
              {style.title} · Live Layered Compositor
            </span>
            <div className="inline-flex p-0.5 rounded-md bg-[#0E171C] border border-[#F4D096]/15">
              <button
                type="button"
                onClick={() => setRenderMode('modular')}
                className={`px-2.5 py-1.5 text-[11px] font-semibold rounded transition-colors whitespace-nowrap shrink-0 ${
                  renderMode === 'modular'
                    ? 'bg-[#21333B] text-[#F4C87A]'
                    : 'text-[#B7C3C5] hover:text-[#FDF3E3]'
                }`}
              >
                Modular Layers
              </button>
              <button
                type="button"
                onClick={() => setRenderMode('full_reference')}
                className={`px-2.5 py-1.5 text-[11px] font-semibold rounded transition-colors whitespace-nowrap shrink-0 ${
                  renderMode === 'full_reference'
                    ? 'bg-[#21333B] text-[#F4C87A]'
                    : 'text-[#B7C3C5] hover:text-[#FDF3E3]'
                }`}
              >
                Full Kit Ref
              </button>
            </div>
          </div>

          <div className="relative rounded-xl overflow-hidden border border-[#F4D096]/12 bg-[radial-gradient(circle_at_50%_35%,#243841_0%,#111B21_72%)] min-h-[340px] sm:min-h-[390px] flex items-end justify-center gap-4 px-4 py-6">
            {showControlRef && (
              <div className="flex flex-col items-center">
                <div className="relative aspect-[512/640] h-[250px] sm:h-[290px]">
                  <img
                    src={
                      outfit === 'pro'
                        ? ART_STYLES.control.sprites.prokit!
                        : ART_STYLES.control.sprites.base
                    }
                    alt="Control sprite reference"
                    referrerPolicy="no-referrer"
                    className={`w-full h-full object-contain pixelated ${
                      silhouetteOnly ? 'brightness-0 contrast-200' : ''
                    }`}
                  />
                </div>
                <span className="mt-2 text-xs text-[#B7C3C5]">
                  Control ({outfit === 'pro' ? 'Hero Pro' : 'Hero Starter'})
                </span>
              </div>
            )}

            <div className="flex flex-col items-center">
              {renderConfiguredAthlete('h-[275px] sm:h-[320px]', 'Alex')}
              <span className="mt-2 text-xs text-[#FDF3E3] font-medium">
                Alex · {outfit === 'pro' ? 'Championship Kit' : 'Club Starter Kit'} ·{' '}
                {racket === 'crimson' ? 'Carbon Diamond' : 'Obsidian Teardrop'}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={resetStarter}
                className="min-h-[40px] px-3 rounded-lg bg-[#0E171C] border border-[#F4D096]/15 text-[#B7C3C5] hover:text-[#FDF3E3] inline-flex items-center gap-1.5 font-medium whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Starter Kit</span>
              </button>
              <button
                type="button"
                onClick={applyFullPro}
                className="min-h-[40px] px-3 rounded-lg bg-[#21333B] border border-[#E8A449]/40 text-[#F4C87A] hover:bg-[#283E48] font-semibold whitespace-nowrap shrink-0"
              >
                Equip Full Pro Kit
              </button>
            </div>
            <button
              type="button"
              onClick={() => setShowControlRef((v) => !v)}
              className="min-h-[40px] px-3 rounded-lg bg-[#0E171C] border border-[#F4D096]/15 text-[#B7C3C5] hover:text-[#FDF3E3] font-medium whitespace-nowrap shrink-0"
            >
              {showControlRef ? 'Hide Control' : 'Compare vs Control'}
            </button>
          </div>
        </div>

        {/* Right: Slot Selectors + Layer Stack Inspector */}
        <div className="lg:col-span-6 space-y-5">
          {/* Equipment Slot Controls */}
          <div className="bg-[#18252C] border border-[#F4D096]/15 rounded-2xl p-5 space-y-4">
            <h3 className="text-sm font-semibold text-[#FDF3E3]">
              Independent Equipment Slots (4 Swappable Layers)
            </h3>

            {/* 1. Racket Slot */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs text-[#B7C3C5]">
                <span>01. Padel Racket Socket</span>
                <span>2 distinct silhouettes &amp; finishes</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setRacket('obsidian')}
                  className={`min-h-[44px] px-3 py-2 rounded-lg text-left text-xs border transition-colors ${
                    racket === 'obsidian'
                      ? 'bg-[#21333B] border-[#E8A449] text-[#FDF3E3]'
                      : 'bg-[#0E171C] border-[#F4D096]/12 text-[#B7C3C5] hover:text-[#FDF3E3]'
                  }`}
                >
                  <div className="font-semibold">Club Obsidian Teardrop</div>
                  <div className="text-[11px] opacity-80">Charcoal carbon · gold rim</div>
                </button>
                <button
                  type="button"
                  onClick={() => setRacket('crimson')}
                  className={`min-h-[44px] px-3 py-2 rounded-lg text-left text-xs border transition-colors ${
                    racket === 'crimson'
                      ? 'bg-[#21333B] border-[#E8A449] text-[#FDF3E3]'
                      : 'bg-[#0E171C] border-[#F4D096]/12 text-[#B7C3C5] hover:text-[#FDF3E3]'
                  }`}
                >
                  <div className="font-semibold">Pro Crimson Diamond</div>
                  <div className="text-[11px] opacity-80">Crimson frame · black grip</div>
                </button>
              </div>
            </div>

            {/* 2. Clothing Slot */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs text-[#B7C3C5]">
                <span>02. Apparel / Kit Slot</span>
                <span>2 complete club-to-tour outfits</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setOutfit('club')}
                  className={`min-h-[44px] px-3 py-2 rounded-lg text-left text-xs border transition-colors ${
                    outfit === 'club'
                      ? 'bg-[#21333B] border-[#E8A449] text-[#FDF3E3]'
                      : 'bg-[#0E171C] border-[#F4D096]/12 text-[#B7C3C5] hover:text-[#FDF3E3]'
                  }`}
                >
                  <div className="font-semibold">Club Sea-Teal Polo</div>
                  <div className="text-[11px] opacity-80">Cream collar · navy shorts</div>
                </button>
                <button
                  type="button"
                  onClick={() => setOutfit('pro')}
                  className={`min-h-[44px] px-3 py-2 rounded-lg text-left text-xs border transition-colors ${
                    outfit === 'pro'
                      ? 'bg-[#21333B] border-[#E8A449] text-[#FDF3E3]'
                      : 'bg-[#0E171C] border-[#F4D096]/12 text-[#B7C3C5] hover:text-[#FDF3E3]'
                  }`}
                >
                  <div className="font-semibold">Championship Tour Kit</div>
                  <div className="text-[11px] opacity-80">Cream &amp; terracotta · charcoal</div>
                </button>
              </div>
            </div>

            {/* 3. Shoes Slot */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs text-[#B7C3C5]">
                <span>03. Court Footwear Slot</span>
                <span>Ankle-anchored PNG overlay</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setShoes('court')}
                  className={`min-h-[44px] px-3 py-2 rounded-lg text-left text-xs border transition-colors ${
                    shoes === 'court'
                      ? 'bg-[#21333B] border-[#E8A449] text-[#FDF3E3]'
                      : 'bg-[#0E171C] border-[#F4D096]/12 text-[#B7C3C5] hover:text-[#FDF3E3]'
                  }`}
                >
                  <div className="font-semibold">Club White &amp; Teal</div>
                  <div className="text-[11px] opacity-80">Entry clay/turf trainer</div>
                </button>
                <button
                  type="button"
                  onClick={() => setShoes('pro')}
                  className={`min-h-[44px] px-3 py-2 rounded-lg text-left text-xs border transition-colors ${
                    shoes === 'pro'
                      ? 'bg-[#21333B] border-[#E8A449] text-[#FDF3E3]'
                      : 'bg-[#0E171C] border-[#F4D096]/12 text-[#B7C3C5] hover:text-[#FDF3E3]'
                  }`}
                >
                  <div className="font-semibold">Obsidian &amp; Gold Pro</div>
                  <div className="text-[11px] opacity-80">Tour grip outsole</div>
                </button>
              </div>
            </div>

            {/* 4. Headband / Wristband Slot */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs text-[#B7C3C5]">
                <span>04. Headband &amp; Wristband Slot</span>
                <span>Milestone cosmetic layer</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setAccessory('wristband')}
                  className={`min-h-[44px] px-3 py-2 rounded-lg text-left text-xs border transition-colors ${
                    accessory === 'wristband'
                      ? 'bg-[#21333B] border-[#E8A449] text-[#FDF3E3]'
                      : 'bg-[#0E171C] border-[#F4D096]/12 text-[#B7C3C5] hover:text-[#FDF3E3]'
                  }`}
                >
                  <div className="font-semibold">Amber Wristband Only</div>
                  <div className="text-[11px] opacity-80">Starter club look</div>
                </button>
                <button
                  type="button"
                  onClick={() => setAccessory('pro_band')}
                  className={`min-h-[44px] px-3 py-2 rounded-lg text-left text-xs border transition-colors ${
                    accessory === 'pro_band'
                      ? 'bg-[#21333B] border-[#E8A449] text-[#FDF3E3]'
                      : 'bg-[#0E171C] border-[#F4D096]/12 text-[#B7C3C5] hover:text-[#FDF3E3]'
                  }`}
                >
                  <div className="font-semibold">Coral-Gold Headband + Cuff</div>
                  <div className="text-[11px] opacity-80">Unlocked tour accessory</div>
                </button>
              </div>
            </div>
          </div>

          {/* Live Layer Stack Inspector */}
          <div className="bg-[#18252C] border border-[#F4D096]/15 rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#FDF3E3] inline-flex items-center gap-2">
                <Layers className="w-4 h-4 text-[#E8A449]" aria-hidden="true" />
                <span>Live Compositing Layer Stack</span>
              </h3>
              <span className="text-xs text-[#B7C3C5] font-mono-nums">6 Z-Order Layers</span>
            </div>
            <div className="divide-y divide-[#F4D096]/10">
              {(
                [
                  { key: 'accessory', z: 'Z-06', label: 'Headband & Wristband', state: accessory === 'pro_band' ? 'Pro Band' : 'Base' },
                  { key: 'racket', z: 'Z-05', label: 'Held Racket Socket', state: racket === 'crimson' ? 'Crimson Carbon' : 'Base Obsidian' },
                  { key: 'shoes', z: 'Z-04', label: 'Footwear Overlay', state: shoes === 'pro' ? 'Obsidian-Gold' : 'Base White/Teal' },
                  { key: 'outfit', z: 'Z-03', label: 'Apparel / Kit Slot', state: outfit === 'pro' ? 'Championship Kit' : 'Base Sea-Teal' },
                  { key: 'base', z: 'Z-02', label: 'Base Athlete Rig (Alex)', state: 'Always shared' },
                  { key: 'shadow', z: 'Z-01', label: 'Ground Contact Shadow', state: 'Procedural' },
                ] as const
              ).map((item) => {
                const isOn = visibleLayers[item.key];
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => toggleLayer(item.key)}
                    className="w-full min-h-[42px] py-2 flex items-center justify-between gap-3 text-left text-xs hover:bg-[#21333B]/50 px-2 rounded transition-colors"
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <span className="font-mono-nums text-[#E8A449] shrink-0">{item.z}</span>
                      <span className={isOn ? 'text-[#FDF3E3] font-medium truncate' : 'text-[#B7C3C5]/50 line-through truncate'}>
                        {item.label}
                      </span>
                    </span>
                    <span className="flex items-center gap-2 shrink-0 text-[#B7C3C5]">
                      <span className="hidden sm:inline">{item.state}</span>
                      {isOn ? (
                        <Eye className="w-3.5 h-3.5 text-[#57C492]" aria-hidden="true" />
                      ) : (
                        <EyeOff className="w-3.5 h-3.5 text-[#B7C3C5]/50" aria-hidden="true" />
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-[#B7C3C5] leading-relaxed pt-1">
              Notice how footwear, headband, outfit, and racket swap independently without regenerating the character. In production, each slot is authored on clean transparent layers over a neutral base body so N rackets and M kits cost N + M assets instead of N x M.
            </p>
          </div>
        </div>
      </div>

      {/* Cross-Location Consistency Strip: Same Equipped Loadout in Home, Workshop & Court */}
      <div className="space-y-3 pt-2">
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
          <h3 className="font-display text-xl font-semibold text-[#FDF3E3]">
            Consistent Appearance Across Locations
          </h3>
          <span className="text-xs text-[#B7C3C5]">
            Your live loadout updates simultaneously in Home, Workshop, and Court
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {(['home', 'workshop_gym', 'court'] as const).map((sceneKey) => {
            const bg = SCENE_BACKDROPS[sceneKey];
            return (
              <div
                key={sceneKey}
                className="bg-[#18252C] border border-[#F4D096]/15 rounded-2xl overflow-hidden"
              >
                <div className="relative aspect-[16/11] w-full overflow-hidden bg-[#0E171C]">
                  <img
                    src={bg.image}
                    alt={bg.label}
                    referrerPolicy="no-referrer"
                    style={{ objectPosition: bg.objectPosition }}
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/15" />
                  <div
                    className="absolute left-1/2 -translate-x-1/2 flex items-end justify-center"
                    style={{
                      bottom: `${bg.athleteBottomPct}%`,
                      height: `${bg.athleteHeightPct + 12}%`,
                    }}
                  >
                    {renderConfiguredAthlete('h-full', `${bg.label} Alex`)}
                  </div>
                </div>
                <div className="px-4 py-3 text-xs">
                  <div className="font-semibold text-[#FDF3E3]">{bg.label}</div>
                  <div className="text-[#B7C3C5] mt-0.5 truncate">{bg.provenance}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Distinct Partner Silhouette Check (Alex vs Partner Sofia) */}
      <div className="bg-[#18252C] border border-[#F4D096]/15 rounded-2xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
          <div>
            <h3 className="font-display text-xl font-semibold text-[#FDF3E3]">
              Partner Silhouette &amp; Doubles Identity Check
            </h3>
            <p className="text-xs text-[#B7C3C5] mt-1">
              Alex (tousled hair, polo &amp; shorts, upright stance) vs Partner Sofia (high ponytail, sleeveless tank &amp; skort, coiled stance, cyan round racket).
            </p>
          </div>
          <span className="text-xs text-[#F4C87A] font-medium">
            Use &ldquo;Silhouette Check&rdquo; above to verify shape-only readability
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Alex */}
          <div className="rounded-xl bg-[#0E171C] border border-[#F4D096]/12 p-4 flex flex-col items-center">
            {renderConfiguredAthlete('h-[210px]', 'Alex')}
            <div className="mt-3 text-center">
              <div className="text-sm font-semibold text-[#FDF3E3]">Alex · Lead Athlete</div>
              <div className="text-xs text-[#B7C3C5] mt-0.5">Teal or Tour Polo · Upright Ready</div>
            </div>
          </div>

          {/* Sofia */}
          <div className="rounded-xl bg-[#0E171C] border border-[#F4D096]/12 p-4 flex flex-col items-center">
            <div className="relative aspect-[512/640] h-[210px]">
              {!silhouetteOnly && (
                <div
                  aria-hidden="true"
                  className="absolute bottom-[3%] left-1/2 -translate-x-1/2 w-[56%] h-[6%] rounded-full bg-black/45 blur-[3px]"
                />
              )}
              <img
                src={style.sprites.partner!}
                alt={`Partner Sofia (${style.shortLabel})`}
                referrerPolicy="no-referrer"
                className={`w-full h-full object-contain transition-[filter] duration-150 ${
                  silhouetteOnly ? 'brightness-0 contrast-200' : ''
                }`}
              />
            </div>
            <div className="mt-3 text-center">
              <div className="text-sm font-semibold text-[#FDF3E3]">Sofia · Doubles Partner</div>
              <div className="text-xs text-[#B7C3C5] mt-0.5">High Ponytail · Coral Tank · Cyan Racket</div>
            </div>
          </div>

          {/* Control Baseline Duo */}
          <div className="rounded-xl bg-[#0E171C] border border-[#F4D096]/12 p-4 flex flex-col items-center justify-between">
            <div className="flex items-end justify-center gap-3 h-[210px]">
              <img
                src={ART_STYLES.control.sprites.base}
                alt="Control Alex"
                referrerPolicy="no-referrer"
                className={`h-[175px] w-auto object-contain pixelated ${
                  silhouetteOnly ? 'brightness-0 contrast-200' : ''
                }`}
              />
              <img
                src={ART_STYLES.control.sprites.partner!}
                alt="Control Sofia"
                referrerPolicy="no-referrer"
                className={`h-[175px] w-auto object-contain pixelated ${
                  silhouetteOnly ? 'brightness-0 contrast-200' : ''
                }`}
              />
            </div>
            <div className="mt-3 text-center">
              <div className="text-sm font-semibold text-[#FDF3E3]">Control · Existing Duo</div>
              <div className="text-xs text-[#B7C3C5] mt-0.5">Near-identical silhouette block</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
