"use strict";
(() => {
  // src/lab/artAnimation/easing.ts
  var clamp01 = (t) => t < 0 ? 0 : t > 1 ? 1 : t;
  var lerp = (a, b, t) => a + (b - a) * t;
  var easeOutCubic = (t) => 1 - Math.pow(1 - clamp01(t), 3);
  var easeInCubic = (t) => Math.pow(clamp01(t), 3);
  var easeInOutSine = (t) => -(Math.cos(Math.PI * clamp01(t)) - 1) / 2;
  var easeOutBack = (t, s = 1.4) => {
    const x = clamp01(t) - 1;
    return 1 + x * x * ((s + 1) * x + s);
  };
  var dampedOscillation = (t, freqHz = 3, decay = 5) => Math.exp(-decay * Math.max(0, t)) * Math.cos(2 * Math.PI * freqHz * Math.max(0, t));
  var segment = (t, a, b) => clamp01((t - a) / (b - a));
  function mulberry32(seed) {
    let a = seed >>> 0;
    return () => {
      a = a + 1831565813 >>> 0;
      let t = a;
      t = Math.imul(t ^ t >>> 15, t | 1);
      t ^= t + Math.imul(t ^ t >>> 7, t | 61);
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  // src/lab/artAnimation/motion.ts
  var IDENTITY_POSE = { dx: 0, dy: 0, rot: 0, scaleX: 1, scaleY: 1, shadow: 1 };
  var CONTACT_AT = {
    forehand: 0.46,
    backhand: 0.46,
    serve: 0.5,
    volley: 0.38,
    lob: 0.5,
    bandeja: 0.48,
    smash: 0.52,
    glass_recover: 0.5
  };
  var PROFILES = {
    forehand: { load: 3, lean: 0.07, wind: -0.05, jump: 0, stretch: 0.02, lunge: 3 },
    backhand: { load: 3, lean: -0.07, wind: 0.05, jump: 0, stretch: 0.02, lunge: 3 },
    serve: { load: 2, lean: 0.03, wind: -0.03, jump: 4, stretch: 0.05, lunge: 1 },
    volley: { load: 2, lean: 0.04, wind: -0.02, jump: 0, stretch: 0.01, lunge: 2 },
    lob: { load: 4, lean: -0.05, wind: -0.04, jump: 1, stretch: 0.03, lunge: 0 },
    bandeja: { load: 2, lean: 0.06, wind: -0.05, jump: 3, stretch: 0.04, lunge: 1 },
    smash: { load: 3, lean: 0.1, wind: -0.07, jump: 9, stretch: 0.07, lunge: 2 },
    glass_recover: { load: 5, lean: -0.1, wind: 0.04, jump: 0, stretch: 0, lunge: 4 }
  };
  function strokePose(kind, t, side = 1) {
    const p = PROFILES[kind];
    const c = CONTACT_AT[kind];
    const u = clamp01(t);
    const load2 = easeInOutSine(segment(u, 0, c * 0.7)) * (1 - segment(u, c * 0.7, c));
    const strike = easeInCubic(segment(u, c * 0.55, c));
    const follow = easeOutCubic(segment(u, c, c + 0.3));
    const recover = easeInOutSine(segment(u, c + 0.3, 1));
    const lean = p.lean * side * (strike * (1 - follow * 0.4) * (1 - recover));
    const rot = lean + p.wind * side * load2;
    const air = Math.sin(Math.PI * segment(u, c - 0.18, c + 0.22));
    const dy = p.load * load2 - p.jump * Math.max(0, air);
    const stretch = p.stretch * Math.max(0, air) * (1 - recover);
    return {
      dx: p.lunge * side * strike * (1 - recover),
      dy,
      rot,
      scaleX: 1 - stretch * 0.5 + 0.015 * load2,
      scaleY: 1 + stretch - 0.02 * load2,
      shadow: 1 - Math.min(0.35, Math.max(0, p.jump * Math.max(0, air)) / 26)
    };
  }
  function hitStopMs(kind, opts = {}) {
    if (opts.reduced) return 0;
    if (kind === "smash") return opts.decisive ? 70 : 45;
    if (opts.decisive) return 40;
    return 0;
  }
  function runCycle(stridePhase, speed) {
    const s = clamp01(speed);
    const ph = stridePhase * Math.PI * 2;
    const bounce = Math.abs(Math.sin(ph));
    return {
      dx: 0,
      dy: -bounce * 3.2 * s,
      rot: Math.sin(ph) * 0.035 * s,
      scaleX: 1 + (1 - bounce) * 0.015 * s,
      scaleY: 1 - (1 - bounce) * 0.02 * s,
      shadow: 1 - bounce * 0.12 * s
    };
  }
  function idleBreath(time, seed = 0) {
    const ph = time * 1.7 + seed * 2.1;
    return { dx: Math.sin(ph * 0.5) * 0.4, dy: Math.sin(ph) * 0.6, rot: Math.sin(ph * 0.5) * 8e-3, scaleX: 1, scaleY: 1 + Math.sin(ph) * 6e-3, shadow: 1 };
  }
  function composePose(...layers) {
    return layers.reduce((a, b) => ({
      dx: a.dx + b.dx,
      dy: a.dy + b.dy,
      rot: a.rot + b.rot,
      scaleX: a.scaleX * b.scaleX,
      scaleY: a.scaleY * b.scaleY,
      shadow: a.shadow * b.shadow
    }), IDENTITY_POSE);
  }
  function frameFor(opts) {
    if (opts.celebrate) return "celebrate";
    if (opts.stroke && opts.strokeT !== void 0 && opts.strokeT > 0.12 && opts.strokeT < 0.9) {
      return opts.stroke === "backhand" || opts.stroke === "glass_recover" ? "backhand" : "forehand";
    }
    if (opts.moving) return opts.stridePhase % 1 < 0.5 ? "runA" : "runB";
    return "ready";
  }

  // src/lab/artAnimation/closure.ts
  var BASE = {
    winner_floor: { flight: 0.55, settle: 0.7, reaction: 1.4, push: 0.2, slow: 0.8 },
    winner_glass: { flight: 0.75, settle: 0.7, reaction: 1.4, push: 0.3, slow: 0.72 },
    smash_winner: { flight: 0.4, settle: 0.8, reaction: 1.5, push: 0.45, slow: 0.6 },
    error_net: { flight: 0.35, settle: 0.5, reaction: 0.9, push: 0, slow: 0.9 },
    error_out: { flight: 0.6, settle: 0.45, reaction: 0.9, push: 0, slow: 0.9 },
    double_bounce: { flight: 0.5, settle: 0.6, reaction: 1, push: 0.1, slow: 0.85 }
  };
  function planClosure(ending, opts = {}) {
    const b = BASE[ending];
    const hold = (opts.hitStopMs ?? 0) / 1e3;
    const mp = opts.matchPoint ? 1.35 : 1;
    const t0 = hold;
    const flightEnd = t0 + b.flight;
    const settleEnd = flightEnd + b.settle;
    const reactEnd = settleEnd + b.reaction * mp;
    const scoreAt = settleEnd + 0.12;
    const resetEnd = Math.max(reactEnd, scoreAt + 0.6) + 0.35;
    return {
      ending,
      beats: [
        { id: "contact_hold", start: 0, end: t0 },
        { id: "flight", start: t0, end: flightEnd },
        { id: "settle", start: flightEnd, end: settleEnd },
        { id: "reaction", start: settleEnd - 0.2, end: reactEnd },
        { id: "score", start: scoreAt, end: scoreAt + 0.6 },
        { id: "reset", start: reactEnd, end: resetEnd }
      ],
      total: resetEnd,
      scoreAt,
      cameraPush: opts.reduced ? 0 : b.push,
      slowMin: opts.reduced ? 1 : b.slow
    };
  }
  function timeScaleAt(plan, t) {
    const f = plan.beats.find((x) => x.id === "flight");
    if (t < f.start || t > f.end + 0.25) return 1;
    const u = segment(t, f.start, f.end + 0.25);
    const dip = Math.sin(Math.PI * u);
    return lerp(1, plan.slowMin, dip);
  }
  function cameraPushAt(plan, t) {
    const react = plan.beats.find((x) => x.id === "reaction");
    const up = easeOutCubic(segment(t, 0, plan.beats[2].end));
    const down = 1 - easeOutCubic(segment(t, react.end - 0.5, plan.total));
    return plan.cameraPush * up * down;
  }
  function ballSettle(sinceLanding, speed, drop = 22, restitution = 0.56, gravity = 520) {
    let apex = drop;
    let t = sinceLanding;
    let travelled = 0;
    let vx = speed;
    for (let n = 0; n < 6; n++) {
      const air = 2 * Math.sqrt(2 * apex / gravity);
      if (apex < 0.8) break;
      if (t < air) {
        const u = t / air;
        const h = 4 * apex * u * (1 - u);
        const sq = u < 0.08 || u > 0.92 ? 0.82 : 1;
        return { roll: travelled + vx * t, height: h, squash: sq, dead: false, bounces: n };
      }
      t -= air;
      travelled += vx * air;
      vx *= 0.82;
      apex *= restitution * restitution;
    }
    const decel = 90;
    const stopT = vx / decel;
    const tt = Math.min(t, stopT);
    const roll = travelled + vx * tt - 0.5 * decel * tt * tt;
    return { roll, height: 0, squash: 1, dead: t >= stopT, bounces: 6 };
  }

  // src/lab/artAnimation/reactions.ts
  function pickWinnerReaction(t, opts = {}) {
    const big = !!opts.bigPoint;
    switch (t) {
      case "fiery":
        return { kind: "win_roar", frame: "celebrate", duration: big ? 1.6 : 1.1, delay: 0, emote: big ? "spark" : void 0 };
      case "playful":
        return { kind: "win_hop", frame: "celebrate", duration: 1, delay: 0, emote: "star" };
      case "stoic":
        return { kind: "win_nod", frame: "ready", duration: 0.8, delay: 0.1 };
      default:
        return { kind: "win_fist", frame: "celebrate", duration: big ? 1.3 : 0.9, delay: 0 };
    }
  }
  function pickLoserReaction(t, cause) {
    if (cause === "outplayed") return { kind: "acknowledge", frame: "ready", duration: 0.8, delay: 0.25 };
    if (t === "fiery") return { kind: "lose_racket", frame: "ready", duration: 1, delay: 0.15, emote: "sweat" };
    if (t === "stoic") return { kind: "lose_shake", frame: "ready", duration: 0.7, delay: 0.3 };
    return { kind: "lose_hips", frame: "ready", duration: 1, delay: 0.25, emote: "dots" };
  }
  function reactionPose(kind, s, duration2) {
    const u = clamp01(s / duration2);
    switch (kind) {
      case "win_fist": {
        const pump = Math.sin(Math.PI * segment(u, 0.05, 0.45));
        const rock = dampedOscillation(segment(u, 0.45, 1), 2, 3) * 0.02;
        return { dx: 0, dy: -2.5 * pump, rot: rock, scaleX: 1 - 0.02 * pump, scaleY: 1 + 0.045 * pump, shadow: 1 - 0.1 * pump };
      }
      case "win_roar": {
        const crouch = Math.sin(Math.PI * segment(u, 0, 0.18)) * 3.5;
        const leap = Math.sin(Math.PI * segment(u, 0.18, 0.5));
        const hold = 1 - easeInOutSine(segment(u, 0.6, 1));
        return { dx: 0, dy: crouch - 13 * leap, rot: -0.04 * leap * hold, scaleX: 1 + 0.05 * (crouch / 3.5) - 0.04 * leap, scaleY: 1 - 0.07 * (crouch / 3.5) + 0.07 * leap, shadow: 1 - 0.3 * leap };
      }
      case "win_hop": {
        const h1 = Math.abs(Math.sin(Math.PI * 2 * segment(u, 0, 0.6))) * (1 - segment(u, 0.4, 0.6));
        return { dx: Math.sin(u * 6) * 1.2, dy: -7 * h1, rot: Math.sin(u * Math.PI * 4) * 0.05 * (1 - u), scaleX: 1, scaleY: 1 + 0.04 * h1, shadow: 1 - 0.22 * h1 };
      }
      case "win_nod": {
        const n = Math.sin(Math.PI * segment(u, 0.1, 0.5));
        return { ...IDENTITY_POSE, dy: 1.2 * n, rot: 0.025 * n };
      }
      case "lose_shake": {
        const slump = easeOutCubic(segment(u, 0, 0.35)) * (1 - easeInOutSine(segment(u, 0.75, 1)));
        return { dx: Math.sin(u * Math.PI * 7) * 1.4 * slump, dy: 2 * slump, rot: Math.sin(u * Math.PI * 6) * 0.02 * slump, scaleX: 1, scaleY: 1 - 0.02 * slump, shadow: 1 };
      }
      case "lose_hips": {
        const slump = easeOutBack(segment(u, 0, 0.35), 0.8) * (1 - easeInOutSine(segment(u, 0.8, 1)));
        return { dx: 0, dy: 3 * slump, rot: 0.045 * slump, scaleX: 1 + 0.02 * slump, scaleY: 1 - 0.045 * slump, shadow: 1 };
      }
      case "lose_racket": {
        const look = easeOutCubic(segment(u, 0, 0.3)) * (1 - easeInOutSine(segment(u, 0.75, 1)));
        return { dx: -1.5 * look, dy: 2.2 * look, rot: -0.06 * look, scaleX: 1, scaleY: 1 - 0.03 * look, shadow: 1 };
      }
      case "acknowledge": {
        const n = Math.sin(Math.PI * segment(u, 0.05, 0.6));
        return { ...IDENTITY_POSE, dy: 1.6 * n, rot: 0.03 * n };
      }
      case "partner_cheer": {
        const h = Math.sin(Math.PI * segment(u, 0, 0.5));
        return { dx: 0, dy: -4 * h, rot: 0, scaleX: 1, scaleY: 1 + 0.03 * h, shadow: 1 - 0.1 * h };
      }
    }
  }

  // src/lab/artAnimation/spectacle.ts
  var RALLY_BUDGET = 2;
  var COOLDOWN_S = 1.2;
  function selectEffect(c) {
    if (c.reduced) return null;
    if (c.budget.rallyCount >= RALLY_BUDGET && !c.decisive) return null;
    if (c.budget.sinceLast < COOLDOWN_S && !c.decisive) return null;
    if (c.matchPoint && c.decisive) return "match_sparks";
    switch (c.kind) {
      case "smash":
        return c.decisive || c.budget.rallyCount === 0 ? "smash_shock" : null;
      case "glass":
        return c.decisive ? "glass_dust" : null;
      case "recovery":
        return "sweat_flick";
      case "deep-lob":
        return c.decisive ? "chalk_puff" : null;
      case "talent":
        return c.decisive ? "sweat_flick" : null;
      default:
        return c.decisive ? "chalk_puff" : null;
    }
  }
  var EFFECTS = {
    chalk_puff: { count: 9, speed: [14, 46], life: [0.35, 0.6], size: [1.5, 3.2], colors: ["#F4F1E6", "#DCD8C8"], gravity: -8, drag: 3.2, kind: "dot", arc: [-Math.PI, 0] },
    glass_dust: { count: 14, speed: [20, 70], life: [0.3, 0.7], size: [1, 2.4], colors: ["#CFF3FF", "#9CEBFF", "#FFFFFF"], gravity: 60, drag: 2.2, kind: "dot", arc: [-Math.PI * 0.9, -Math.PI * 0.1] },
    smash_shock: { count: 10, speed: [60, 130], life: [0.22, 0.38], size: [8, 14], colors: ["#FFE5A3", "#FF873A"], gravity: 0, drag: 5, kind: "streak", arc: [-Math.PI, 0] },
    net_ripple: { count: 4, speed: [0, 0], life: [0.45, 0.6], size: [10, 26], colors: ["#F4F1E6"], gravity: 0, drag: 0, kind: "ring", arc: [0, 0] },
    sweat_flick: { count: 5, speed: [18, 40], life: [0.3, 0.5], size: [1.4, 2.2], colors: ["#CFF3FF"], gravity: 90, drag: 1.5, kind: "dot", arc: [-Math.PI * 0.95, -Math.PI * 0.55] },
    match_sparks: { count: 22, speed: [40, 120], life: [0.6, 1.1], size: [1.2, 2.6], colors: ["#FFE5A3", "#FF873A", "#9CEBFF"], gravity: 80, drag: 1.4, kind: "dot", arc: [-Math.PI, 0] }
  };
  function emit(kind, x, y, seed) {
    const s = EFFECTS[kind];
    const r = mulberry32(seed);
    const out = [];
    for (let i = 0; i < s.count; i++) {
      const a = s.arc[0] + (s.arc[1] - s.arc[0]) * r();
      const sp = s.speed[0] + (s.speed[1] - s.speed[0]) * r();
      const ring = s.kind === "ring";
      out.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: s.life[0] + (s.life[1] - s.life[0]) * r(),
        age: ring ? -i * 0.09 : 0,
        size: s.size[0] + (s.size[1] - s.size[0]) * (ring ? i / s.count : r()),
        kind: s.kind,
        color: s.colors[Math.floor(r() * s.colors.length) % s.colors.length],
        gravity: s.gravity,
        drag: s.drag
      });
    }
    return out;
  }
  function stepParticles(ps, dt) {
    const out = [];
    for (const p of ps) {
      const age = p.age + dt;
      if (age >= p.life) continue;
      const k = Math.exp(-p.drag * dt);
      const vx = p.vx * k, vy = p.vy * k + p.gravity * dt;
      out.push({ ...p, age, x: p.x + vx * dt, y: p.y + vy * dt, vx, vy });
    }
    return out;
  }
  var alphaOf = (p) => p.age < 0 ? 0 : Math.max(0, 1 - p.age / p.life);

  // src/lab/artAnimation/lab.ts
  var BASE2 = "../../assets/hybrid-art/";
  var W = 600;
  var H = 660;
  var FILES = {
    alex: { ready: "alex-rear-ready", runA: "alex-rear-runA", runB: "alex-rear-runB", forehand: "alex-rear-forehand", celebrate: "alex-front-celebrate" },
    mateo: { ready: "mateo-rear-ready", runA: "mateo-rear-runA", runB: "mateo-rear-runB", forehand: "mateo-rear-forehand", backhand: "mateo-rear-backhand", celebrate: "alex-front-celebrate" },
    leo: { ready: "leo-front-ready", runA: "leo-front-runA", forehand: "leo-front-forehand", backhand: "leo-front-backhand" },
    mia: { ready: "mia-front-ready", runA: "mia-front-runA", forehand: "mia-front-forehand" }
  };
  var imgs = /* @__PURE__ */ new Map();
  var court;
  function load(src) {
    return new Promise((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = rej;
      i.src = src;
    });
  }
  async function ready() {
    court = await load(BASE2 + "municipal-court.webp");
    const names = /* @__PURE__ */ new Set();
    Object.values(FILES).forEach((m) => Object.values(m).forEach((n) => n && names.add(n)));
    await Promise.all([...names].map(async (n) => imgs.set(n, await load(BASE2 + n + ".png"))));
  }
  function sprite(who, f) {
    const n = FILES[who][f] ?? FILES[who].ready;
    return imgs.get(n);
  }
  var still = (x, y) => (_ts) => ({ x, y, speed: 0 });
  var move = (x0, y0, x1, y1, a, b) => (ts) => {
    const u = Math.min(1, Math.max(0, (ts - a) / (b - a)));
    const e = easeInOutSine(u);
    return { x: lerp(x0, x1, e), y: lerp(y0, y1, e), speed: u > 0 && u < 1 ? 1 : 0 };
  };
  function flight(p0, p1, a, b, lift = 0) {
    return (ts) => {
      const u = (ts - a) / (b - a);
      return { x: lerp(p0[0], p1[0], u), y: lerp(p0[1], p1[1], u), z: lerp(p0[2], p1[2], u) + 4 * lift * u * (1 - u) };
    };
  }
  var SMASH = {
    id: "smash",
    title: "Smash winner \u2192 natural closure",
    ending: "smash_winner",
    contact: 1.07,
    decisiveKind: "smash",
    winner: "alex",
    loser: "leo",
    cause: "outplayed",
    score: ["15", "0"],
    actors: [
      { id: "alex", who: "alex", near: true, temperament: "fiery", pos: (ts) => move(300, 548, 312, 520, 0, 0.8)(ts), strokes: [{ kind: "smash", t0: 0.78, len: 0.6, side: 1 }] },
      { id: "leo", who: "leo", near: false, temperament: "composed", pos: (ts) => ts < 1.1 ? still(300, 232)(ts) : move(300, 232, 232, 262, 1.1, 1.55)(ts), strokes: [{ kind: "forehand", t0: 1.5, len: 0.55, side: -1 }] }
    ],
    ball(ts) {
      if (ts < 0) return null;
      if (ts <= 1.07) return flight([300, 236, 40], [312, 478, 118], 0, 1.07, 150)(ts);
      if (ts <= 1.47) return flight([312, 478, 118], [214, 268, 0], 1.07, 1.47, -12)(ts);
      const s = ballSettle(ts - 1.47, 150, 30);
      const k = s.roll / 150;
      const y = Math.max(194, 268 - 74 * k * 0.9), x = 214 - 30 * k * 0.9;
      return { x, y, z: s.height };
    },
    land: { t: 1.47, x: 214, y: 268 }
  };
  var GLASS = {
    id: "glass",
    title: "Glass scramble \u2192 net error",
    ending: "error_net",
    contact: 1.62,
    decisiveKind: "recovery",
    winner: "leo",
    loser: "mateo",
    cause: "own_error",
    score: ["0", "15"],
    actors: [
      { id: "mateo", who: "mateo", near: true, temperament: "playful", pos: (ts) => move(380, 540, 262, 558, 0.5, 1.45)(ts), strokes: [{ kind: "glass_recover", t0: 1.3, len: 0.6, side: -1 }] },
      { id: "leo", who: "leo", near: false, temperament: "stoic", pos: still(300, 236), strokes: [] }
    ],
    ball(ts) {
      if (ts < 0) return null;
      if (ts <= 0.5) return flight([310, 250, 50], [452, 585, 70], 0, 0.5, 60)(ts);
      if (ts <= 1.62) return flight([452, 585, 70], [262, 548, 48], 0.5, 1.62, 28)(ts);
      if (ts <= 2.05) return flight([262, 548, 48], [300, 372, 30], 1.62, 2.05, 0)(ts);
      const s = ballSettle(ts - 2.05, 12, 6);
      return { x: 300, y: 374 + Math.min(10, s.roll * 0.4), z: Math.max(0, 28 * Math.exp(-(ts - 2.05) * 9)) * 0 + s.height };
    },
    net: { t: 2.05, x: 300 }
  };
  var GALLERY_T = [
    { who: "alex", t: "composed", x: 120, y: 430 },
    { who: "mateo", t: "fiery", x: 245, y: 430 },
    { who: "leo", t: "playful", x: 360, y: 430 },
    { who: "mia", t: "stoic", x: 480, y: 430 }
  ];
  var GALLERY = {
    id: "reactions",
    title: "Reaction kit (4 temperaments \xD7 win/lose)",
    ending: "winner_floor",
    contact: 0.2,
    decisiveKind: "ordinary",
    winner: "alex",
    loser: "leo",
    cause: "own_error",
    score: ["\u2014", "\u2014"],
    actors: GALLERY_T.map((g, i) => ({ id: g.who, who: g.who, near: i < 2, temperament: g.t, pos: still(g.x, g.y), strokes: [] })),
    ball: () => null
  };
  var SCENARIOS = [SMASH, GLASS, GALLERY];
  function buildWarp(sc, plan, mode, reduced) {
    const stop = mode === "baseline" ? 0 : hitStopMs(sc.decisiveKind === "smash" ? "smash" : "forehand", { decisive: sc.decisiveKind === "smash" || sc.decisiveKind === "glass", reduced }) / 1e3;
    const dt = 1 / 240, table = [];
    let ts = 0;
    for (let r = 0; r < 14; r += dt) {
      table.push(ts);
      const sinceContact = ts - sc.contact;
      if (mode !== "baseline" && sinceContact >= 0 && sinceContact < stop) {
        ts += 0;
      }
      const scale = mode === "baseline" ? 1 : timeScaleAt(plan, Math.max(0, sinceContact - stop));
      const frozen = mode !== "baseline" && sinceContact >= 0 && table.filter((v) => Math.abs(v - sc.contact) < dt * 0.5).length * dt < stop;
      if (!frozen) ts += dt * scale;
    }
    return (t) => table[Math.min(table.length - 1, Math.max(0, Math.round(t / dt)))];
  }
  var warps = /* @__PURE__ */ new Map();
  function drawActor(ctx, a, ts, sc, plan, o, time, react) {
    const p = a.pos(ts);
    const scale = a.near ? 0.9 : 0.62 + (p.y - 200) / 1400;
    const stroke = a.strokes.find((s) => ts >= s.t0 && ts <= s.t0 + s.len);
    const st = stroke ? (ts - stroke.t0) / stroke.len : void 0;
    let pose = idleBreath(time, a.id.length);
    let frame = "ready";
    const sinceContact = ts - sc.contact;
    const reactStart = plan.beats.find((b) => b.id === "reaction").start;
    const isW = a.id === sc.winner, isL = a.id === sc.loser;
    const reacting = o.mode !== "baseline" && sinceContact >= reactStart && (isW || isL);
    if (reacting) {
      const plan2 = isW ? pickWinnerReaction(a.temperament, { bigPoint: !!sc.matchPoint || sc.decisiveKind === "smash" }) : pickLoserReaction(a.temperament, sc.cause);
      const local = sinceContact - reactStart - plan2.delay;
      if (local >= 0) {
        pose = composePose(pose, reactionPose(plan2.kind, local, plan2.duration));
        frame = plan2.frame === "celebrate" && sprite(a.who, "celebrate") ? "celebrate" : "ready";
      }
      if (isW && local >= 0 && plan2.emote === "spark") {
        react.winner = true;
      }
    } else if (o.mode === "baseline" && isW && sinceContact > 0.9) {
      frame = "ready";
    }
    if (!reacting || frame === "ready") {
      if (stroke && st !== void 0) {
        pose = composePose(pose, strokePose(stroke.kind, o.mode === "baseline" ? Math.min(1, st) : st, stroke.side));
        frame = frameFor({ moving: false, stridePhase: 0, stroke: stroke.kind, strokeT: st });
      } else if (p.speed > 0) {
        const ph = ts * 2.4;
        pose = composePose(pose, runCycle(ph, 0.9));
        frame = frameFor({ moving: true, stridePhase: ph });
      }
    }
    const img = sprite(a.who, frame);
    const w = img.width * scale, h = img.height * scale;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.fillStyle = "rgba(8,16,32,0.34)";
    ctx.beginPath();
    ctx.ellipse(0, 0, w * 0.38 * pose.shadow, 4.5 * scale * pose.shadow, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.translate(pose.dx * scale, pose.dy * scale);
    ctx.rotate(pose.rot);
    ctx.scale(pose.scaleX, pose.scaleY);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, -w / 2, -h, w, h);
    ctx.restore();
    if (reacting && o.mode !== "baseline") {
      const plan2 = isW ? pickWinnerReaction(a.temperament, {}) : pickLoserReaction(a.temperament, sc.cause);
      const local = sinceContact - reactStart - plan2.delay;
      if (local > 0.1 && local < plan2.duration && plan2.emote) drawEmote(ctx, plan2.emote, p.x + w * 0.32, p.y - h - 4, local);
    }
  }
  function drawEmote(ctx, e, x, y, t) {
    const glyph = { star: "\u2605", sweat: "\u{1F4A7}", spark: "\u2726", dots: "\u2026" }[e] ?? "";
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - t * 0.9);
    ctx.font = "bold 15px system-ui";
    ctx.fillStyle = e === "star" || e === "spark" ? "#FFE5A3" : "#CFF3FF";
    ctx.strokeStyle = "rgba(10,20,40,.7)";
    ctx.lineWidth = 3;
    ctx.strokeText(glyph, x, y - t * 14);
    ctx.fillText(glyph, x, y - t * 14);
    ctx.restore();
  }
  function drawParticles(ctx, ps) {
    for (const p of ps) {
      const a = alphaOf(p);
      if (a <= 0) continue;
      ctx.save();
      ctx.globalAlpha = a;
      ctx.strokeStyle = p.color;
      ctx.fillStyle = p.color;
      if (p.kind === "ring") {
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, p.size * (0.4 + 0.6 * (p.age / p.life)) * 1.6, p.size * 0.45 * (0.4 + 0.6 * (p.age / p.life)) * 1.6, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.kind === "streak") {
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 0.09, p.y - p.vy * 0.09);
        ctx.stroke();
      } else ctx.fillRect(Math.round(p.x - p.size / 2), Math.round(p.y - p.size / 2), Math.ceil(p.size), Math.ceil(p.size));
      ctx.restore();
    }
  }
  function render(canvas, scId, tReal, opts = {}) {
    const o = { mode: "lab", reduced: false, seed: 1, debug: false, ...opts };
    const sc = SCENARIOS.find((s) => s.id === scId) ?? SCENARIOS[0];
    const ctx = canvas.getContext("2d");
    canvas.width = W;
    canvas.height = H;
    const baseline = o.mode === "baseline";
    const plan = planClosure(sc.ending, { matchPoint: sc.matchPoint, reduced: o.reduced, hitStopMs: baseline ? 0 : hitStopMs(sc.decisiveKind === "smash" ? "smash" : "forehand", { decisive: true, reduced: o.reduced }) });
    const key = `${sc.id}|${o.mode}|${o.reduced}`;
    if (!warps.has(key)) warps.set(key, buildWarp(sc, plan, o.mode, o.reduced));
    const gallery = sc.id === "reactions";
    const ts = gallery ? 0 : warps.get(key)(tReal);
    const since = ts - sc.contact;
    const push = baseline || gallery ? 0 : cameraPushAt(plan, Math.max(0, since));
    const focus = sc.land ?? sc.net ?? { x: 300, y: 330 };
    ctx.save();
    const z = 1 + 0.12 * push;
    ctx.translate(W / 2, H / 2);
    ctx.scale(z, z);
    ctx.translate(-lerp(W / 2, focus.x, 0.5), -lerp(H / 2, focus.y ?? 330, 0.5));
    ctx.drawImage(court, 0, 0, W, H);
    const react = { winner: false, loser: false };
    const actors = [...sc.actors].sort((a, b) => a.pos(ts).y - b.pos(ts).y);
    const ball = sc.ball(ts);
    const gsc = gallery ? { ...sc, contact: -10 } : sc;
    actors.forEach((a) => {
      if (gallery) {
        const idx = GALLERY_T.findIndex((g) => g.who === a.id);
        const win = idx % 2 === 0;
        const loop = tReal % 3.2;
        const plan2 = win ? pickWinnerReaction(a.temperament, { bigPoint: true }) : pickLoserReaction(a.temperament, "own_error");
        const kind = win ? plan2 : plan2;
        const local = loop - 0.2 - kind.delay;
        const p = a.pos(0);
        const scale = a.near ? 0.9 : 0.72;
        const frame = local >= 0 && kind.frame === "celebrate" && sprite(a.who, "celebrate") ? "celebrate" : "ready";
        const pose = composePose(idleBreath(tReal, idx), local >= 0 ? reactionPose(kind.kind, local, kind.duration) : IDENTITY_POSE);
        const img = sprite(a.who, frame);
        const w = img.width * scale, h = img.height * scale;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.fillStyle = "rgba(8,16,32,.34)";
        ctx.beginPath();
        ctx.ellipse(0, 0, w * 0.38 * pose.shadow, 4 * pose.shadow, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.translate(pose.dx, pose.dy);
        ctx.rotate(pose.rot);
        ctx.scale(pose.scaleX, pose.scaleY);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(img, -w / 2, -h, w, h);
        ctx.restore();
        ctx.fillStyle = "#fff";
        ctx.font = "11px system-ui";
        ctx.textAlign = "center";
        ctx.fillText(`${a.temperament} \xB7 ${win ? "win" : "lose"}`, p.x, p.y + 16);
        ctx.fillText(kind.kind, p.x, p.y + 29);
        if (local > 0.1 && local < kind.duration && kind.emote) drawEmote(ctx, kind.emote, p.x + w * 0.32, p.y - h - 4, local);
      } else drawActor(ctx, a, ts, gsc, plan, o, tReal, react);
    });
    const drawBall = (b, tt) => {
      const sq = sc.land && tt >= sc.land.t && tt < sc.land.t + 0.06 ? 0.7 : 1;
      ctx.fillStyle = "rgba(8,16,32,.35)";
      ctx.beginPath();
      ctx.ellipse(b.x, b.y, 4.6 * Math.max(0.55, 1 - b.z / 260), 2 * Math.max(0.55, 1 - b.z / 260), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#E8F25A";
      ctx.strokeStyle = "rgba(30,40,10,.55)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(b.x, b.y - b.z - 3, 5.6 / Math.sqrt(sq), 5.6 * sq, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    };
    if (ball) {
      for (let i = 5; i >= 1; i--) {
        const tb = sc.ball(ts - i * 0.025);
        if (!tb || ts - i * 0.025 < 0 || since > 0.45 && !baseline && false) continue;
        const fast = ts < (sc.land?.t ?? sc.net?.t ?? 9) + 0.02;
        if (!fast) break;
        ctx.globalAlpha = 0.09 * (6 - i);
        ctx.fillStyle = "#E8F25A";
        ctx.beginPath();
        ctx.arc(tb.x, tb.y - tb.z - 3, 3.2 - i * 0.28, 0, 7);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      drawBall(ball, ts);
    }
    if (!baseline && !gallery) {
      let ps = [];
      const fire = (kind, at, x, y, sd) => {
        if (!kind || ts < at) return;
        const e = emit(kind, x, y, o.seed * 1e3 + sd);
        let live = e, tt = 0;
        const dt = 1 / 60;
        while (tt + dt <= ts - at) {
          live = stepParticles(live, dt);
          tt += dt;
        }
        ps = ps.concat(live);
      };
      const budget = { rallyCount: 0, sinceLast: 9 };
      if (sc.decisiveKind === "smash") fire(selectEffect({ kind: "smash", decisive: true, reduced: o.reduced, budget }), sc.contact, 312, 478 - 118 - 3, 1);
      if (sc.land) fire(selectEffect({ kind: "ordinary", decisive: true, reduced: o.reduced, budget: { rallyCount: 1, sinceLast: 0.5 } }), sc.land.t, sc.land.x, sc.land.y, 2);
      if (sc.net && !o.reduced) fire("net_ripple", sc.net.t, sc.net.x, sc.net.t ? 366 : 366, 3);
      if (sc.decisiveKind === "recovery") fire(selectEffect({ kind: "recovery", decisive: false, reduced: o.reduced, budget }), sc.contact, 262, 548 - 70, 4);
      drawParticles(ctx, ps);
    }
    ctx.restore();
    if (!gallery) {
      const when = baseline ? sc.contact : sc.contact + plan.scoreAt;
      const shown = ts >= when ? sc.score : ["0", "0"];
      ctx.fillStyle = "rgba(10,20,36,.82)";
      ctx.fillRect(10, 10, 112, 40);
      ctx.fillStyle = "#fff";
      ctx.font = "bold 20px system-ui";
      ctx.textAlign = "left";
      ctx.fillText(`${shown[0]} \u2013 ${shown[1]}`, 20, 38);
      if (ts >= when && ts < when + 0.5 && !baseline) {
        ctx.strokeStyle = "#FFE5A3";
        ctx.globalAlpha = 1 - (ts - when) / 0.5;
        ctx.strokeRect(9, 9, 114, 42);
        ctx.globalAlpha = 1;
      }
    }
    ctx.fillStyle = "rgba(10,20,36,.7)";
    ctx.fillRect(0, H - 22, W, 22);
    ctx.fillStyle = "#fff";
    ctx.font = "12px system-ui";
    ctx.textAlign = "left";
    ctx.fillText(`${sc.title} \xB7 ${baseline ? "BASELINE (snap)" : "LAB"}${o.reduced ? " \xB7 reduced motion" : ""} \xB7 t=${tReal.toFixed(2)}s`, 8, H - 7);
    void mulberry32;
    void CONTACT_AT;
  }
  var duration = (scId) => scId === "reactions" ? 6.4 : 5.2;
  window.__lab = { render, ready, duration, scenarios: SCENARIOS.map((s) => s.id) };
  var q = new URLSearchParams(location.search);
  var cv = document.getElementById("c");
  if (cv && !q.has("manual")) {
    ready().then(() => {
      const sel = document.getElementById("sc"), mode = document.getElementById("mode"), red = document.getElementById("red");
      SCENARIOS.forEach((s) => sel.add(new Option(s.title, s.id)));
      sel.value = q.get("s") ?? "smash";
      mode.value = q.get("mode") ?? "lab";
      red.checked = q.get("reduced") === "1";
      let t0 = performance.now();
      [sel, mode, red].forEach((e) => e.addEventListener("change", () => {
        t0 = performance.now();
      }));
      const loop = () => {
        const t = (performance.now() - t0) / 1e3 % (duration(sel.value) + 0.8);
        render(cv, sel.value, Math.min(t, duration(sel.value)), { mode: mode.value, reduced: red.checked });
        requestAnimationFrame(loop);
      };
      loop();
    });
  }
})();
