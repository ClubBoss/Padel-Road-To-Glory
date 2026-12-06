import { useState } from 'react';
import { Crosshair, Eye, EyeOff, Layers, RotateCcw } from 'lucide-react';
import {
  assetUrl,
  INDEPENDENT_ASSETS,
  RIG_CANVAS,
  RIG_LAYER_STACK,
  RIG_SOCKETS,
  type FootwearId,
  type OutfitId,
  type RacketId,
} from './rigTypes';

export function ModularPaperDollRig() {
  const [outfit, setOutfit] = useState<OutfitId>('club_teal');
  const [racket, setRacket] = useState<RacketId>('obsidian_teardrop');
  const [footwear, setFootwear] = useState<FootwearId>('club_white_teal');
  const [showWristband, setShowWristband] = useState(true);
  const [showHeadband, setShowHeadband] = useState(false);
  const [showPivots, setShowPivots] = useState(false);
  const [racketAngleOffset, setRacketAngleOffset] = useState(0);
  const [silhouetteOnly, setSilhouetteOnly] = useState(false);

  const [layerVisible, setLayerVisible] = useState<Record<string, boolean>>({
    ground_shadow: true,
    base_body: true,
    footwear: true,
    outfit: true,
    front_arm: true,
    racket: true,
    grip_fingers: true,
    accessories: true,
  });

  const toggleLayer = (id: string) =>
    setLayerVisible((prev) => ({ ...prev, [id]: !prev[id] }));

  const applyPreset = (preset: 'blank' | 'club' | 'pro' | 'hybrid') => {
    setRacketAngleOffset(0);
    if (preset === 'blank') {
      setOutfit('none');
      setRacket('none');
      setFootwear('none');
      setShowWristband(false);
      setShowHeadband(false);
    } else if (preset === 'club') {
      setOutfit('club_teal');
      setRacket('obsidian_teardrop');
      setFootwear('club_white_teal');
      setShowWristband(true);
      setShowHeadband(false);
    } else if (preset === 'pro') {
      setOutfit('pro_terracotta');
      setRacket('crimson_diamond');
      setFootwear('pro_obsidian_gold');
      setShowWristband(true);
      setShowHeadband(true);
    } else {
      // Hybrid mix proves true N + M + K independence!
      setOutfit('club_teal');
      setRacket('crimson_diamond');
      setFootwear('pro_obsidian_gold');
      setShowWristband(true);
      setShowHeadband(true);
    }
  };

  const pctX = (px: number) => `${(px / RIG_CANVAS.width) * 100}%`;
  const pctY = (px: number) => `${(px / RIG_CANVAS.height) * 100}%`;
  const silClass = silhouetteOnly ? 'brightness-0 contrast-200' : '';

  const torso = RIG_SOCKETS.torso_hip;
  const hand = RIG_SOCKETS.right_hand_grip;
  const wrist = RIG_SOCKETS.right_wrist;
  const forehead = RIG_SOCKETS.forehead_band;

  return (
    <div className="space-y-7">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[#F4D096]/15">
        <div className="max-w-3xl">
          <p className="text-xs text-[#F4C87A] font-medium">
            Direction B · Clean Independent Layer Rig · Zero Flattened-Sprite Cropping
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#FDF3E3] tracking-tight mt-1">
            Modular Paper-Doll Appearance Prototype
          </h2>
          <p className="text-sm text-[#B7C3C5] mt-1.5 leading-relaxed">
            Every garment, padel racket, shoe pair, and accessory below is authored as its own independent transparent PNG and attached via canonical sockets over a neutral empty-hand base body rig.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowPivots((v) => !v)}
            className={`min-h-[42px] px-3.5 text-xs font-semibold rounded-lg border inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
              showPivots
                ? 'bg-[#E8A449] text-[#111B21] border-[#E8A449]'
                : 'bg-[#18252C] text-[#FDF3E3] border-[#F4D096]/20 hover:border-[#E8A449]/60'
            }`}
          >
            <Crosshair className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{showPivots ? 'Hide Rig Sockets' : 'Show Rig Sockets'}</span>
          </button>

          <button
            type="button"
            onClick={() => setSilhouetteOnly((v) => !v)}
            className={`min-h-[42px] px-3.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
              silhouetteOnly
                ? 'bg-[#FDF3E3] text-[#111B21] border-[#FDF3E3]'
                : 'bg-[#18252C] text-[#FDF3E3] border-[#F4D096]/20 hover:border-[#E8A449]/60'
            }`}
          >
            {silhouetteOnly ? 'Full Color' : 'Silhouette Check'}
          </button>
        </div>
      </div>

      {/* Main 2-Column Live Paper-Doll Stage & Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Live Socket-Composited 512x640 Stage */}
        <div className="lg:col-span-6 bg-[#18252C] border border-[#F4D096]/15 rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-[#FDF3E3]">
              Live 8-Layer Socket Compositor (512×640 Canvas)
            </span>
            <span className="font-mono-nums text-[#B7C3C5]">
              Ground Pivot: ({RIG_CANVAS.groundPivotX}, {RIG_CANVAS.groundPivotY})
            </span>
          </div>

          <div className="relative rounded-xl overflow-hidden border border-[#F4D096]/12 bg-[radial-gradient(circle_at_50%_35%,#243841_0%,#0E171C_76%)] flex items-center justify-center py-5 px-4">
            {/* Canonical 512x640 Aspect-Locked Coordinate Space */}
            <div className="relative aspect-[512/640] h-[360px] sm:h-[420px] select-none">
              {/* Z-01: Procedural Ground Shadow */}
              {layerVisible.ground_shadow && !silhouetteOnly && (
                <div
                  aria-hidden="true"
                  className="absolute left-1/2 -translate-x-1/2 rounded-full bg-black/50 blur-[3px]"
                  style={{
                    bottom: `${((RIG_CANVAS.height - RIG_CANVAS.groundPivotY) / RIG_CANVAS.height) * 100 - 1.5}%`,
                    width: '48%',
                    height: '5.5%',
                    zIndex: 1,
                  }}
                />
              )}

              {/* Z-02: Clean Empty-Hand Base Body */}
              {layerVisible.base_body && (
                <img
                  src={assetUrl(INDEPENDENT_ASSETS.baseBody)}
                  alt="Base Body Rig (Neutral Undersuit, Empty Hand)"
                  referrerPolicy="no-referrer"
                  className={`absolute inset-0 w-full h-full object-contain ${silClass}`}
                  style={{ zIndex: 2 }}
                />
              )}

              {/* Z-03: Footwear Layer */}
              {layerVisible.footwear && footwear !== 'none' && (
                <img
                  src={assetUrl(INDEPENDENT_ASSETS.footwearRig[footwear])}
                  alt={`Footwear layer (${footwear})`}
                  referrerPolicy="no-referrer"
                  className={`absolute object-contain pointer-events-none ${silClass}`}
                  style={{
                    zIndex: 3,
                    left: pctX(RIG_SOCKETS.feet_pair.x - RIG_SOCKETS.feet_pair.width * RIG_SOCKETS.feet_pair.anchorX),
                    top: pctY(RIG_SOCKETS.feet_pair.y - RIG_SOCKETS.feet_pair.height * RIG_SOCKETS.feet_pair.anchorY),
                    width: pctX(RIG_SOCKETS.feet_pair.width),
                    height: pctY(RIG_SOCKETS.feet_pair.height),
                  }}
                />
              )}

              {/* Z-04: Independent Hollow Outfit Mounted to Torso Socket */}
              {layerVisible.outfit && outfit !== 'none' && (
                <img
                  src={assetUrl(INDEPENDENT_ASSETS.outfits[outfit])}
                  alt={`Independent outfit (${outfit})`}
                  referrerPolicy="no-referrer"
                  className={`absolute object-contain pointer-events-none ${silClass}`}
                  style={{
                    zIndex: 4,
                    left: pctX(torso.x - torso.width * torso.anchorX),
                    top: pctY(torso.y - torso.height * torso.anchorY),
                    width: pctX(torso.width),
                    height: pctY(torso.height),
                  }}
                />
              )}

              {/* Z-05: Base Body Foreground Right Arm (Overlaps Swapped Polo Naturally!) */}
              {layerVisible.front_arm && (
                <img
                  src={assetUrl(INDEPENDENT_ASSETS.frontArm)}
                  alt="Foreground right arm mask"
                  referrerPolicy="no-referrer"
                  className={`absolute inset-0 w-full h-full object-contain pointer-events-none ${silClass}`}
                  style={{ zIndex: 5 }}
                />
              )}

              {/* Z-06: Independent Padel Racket Mounted to Right-Hand Grip Pivot */}
              {layerVisible.racket && racket !== 'none' && (
                <img
                  src={assetUrl(INDEPENDENT_ASSETS.rackets[racket])}
                  alt={`Independent padel racket (${racket})`}
                  referrerPolicy="no-referrer"
                  className={`absolute object-contain pointer-events-none transition-transform duration-150 ${silClass}`}
                  style={{
                    zIndex: 6,
                    left: pctX(hand.x - hand.width * hand.anchorX),
                    top: pctY(hand.y - hand.height * hand.anchorY),
                    width: pctX(hand.width),
                    height: pctY(hand.height),
                    transformOrigin: `${hand.anchorX * 100}% ${hand.anchorY * 100}%`,
                    transform: `rotate(${hand.rotationDeg + racketAngleOffset}deg)`,
                  }}
                />
              )}

              {/* Z-07: Hand Fingers Closing Physically OVER the Racket Handle */}
              {layerVisible.grip_fingers && (
                <img
                  src={assetUrl(INDEPENDENT_ASSETS.gripFingers)}
                  alt="Grip fingers overlay"
                  referrerPolicy="no-referrer"
                  className={`absolute inset-0 w-full h-full object-contain pointer-events-none ${silClass}`}
                  style={{ zIndex: 7 }}
                />
              )}

              {/* Z-08: Independent Wristband & Headband Sockets */}
              {layerVisible.accessories && showWristband && (
                <img
                  src={assetUrl(INDEPENDENT_ASSETS.accessories.wristband)}
                  alt="Amber club wristband"
                  referrerPolicy="no-referrer"
                  className={`absolute object-contain pointer-events-none ${silClass}`}
                  style={{
                    zIndex: 8,
                    left: pctX(wrist.x - wrist.width * wrist.anchorX),
                    top: pctY(wrist.y - wrist.height * wrist.anchorY),
                    width: pctX(wrist.width),
                    height: pctY(wrist.height),
                    transform: `rotate(${wrist.rotationDeg}deg)`,
                  }}
                />
              )}

              {layerVisible.accessories && showHeadband && (
                <img
                  src={assetUrl(INDEPENDENT_ASSETS.accessories.headband)}
                  alt="Coral-gold tour headband"
                  referrerPolicy="no-referrer"
                  className={`absolute object-contain pointer-events-none ${silClass}`}
                  style={{
                    zIndex: 8,
                    left: pctX(forehead.x - forehead.width * forehead.anchorX),
                    top: pctY(forehead.y - forehead.height * forehead.anchorY),
                    width: pctX(forehead.width),
                    height: pctY(forehead.height),
                    transform: `rotate(${forehead.rotationDeg}deg)`,
                  }}
                />
              )}

              {/* Live Socket & Pivot Crosshair Overlay */}
              {showPivots && (
                <svg
                  viewBox="0 0 512 640"
                  className="absolute inset-0 w-full h-full pointer-events-none"
                  style={{ zIndex: 20 }}
                  aria-hidden="true"
                >
                  {/* Ground baseline */}
                  <line
                    x1="44"
                    y1={RIG_CANVAS.groundPivotY}
                    x2="468"
                    y2={RIG_CANVAS.groundPivotY}
                    stroke="#57C492"
                    strokeWidth="2"
                    strokeDasharray="6 4"
                  />
                  {[
                    {
                      x: forehead.x,
                      y: forehead.y,
                      lx: 332,
                      ly: 62,
                      lbl: `HEADBAND (${forehead.x},${forehead.y})`,
                      col: '#E37A74',
                      align: 'start' as const,
                    },
                    {
                      x: torso.x,
                      y: torso.y,
                      lx: 162,
                      ly: 210,
                      lbl: `TORSO (${torso.x},${torso.y})`,
                      col: '#7AB8EC',
                      align: 'end' as const,
                    },
                    {
                      x: wrist.x,
                      y: wrist.y,
                      lx: 158,
                      ly: 334,
                      lbl: `WRIST (${wrist.x},${wrist.y})`,
                      col: '#F4C87A',
                      align: 'end' as const,
                    },
                    {
                      x: hand.x,
                      y: hand.y,
                      lx: 334,
                      ly: 372,
                      lbl: `GRIP (${hand.x},${hand.y})`,
                      col: '#E8A449',
                      align: 'start' as const,
                    },
                    {
                      x: RIG_CANVAS.groundPivotX,
                      y: RIG_CANVAS.groundPivotY,
                      lx: 326,
                      ly: 598,
                      lbl: `GROUND (${RIG_CANVAS.groundPivotX},${RIG_CANVAS.groundPivotY})`,
                      col: '#57C492',
                      align: 'start' as const,
                    },
                  ].map((pt) => {
                    const boxW = pt.lbl.length * 7.6 + 14;
                    const boxX = pt.align === 'start' ? pt.lx : pt.lx - boxW;
                    const textX = pt.align === 'start' ? pt.lx + 7 : pt.lx - 7;
                    return (
                      <g key={pt.lbl}>
                        <line
                          x1={pt.x}
                          y1={pt.y}
                          x2={pt.lx}
                          y2={pt.ly}
                          stroke={pt.col}
                          strokeWidth="1.5"
                          strokeOpacity="0.85"
                        />
                        <circle cx={pt.x} cy={pt.y} r="6.5" fill="none" stroke={pt.col} strokeWidth="2.2" />
                        <line x1={pt.x - 10} y1={pt.y} x2={pt.x + 10} y2={pt.y} stroke={pt.col} strokeWidth="1.4" />
                        <line x1={pt.x} y1={pt.y - 10} x2={pt.x} y2={pt.y + 10} stroke={pt.col} strokeWidth="1.4" />
                        <rect
                          x={boxX}
                          y={pt.ly - 13}
                          width={boxW}
                          height={22}
                          rx={5}
                          fill="#0B1217"
                          fillOpacity="0.88"
                          stroke={pt.col}
                          strokeWidth="1"
                        />
                        <text
                          x={textX}
                          y={pt.ly + 2}
                          textAnchor={pt.align}
                          fill={pt.col}
                          fontSize="11.5"
                          fontWeight="700"
                          fontFamily="monospace"
                        >
                          {pt.lbl}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              )}
            </div>
          </div>

          {/* Preset Loadout Buttons + Live Racket Pivot Test Slider */}
          <div className="space-y-3 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { id: 'blank', label: 'Base Body Only' },
                  { id: 'club', label: 'Club Starter' },
                  { id: 'pro', label: 'Championship Pro' },
                  { id: 'hybrid', label: 'Mix & Match' },
                ] as const
              ).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => applyPreset(p.id)}
                  className="min-h-[38px] px-3 text-xs font-semibold rounded-lg bg-[#0E171C] border border-[#F4D096]/18 text-[#FDF3E3] hover:border-[#E8A449] transition-colors whitespace-nowrap shrink-0"
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between gap-3 bg-[#0E171C] border border-[#F4D096]/12 rounded-xl px-3.5 py-2.5 text-xs">
              <label htmlFor="racket-pivot-slider" className="text-[#B7C3C5] whitespace-nowrap">
                Test Hand Grip Pivot:
              </label>
              <input
                id="racket-pivot-slider"
                type="range"
                min={-35}
                max={45}
                value={racketAngleOffset}
                onChange={(e) => setRacketAngleOffset(Number(e.target.value))}
                className="flex-1 accent-[#E8A449]"
              />
              <span className="font-mono-nums text-[#F4C87A] w-12 text-right">
                {racketAngleOffset >= 0 ? `+${racketAngleOffset}°` : `${racketAngleOffset}°`}
              </span>
              {racketAngleOffset !== 0 && (
                <button
                  type="button"
                  onClick={() => setRacketAngleOffset(0)}
                  aria-label="Reset racket angle"
                  className="text-[#B7C3C5] hover:text-[#FDF3E3]"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Right: Independent Slot Controls + 8-Layer Visibility Stack */}
        <div className="lg:col-span-6 space-y-5">
          <div className="bg-[#18252C] border border-[#F4D096]/15 rounded-2xl p-5 space-y-4">
            <h3 className="text-sm font-semibold text-[#FDF3E3]">
              Interchangeable Appearance Slots
            </h3>

            {/* 1. Rackets */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs text-[#B7C3C5]">
                <span>01. Padel Racket (Hand Grip Socket)</span>
                <span>2 independent rackets + empty hand</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'obsidian_teardrop', label: 'Obsidian Teardrop' },
                    { id: 'crimson_diamond', label: 'Crimson Diamond' },
                    { id: 'none', label: 'Empty Hand' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setRacket(item.id)}
                    className={`min-h-[42px] px-2.5 py-2 rounded-lg text-xs font-semibold border transition-colors ${
                      racket === item.id
                        ? 'bg-[#21333B] border-[#E8A449] text-[#F4C87A]'
                        : 'bg-[#0E171C] border-[#F4D096]/12 text-[#B7C3C5] hover:text-[#FDF3E3]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* 2. Outfits */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs text-[#B7C3C5]">
                <span>02. Apparel / Kit (Torso Socket)</span>
                <span>2 hollow garments + base undersuit</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'club_teal', label: 'Club Teal Polo' },
                    { id: 'pro_terracotta', label: 'Tour Terracotta' },
                    { id: 'none', label: 'Base Undersuit' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setOutfit(item.id)}
                    className={`min-h-[42px] px-2.5 py-2 rounded-lg text-xs font-semibold border transition-colors ${
                      outfit === item.id
                        ? 'bg-[#21333B] border-[#E8A449] text-[#F4C87A]'
                        : 'bg-[#0E171C] border-[#F4D096]/12 text-[#B7C3C5] hover:text-[#FDF3E3]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* 3. Footwear */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs text-[#B7C3C5]">
                <span>03. Footwear (Ankle Sockets)</span>
                <span>2 shoe tiers + bare socks</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'club_white_teal', label: 'Club White/Teal' },
                    { id: 'pro_obsidian_gold', label: 'Pro Obsidian/Gold' },
                    { id: 'none', label: 'Ankle Socks' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setFootwear(item.id)}
                    className={`min-h-[42px] px-2.5 py-2 rounded-lg text-xs font-semibold border transition-colors ${
                      footwear === item.id
                        ? 'bg-[#21333B] border-[#E8A449] text-[#F4C87A]'
                        : 'bg-[#0E171C] border-[#F4D096]/12 text-[#B7C3C5] hover:text-[#FDF3E3]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* 4. Accessories */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs text-[#B7C3C5]">
                <span>04. Accessories (Wrist &amp; Forehead Sockets)</span>
                <span>Independent toggles</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setShowWristband((v) => !v)}
                  className={`min-h-[42px] px-3 py-2 rounded-lg text-xs font-semibold border transition-colors ${
                    showWristband
                      ? 'bg-[#21333B] border-[#E8A449] text-[#F4C87A]'
                      : 'bg-[#0E171C] border-[#F4D096]/12 text-[#B7C3C5] hover:text-[#FDF3E3]'
                  }`}
                >
                  Amber Wristband: {showWristband ? 'On' : 'Off'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowHeadband((v) => !v)}
                  className={`min-h-[42px] px-3 py-2 rounded-lg text-xs font-semibold border transition-colors ${
                    showHeadband
                      ? 'bg-[#21333B] border-[#E8A449] text-[#F4C87A]'
                      : 'bg-[#0E171C] border-[#F4D096]/12 text-[#B7C3C5] hover:text-[#FDF3E3]'
                  }`}
                >
                  Coral-Gold Headband: {showHeadband ? 'On' : 'Off'}
                </button>
              </div>
            </div>
          </div>

          {/* 8-Layer Draw Order Inspector */}
          <div className="bg-[#18252C] border border-[#F4D096]/15 rounded-2xl p-5 space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#FDF3E3] inline-flex items-center gap-2">
                <Layers className="w-4 h-4 text-[#E8A449]" aria-hidden="true" />
                <span>Canonical 8-Layer Draw Order</span>
              </h3>
              <span className="text-xs font-mono-nums text-[#B7C3C5]">Toggle any layer</span>
            </div>
            <div className="divide-y divide-[#F4D096]/10">
              {[...RIG_LAYER_STACK].reverse().map((layer) => {
                const isOn = layerVisible[layer.id];
                return (
                  <button
                    key={layer.id}
                    type="button"
                    onClick={() => toggleLayer(layer.id)}
                    className="w-full min-h-[38px] py-1.5 px-2 rounded hover:bg-[#21333B]/50 flex items-center justify-between gap-3 text-left text-xs transition-colors"
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <span className="font-mono-nums text-[#E8A449] shrink-0">
                        Z-0{layer.zIndex}
                      </span>
                      <span
                        className={
                          isOn
                            ? 'text-[#FDF3E3] font-medium truncate'
                            : 'text-[#B7C3C5]/45 line-through truncate'
                        }
                      >
                        {layer.label}
                      </span>
                    </span>
                    {isOn ? (
                      <Eye className="w-3.5 h-3.5 text-[#57C492] shrink-0" aria-hidden="true" />
                    ) : (
                      <EyeOff className="w-3.5 h-3.5 text-[#B7C3C5]/45 shrink-0" aria-hidden="true" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Independent Authored Layer Sheet Proof Strip */}
      <div className="space-y-3 pt-2">
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
          <h3 className="font-display text-xl font-semibold text-[#FDF3E3]">
            Clean Independent Source Layers (Authored Separately)
          </h3>
          <span className="text-xs text-[#B7C3C5]">
            Included as individual transparent PNGs inside the exported Art Lab II bundle
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
          {[
            { label: 'Base Body', sub: 'Empty hand', src: INDEPENDENT_ASSETS.baseBody },
            { label: 'Club Polo', sub: 'Hollow kit', src: INDEPENDENT_ASSETS.outfits.club_teal },
            { label: 'Pro Tour Kit', sub: 'Hollow kit', src: INDEPENDENT_ASSETS.outfits.pro_terracotta },
            { label: 'Obsidian Racket', sub: 'Teardrop', src: INDEPENDENT_ASSETS.rackets.obsidian_teardrop },
            { label: 'Crimson Racket', sub: 'Diamond', src: INDEPENDENT_ASSETS.rackets.crimson_diamond },
            { label: 'Club Shoes', sub: 'White/Teal', src: INDEPENDENT_ASSETS.footwearCatalog.club_white_teal },
            { label: 'Pro Shoes', sub: 'Obsidian/Gold', src: INDEPENDENT_ASSETS.footwearCatalog.pro_obsidian_gold },
            { label: 'Headband', sub: 'Tour band', src: INDEPENDENT_ASSETS.accessories.headband },
          ].map((tile) => (
            <div
              key={tile.label}
              className="bg-[#18252C] border border-[#F4D096]/15 rounded-xl p-2.5 flex flex-col items-center text-center"
            >
              <div className="w-full aspect-square rounded-lg bg-[#0E171C] flex items-center justify-center p-2">
                <img
                  src={assetUrl(tile.src)}
                  alt={tile.label}
                  referrerPolicy="no-referrer"
                  className="max-w-full max-h-full object-contain"
                />
              </div>
              <div className="mt-2 text-[11px] font-semibold text-[#FDF3E3] leading-tight">
                {tile.label}
              </div>
              <div className="text-[10px] text-[#B7C3C5]">{tile.sub}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
