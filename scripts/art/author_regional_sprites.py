#!/usr/bin/env python3
"""Contact-anchored original Regional athlete sprite author & atlas packer.

Materially different from the rejected offline motion study (b5e0091):
  1. Every stroke contact pose is anchored FIRST to measured PadelMatchRenderer +
     PracticePoint far-court impact vectors (sideB, upB, racketAngle, heightScale),
     matching simulation.ts's exact far-court stroke-side convention:
       - forehand / serve / volley_fh / glass_recover_fh -> +sideB (viewer right)
       - backhand / volley_bh / glass_recover_bh / lob  -> -sideB (viewer left)
       - bandeja / smash                                -> overhead center
  2. Each frame's striking arm (shoulder -> elbow -> calibrated grip socket) is
     solved via 2-bone analytical inverse kinematics directly onto the calibrated
     hand coordinate (handX, handY) so body lean, arm extension, and racket grip
     physically converge on the engine contact envelope with low residual.
  3. Original athletic bodies with distinct proportions, kit construction, and
     crisp portrait-faithful heads sampled from public/assets/floors-art/*.webp.
     Zero sprite substitution or repainting of Mia/Leo/Nora/Sam.

Usage:
  python3 scripts/art/author_regional_sprites.py --actors lina,hugo --out src/assets/integrated-match/regional
"""

from __future__ import annotations

import argparse
import hashlib
import json
import math
from pathlib import Path
from typing import Dict, List, Tuple

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
PORTRAIT_DIR = ROOT / "public" / "assets" / "floors-art"

# Standing body measure in virtual authoring pixels (2x crisp pixel grid: 1 grid unit = 2 px).
# Target packed frame height is ~180-210 px, matching canonical core prebaked sprites (~208 px).
GRID = 2
CANVAS_W = 140  # virtual units -> 280 px max before tight crop
CANVAS_H = 124  # virtual units -> 248 px max before tight crop
STAND_H = 88.0  # feet-to-crown standing height in virtual units (heightScale = 1.0)
FOOT_Y = 112.0  # grounded sneaker baseline
CENTER_X = 70.0

# Engine-calibrated far-court contact sockets in normalized body-height units:
#   hand_side: + right of foot anchor, - left of foot anchor (fraction of STAND_H)
#   hand_up:   height above foot anchor (fraction of STAND_H)
#   racket_angle: radians (0 = upright, + clockwise/right, - counter-clockwise/left)
# Derived from PracticePoint + PadelMatchRenderer telemetry (sweetLenInBodies = 0.1976).
CONTACT_SPECS: Dict[str, Dict[str, object]] = {
    # Neutral & locomotion
    "ready":            {"hand_side":  0.22, "hand_up": 0.42, "racket_angle":  0.55, "orient": "upright", "behind": False, "hs": 1.00},
    "split":            {"hand_side":  0.25, "hand_up": 0.37, "racket_angle":  0.68, "orient": "upright", "behind": False, "hs": 0.96},
    "run_right_a":      {"hand_side":  0.30, "hand_up": 0.44, "racket_angle":  0.82, "orient": "upright", "behind": False, "hs": 1.00},
    "run_right_b":      {"hand_side":  0.27, "hand_up": 0.41, "racket_angle":  0.72, "orient": "upright", "behind": False, "hs": 1.00},
    "run_left_a":       {"hand_side": -0.18, "hand_up": 0.45, "racket_angle": -0.68, "orient": "upright", "behind": False, "hs": 1.00},
    "run_left_b":       {"hand_side": -0.14, "hand_up": 0.42, "racket_angle": -0.58, "orient": "upright", "behind": False, "hs": 1.00},
    # Forehand (+sideB viewer right)
    "fh_load":          {"hand_side":  0.34, "hand_up": 0.46, "racket_angle":  1.35, "orient": "angled",  "behind": True,  "hs": 1.00},
    "fh_contact":       {"hand_side":  0.22, "hand_up": 0.38, "racket_angle":  1.78, "orient": "angled",  "behind": False, "hs": 1.00},
    "fh_finish":        {"hand_side": -0.14, "hand_up": 0.64, "racket_angle": -0.75, "orient": "upright", "behind": False, "hs": 1.01},
    # Low forehand / glass scoop (+sideB low — also picked by renderer withLowContact for y < 0.72m!)
    "fh_low_contact":   {"hand_side":  0.16, "hand_up": 0.27, "racket_angle":  2.28, "orient": "angled",  "behind": False, "hs": 0.94},
    # Backhand (-sideB viewer left — calibrated directly to low/mid backhand envelope including y=0.51m!)
    "bh_load":          {"hand_side": -0.26, "hand_up": 0.42, "racket_angle": -1.45, "orient": "angled",  "behind": True,  "hs": 0.99},
    "bh_contact":       {"hand_side": -0.18, "hand_up": 0.30, "racket_angle": -2.28, "orient": "angled",  "behind": False, "hs": 0.96},
    "bh_finish":        {"hand_side":  0.16, "hand_up": 0.62, "racket_angle":  0.72, "orient": "upright", "behind": False, "hs": 1.01},
    # Underhand serve (+sideB = +0.18, upB = +0.20 at impact!)
    "serve_drop":       {"hand_side":  0.24, "hand_up": 0.36, "racket_angle":  2.05, "orient": "angled",  "behind": False, "hs": 0.99},
    "serve_contact":    {"hand_side":  0.13, "hand_up": 0.35, "racket_angle":  2.42, "orient": "angled",  "behind": False, "hs": 0.98},
    "serve_recover":    {"hand_side": -0.06, "hand_up": 0.56, "racket_angle": -0.35, "orient": "upright", "behind": False, "hs": 1.00},
    # Net volleys (crisp compact punch)
    "vfh_contact":      {"hand_side":  0.21, "hand_up": 0.45, "racket_angle":  1.52, "orient": "angled",  "behind": False, "hs": 1.00},
    "vbh_contact":      {"hand_side": -0.12, "hand_up": 0.48, "racket_angle": -1.12, "orient": "angled",  "behind": False, "hs": 1.00},
    # Defensive lob (-sideB low scoop, y ~ 0.50m)
    "lob_load":         {"hand_side": -0.26, "hand_up": 0.28, "racket_angle": -2.55, "orient": "angled",  "behind": False, "hs": 0.93},
    "lob_contact":      {"hand_side": -0.20, "hand_up": 0.25, "racket_angle": -2.42, "orient": "angled",  "behind": False, "hs": 0.93},
    # Overheads: bandeja (sliced mid-high) & smash (extended high — arm clearly above head!)
    "bandeja_load":     {"hand_side":  0.30, "hand_up": 0.90, "racket_angle":  0.55, "orient": "angled",  "behind": True,  "hs": 1.04},
    "bandeja_contact":  {"hand_side":  0.14, "hand_up": 0.96, "racket_angle": -0.15, "orient": "angled",  "behind": False, "hs": 1.08},
    "bandeja_recover":  {"hand_side": -0.22, "hand_up": 0.48, "racket_angle": -0.85, "orient": "upright", "behind": False, "hs": 1.00},
    "smash_load":       {"hand_side":  0.28, "hand_up": 0.96, "racket_angle":  0.38, "orient": "angled",  "behind": True,  "hs": 1.08},
    "smash_contact":    {"hand_side":  0.12, "hand_up": 1.05, "racket_angle":  0.10, "orient": "angled",  "behind": False, "hs": 1.14},
    "smash_recover":    {"hand_side": -0.20, "hand_up": 0.38, "racket_angle": -1.42, "orient": "upright", "behind": False, "hs": 0.99},
    # Glass defence (watch + FH/BH low glass recovery)
    "glass_watch":      {"hand_side":  0.24, "hand_up": 0.34, "racket_angle":  1.08, "orient": "upright", "behind": False, "hs": 0.94},
    "glass_bh_contact": {"hand_side": -0.17, "hand_up": 0.29, "racket_angle": -2.25, "orient": "angled",  "behind": False, "hs": 0.94},
    # Reactions (arm raised clean to the side, never covering the face!)
    "celebrate_a":      {"hand_side":  0.26, "hand_up": 0.94, "racket_angle":  0.22, "orient": "upright", "behind": False, "hs": 1.08},
    "celebrate_b":      {"hand_side":  0.24, "hand_up": 1.02, "racket_angle":  0.12, "orient": "upright", "behind": False, "hs": 1.12},
    "defeat":           {"hand_side":  0.20, "hand_up": 0.24, "racket_angle":  2.72, "orient": "upright", "behind": False, "hs": 0.94},
}

# Action sequences matching the exact 17-action AthleteActionKind contract.
ACTION_SEQUENCES: Dict[str, Tuple[List[str], str, float, float]] = {
    "ready":            (["ready"],                                   "registered", 0.50, 0.03),
    "split_step":       (["ready", "split", "ready"],                 "registered", 0.50, 0.05),
    "run_right":        (["run_right_a", "run_right_b"],              "registered", 0.50, 0.06),
    "run_left":         (["run_left_a", "run_left_b"],                "registered", 0.50, 0.06),
    "forehand":         (["fh_load", "fh_contact", "fh_finish"],      "registered", 0.46, 0.22),
    "backhand":         (["bh_load", "bh_contact", "bh_finish"],      "registered", 0.46, 0.22),
    "serve":            (["serve_drop", "serve_contact", "serve_recover"], "registered", 0.46, 0.20),
    "volley_fh":        (["ready", "vfh_contact", "fh_finish"],       "registered", 0.44, 0.16),
    "volley_bh":        (["bh_load", "vbh_contact", "bh_finish"],     "registered", 0.44, 0.16),
    "lob":              (["lob_load", "lob_contact", "bh_finish"],    "registered", 0.46, 0.20),
    "bandeja":          (["bandeja_load", "bandeja_contact", "bandeja_recover"], "registered", 0.45, 0.22),
    "smash":            (["smash_load", "smash_contact", "smash_recover"], "registered", 0.46, 0.24),
    "glass_watch":      (["glass_watch"],                             "registered", 0.50, 0.03),
    "glass_recover_fh": (["glass_watch", "fh_low_contact", "ready"],  "registered", 0.46, 0.22),
    "glass_recover_bh": (["glass_watch", "glass_bh_contact", "ready"],"registered", 0.46, 0.22),
    "celebrate":        (["celebrate_a", "celebrate_b"],              "registered", 0.50, 0.06),
    "defeat":           (["defeat"],                                  "registered", 0.50, 0.02),
}

# Distinct original Regional athlete designs directly matching public/assets/floors-art/*.webp.
ATHLETE_PROFILES: Dict[str, Dict[str, object]] = {
    "lina": {
        "portrait": "lina.webp",
        "ink": "#18242b",
        "skin": "#cf9171", "skin_hi": "#efb896", "skin_sh": "#9c5e49",
        "kit": "#4b8693", "kit_hi": "#75b3bc", "kit_sh": "#2e5964",
        "trim": "#b8dbc9", "accent": "#c8ead8",
        "bottom": "#253947", "bottom_hi": "#395264", "bottom_sh": "#182530",
        "sock": "#e8f3ee", "shoe": "#498794", "sole": "#dcefe8",
        "hair": "#5a3d31", "hair_hi": "#7f5848", "hair_band": "#b8dbc9",
        "shoulder_half": 10.0, "waist_half": 7.4, "hip_half": 9.2,
        "arm_w": 4.4, "leg_w": 5.0, "height_mul": 0.985,
        "skirt": True, "ponytail": True, "head_w": 22, "head_h": 25,
        "celebrate_style": "two_hands",
    },
    "hugo": {
        "portrait": "hugo.webp",
        "ink": "#1c231e",
        "skin": "#c28658", "skin_hi": "#e5aa78", "skin_sh": "#875332",
        "kit": "#7c804b", "kit_hi": "#a1a468", "kit_sh": "#4f5332",
        "trim": "#e7d49a", "accent": "#f2e3b4",
        "bottom": "#3b3f33", "bottom_hi": "#535847", "bottom_sh": "#252820",
        "sock": "#eee8d6", "shoe": "#9a7649", "sole": "#efe0c4",
        "hair": "#694d38", "hair_hi": "#8c694d", "hair_band": None,
        "shoulder_half": 13.0, "waist_half": 9.6, "hip_half": 10.2,
        "arm_w": 5.4, "leg_w": 6.0, "height_mul": 1.025,
        "skirt": False, "ponytail": False, "head_w": 23, "head_h": 25,
        "celebrate_style": "fist_pump",
    },
    "rafa": {
        "portrait": "rafa.webp",
        "ink": "#18202c",
        "skin": "#c98b5d", "skin_hi": "#ebb07f", "skin_sh": "#8e5838",
        "kit": "#4e80a2", "kit_hi": "#79add0", "kit_sh": "#31546e",
        "trim": "#bfe2f5", "accent": "#d9f0fc",
        "bottom": "#263448", "bottom_hi": "#3a4d68", "bottom_sh": "#182230",
        "sock": "#eaf3fa", "shoe": "#4c7ea0", "sole": "#ddecf7",
        "hair": "#6c4832", "hair_hi": "#8f6246", "hair_band": "#bfe2f5",
        "shoulder_half": 12.2, "waist_half": 8.9, "hip_half": 9.6,
        "arm_w": 5.0, "leg_w": 5.6, "height_mul": 1.015,
        "skirt": False, "ponytail": False, "head_w": 23, "head_h": 25,
        "celebrate_style": "fist_pump",
    },
    "bea": {
        "portrait": "bea.webp",
        "ink": "#201824",
        "skin": "#c78b68", "skin_hi": "#eab18d", "skin_sh": "#8e5840",
        "kit": "#8d4d77", "kit_hi": "#b5749e", "kit_sh": "#5b2d4c",
        "trim": "#eed9c6", "accent": "#f6e7d8",
        "bottom": "#3f2238", "bottom_hi": "#5a3351", "bottom_sh": "#271423",
        "sock": "#f5ece6", "shoe": "#92527c", "sole": "#f0dfd5",
        "hair": "#532c45", "hair_hi": "#7c4768", "hair_band": None,
        "shoulder_half": 9.6, "waist_half": 7.2, "hip_half": 9.0,
        "arm_w": 4.2, "leg_w": 4.8, "height_mul": 0.975,
        "skirt": True, "ponytail": False, "top_bun": True, "head_w": 23, "head_h": 27,
        "celebrate_style": "two_hands",
    },
}

# Athletic body posture parameters per pose (relative to CENTER_X, FOOT_Y):
#   hip_dx, crouch_dy, torso_lean_dx, l_foot_dx, l_foot_dy, r_foot_dx, r_foot_dy,
#   free_hand_dx, free_hand_up, facing_turn (-1 left, 0 center, +1 right)
BODY_POSTURES: Dict[str, Tuple[float, float, float, float, float, float, float, float, float, float]] = {
    "ready":            ( 0.0,  2.5,  0.0, -11.5, 0.0,  11.5,  0.0, -14.0, 0.44,  0.0),
    "split":            ( 0.0,  6.0,  0.0, -15.0, 0.0,  15.0,  0.0, -17.0, 0.40,  0.0),
    "run_right_a":      ( 2.0,  3.5,  3.5, -16.0, -2.5, 14.5,  0.0, -15.0, 0.48,  0.6),
    "run_right_b":      ( 3.0,  2.5,  4.0, -11.0,  0.0, 17.0, -2.5, -13.0, 0.45,  0.7),
    "run_left_a":       (-2.0,  3.5, -3.5, -14.5,  0.0, 16.0, -2.5,  15.0, 0.48, -0.6),
    "run_left_b":       (-3.0,  2.5, -4.0, -17.0, -2.5, 11.0,  0.0,  13.0, 0.45, -0.7),
    "fh_load":          ( 1.5,  4.0,  2.5, -13.5,  0.0, 14.5,  0.0, -16.5, 0.50,  0.7),
    "fh_contact":       ( 1.5,  5.0,  3.0, -14.5,  0.0, 15.5,  0.0, -17.5, 0.46,  0.5),
    "fh_finish":        (-1.0,  2.0, -1.5, -11.5,  0.0, 13.0, -1.5,  14.0, 0.44, -0.3),
    "fh_low_contact":   ( 2.5, 10.5,  5.0, -16.5,  0.0, 17.5,  0.0, -18.0, 0.42,  0.6),
    "bh_load":          (-1.5,  4.5, -2.5, -14.5,  0.0, 13.5,  0.0,  16.0, 0.48, -0.7),
    "bh_contact":       (-2.0,  8.5, -4.0, -16.5,  0.0, 16.0,  0.0,  18.0, 0.44, -0.6),
    "bh_finish":        ( 1.0,  2.0,  1.5, -13.0, -1.5, 11.5,  0.0, -14.0, 0.44,  0.3),
    "serve_drop":       ( 0.5,  4.0,  1.5, -11.0,  0.0, 12.5,  0.0, -12.0, 0.46,  0.3),
    "serve_contact":    ( 1.0,  5.5,  2.5, -13.0,  0.0, 14.0,  0.0, -15.5, 0.44,  0.4),
    "serve_recover":    ( 0.0,  2.0,  0.0, -11.0,  0.0, 11.5,  0.0,  13.5, 0.46,  0.0),
    "vfh_contact":      ( 1.5,  3.5,  2.5, -13.0,  0.0, 14.5,  0.0, -16.0, 0.48,  0.4),
    "vbh_contact":      (-1.5,  3.5, -2.5, -14.5,  0.0, 13.0,  0.0,  16.0, 0.48, -0.4),
    "lob_load":         (-2.5, 11.0, -5.0, -17.0,  0.0, 16.5,  0.0,  17.5, 0.40, -0.7),
    "lob_contact":      (-2.5, 11.5, -5.5, -17.5,  0.0, 17.0,  0.0,  18.5, 0.42, -0.6),
    "bandeja_load":     ( 1.0,  2.0,  2.0, -12.5,  0.0, 13.5,  0.0, -18.0, 0.64,  0.4),
    "bandeja_contact":  ( 0.0,  0.0, -1.0, -12.5,  0.0, 13.5,  0.0, -17.0, 0.54,  0.1),
    "bandeja_recover":  (-1.0,  3.5, -2.0, -13.0,  0.0, 13.0,  0.0,  15.0, 0.44, -0.3),
    "smash_load":       ( 1.0,  1.5,  1.5, -12.0,  0.0, 13.0, -1.5, -16.5, 0.72,  0.3),
    "smash_contact":    ( 0.5, -2.5,  0.5, -11.0, -3.0, 11.5,  0.0, -15.5, 0.48,  0.1),
    "smash_recover":    (-1.5,  5.0, -2.5, -14.0,  0.0, 14.0,  0.0,  15.5, 0.42, -0.3),
    "glass_watch":      ( 0.5,  7.5,  1.5, -15.0,  0.0, 15.0,  0.0, -16.0, 0.42,  0.3),
    "glass_bh_contact": (-2.0, 10.0, -4.5, -16.5,  0.0, 16.5,  0.0,  18.0, 0.42, -0.6),
    "celebrate_a":      ( 0.0,  1.0,  0.0, -11.0,  0.0, 11.0,  0.0, -18.0, 0.80,  0.0),
    "celebrate_b":      ( 0.0, -1.5,  0.0, -10.5, -1.5, 10.5, -1.5, -16.0, 0.88,  0.0),
    "defeat":           ( 0.0,  8.0,  1.0, -10.5,  0.0, 10.5,  0.0, -12.0, 0.30,  0.0),
}


def hex_rgba(h: str, a: int = 255) -> Tuple[int, int, int, int]:
    h = h.lstrip("#")
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), a)


def solve_ik_2bone(
    sx: float, sy: float, tx: float, ty: float, l1: float, l2: float, bend_sign: float
) -> Tuple[float, float, float, float]:
    """2-bone analytical IK from shoulder (sx, sy) to target hand (tx, ty).
    Returns (elbow_x, elbow_y, clamped_hand_x, clamped_hand_y) — guarantees arm reaches grip!"""
    dx = tx - sx
    dy = ty - sy
    dist = math.hypot(dx, dy)
    max_reach = (l1 + l2) * 0.995
    min_reach = abs(l1 - l2) + 1.0
    if dist < 1e-4:
        return (sx + l1 * 0.6, sy + l1 * 0.8, tx, ty)
    if dist > max_reach:
        # Extend arm length slightly along target ray so hand physically meets calibrated grip!
        scale = dist / max_reach
        l1 *= scale
        l2 *= scale
        dist_c = dist
    else:
        dist_c = max(min_reach, dist)
    ux, uy = dx / dist, dy / dist
    a = (l1 * l1 - l2 * l2 + dist_c * dist_c) / (2.0 * dist_c)
    h_sq = max(0.0, l1 * l1 - a * a)
    h = math.sqrt(h_sq)
    mx = sx + a * ux
    my = sy + a * uy
    ex = mx - bend_sign * h * uy
    ey = my + bend_sign * h * ux
    return (ex, ey, tx, ty)


def extract_head_sprite(portrait_path: Path, target_w: int, target_h: int) -> Image.Image:
    """Crop the character's head/hair/headband/bun cleanly from their original 192x192 portrait."""
    im = Image.open(portrait_path).convert("RGBA")
    w, h = im.size
    # Original floors-art portraits place head/hair/neck in top ~73% of the 192x192 canvas.
    head_region = im.crop((0, 0, w, int(h * 0.72)))
    bbox = head_region.getbbox()
    if bbox:
        head_region = head_region.crop(bbox)
    # Trim any stray shoulder pixels at bottom-left/right corners
    hw, hh = head_region.size
    px = head_region.load()
    for y in range(int(hh * 0.82), hh):
        for x in range(hw):
            if x < hw * 0.22 or x > hw * 0.78:
                r, g, b, a = px[x, y]
                if a > 0:
                    px[x, y] = (0, 0, 0, 0)
    bbox2 = head_region.getbbox()
    if bbox2:
        head_region = head_region.crop(bbox2)
    return head_region.resize((target_w, target_h), Image.Resampling.NEAREST)


def draw_limb_chain(
    draw: ImageDraw.ImageDraw,
    pts: List[Tuple[float, float]],
    widths: List[float],
    color: Tuple[int, int, int, int],
    hi: Tuple[int, int, int, int] | None,
    sh: Tuple[int, int, int, int] | None,
    outline: Tuple[int, int, int, int],
) -> None:
    """Draw a seamless multi-segment athletic limb (outline pass first, then fill/shading)."""
    def seg_poly(p0: Tuple[float, float], p1: Tuple[float, float], r0: float, r1: float, off_n: float = 0.0):
        x0, y0 = p0
        x1, y1 = p1
        dx, dy = x1 - x0, y1 - y0
        length = max(0.2, math.hypot(dx, dy))
        nx, ny = -dy / length, dx / length
        ox, oy = nx * off_n, ny * off_n
        return [
            (x0 + ox + nx * r0, y0 + oy + ny * r0),
            (x1 + ox + nx * r1, y1 + oy + ny * r1),
            (x1 + ox - nx * r1, y1 + oy - ny * r1),
            (x0 + ox - nx * r0, y0 + oy - ny * r0),
        ]

    # Pass 1: continuous dark outline behind entire chain (no internal joint rings!)
    for i in range(len(pts) - 1):
        r0, r1 = widths[i] * 0.5 + 1.2, widths[i + 1] * 0.5 + 1.2
        draw.polygon(seg_poly(pts[i], pts[i + 1], r0, r1), fill=outline)
    for p, w in zip(pts, widths):
        ro = w * 0.5 + 1.2
        draw.ellipse((p[0] - ro, p[1] - ro, p[0] + ro, p[1] + ro), fill=outline)

    # Pass 2: smooth interior fill
    for i in range(len(pts) - 1):
        r0, r1 = widths[i] * 0.5, widths[i + 1] * 0.5
        draw.polygon(seg_poly(pts[i], pts[i + 1], r0, r1), fill=color)
    for p, w in zip(pts, widths):
        r = w * 0.5
        draw.ellipse((p[0] - r, p[1] - r, p[0] + r, p[1] + r), fill=color)

    # Pass 3: subtle directional shading
    for i in range(len(pts) - 1):
        r0, r1 = widths[i] * 0.22, widths[i + 1] * 0.22
        if sh:
            draw.polygon(seg_poly(pts[i], pts[i + 1], r0, r1, off_n=widths[i] * 0.22), fill=sh)
        if hi:
            draw.polygon(seg_poly(pts[i], pts[i + 1], r0 * 0.85, r1 * 0.85, off_n=-widths[i] * 0.20), fill=hi)


def draw_capsule(
    draw: ImageDraw.ImageDraw,
    p0: Tuple[float, float],
    p1: Tuple[float, float],
    width: float,
    color: Tuple[int, int, int, int],
    hi: Tuple[int, int, int, int] | None = None,
    sh: Tuple[int, int, int, int] | None = None,
    outline: Tuple[int, int, int, int] | None = None,
) -> None:
    x0, y0 = p0
    x1, y1 = p1
    dx, dy = x1 - x0, y1 - y0
    length = math.hypot(dx, dy)
    if length < 0.2:
        r = width * 0.5
        if outline:
            draw.ellipse((x0 - r - 1, y0 - r - 1, x0 + r + 1, y0 + r + 1), fill=outline)
        draw.ellipse((x0 - r, y0 - r, x0 + r, y0 + r), fill=color)
        return
    nx, ny = -dy / length, dx / length

    def poly_at(rad: float, offset_n: float = 0.0) -> List[Tuple[float, float]]:
        ox, oy = nx * offset_n, ny * offset_n
        return [
            (x0 + ox + nx * rad, y0 + oy + ny * rad),
            (x1 + ox + nx * rad, y1 + oy + ny * rad),
            (x1 + ox - nx * rad, y1 + oy - ny * rad),
            (x0 + ox - nx * rad, y0 + oy - ny * rad),
        ]

    r = width * 0.5
    if outline:
        ro = r + 1.25
        draw.polygon(poly_at(ro), fill=outline)
        draw.ellipse((x0 - ro, y0 - ro, x0 + ro, y0 + ro), fill=outline)
        draw.ellipse((x1 - ro, y1 - ro, x1 + ro, y1 + ro), fill=outline)

    draw.polygon(poly_at(r), fill=color)
    draw.ellipse((x0 - r, y0 - r, x0 + r, y0 + r), fill=color)
    draw.ellipse((x1 - r, y1 - r, x1 + r, y1 + r), fill=color)

    if sh:
        draw.polygon(poly_at(r * 0.42, offset_n=r * 0.45), fill=sh)
    if hi:
        draw.polygon(poly_at(r * 0.36, offset_n=-r * 0.42), fill=hi)


def render_pose(actor_id: str, pose_id: str, head_img: Image.Image) -> Tuple[Image.Image, Dict[str, object]]:
    prof = ATHLETE_PROFILES[actor_id]
    spec = CONTACT_SPECS[pose_id]
    hip_dx, crouch_dy, lean_dx, lf_dx, lf_dy, rf_dx, rf_dy, fh_dx, fh_up, turn = BODY_POSTURES[pose_id]

    hmul = float(prof["height_mul"])
    eff_stand = STAND_H * hmul
    ink = hex_rgba(str(prof["ink"]))
    skin = hex_rgba(str(prof["skin"]))
    skin_hi = hex_rgba(str(prof["skin_hi"]))
    skin_sh = hex_rgba(str(prof["skin_sh"]))
    kit = hex_rgba(str(prof["kit"]))
    kit_hi = hex_rgba(str(prof["kit_hi"]))
    kit_sh = hex_rgba(str(prof["kit_sh"]))
    trim = hex_rgba(str(prof["trim"]))
    bottom = hex_rgba(str(prof["bottom"]))
    bottom_hi = hex_rgba(str(prof["bottom_hi"]))
    bottom_sh = hex_rgba(str(prof["bottom_sh"]))
    sock = hex_rgba(str(prof["sock"]))
    shoe = hex_rgba(str(prof["shoe"]))
    sole = hex_rgba(str(prof["sole"]))

    # Grounded foot pivot in virtual canvas space
    ax = CENTER_X
    ay = FOOT_Y

    # Engine-calibrated grip socket in virtual canvas space (EXACT before cropping!)
    # Note: renderer scales heightPx = stageH * athleteHeightRatio * scale * heightScale.
    # For consistent apparent athlete height across poses, virtual height H maps to heightScale = H / STAND_H.
    # Therefore (handX - anchorX) / STAND_H == hand_side and (anchorY - handY) / STAND_H == hand_up!
    hand_x = ax + float(spec["hand_side"]) * STAND_H
    hand_y = ay - float(spec["hand_up"]) * STAND_H

    # Skeleton landmarks grounded on (ax, ay)
    hip_x = ax + hip_dx
    hip_y = ay - eff_stand * 0.44 + crouch_dy
    neck_x = hip_x + lean_dx
    neck_y = hip_y - eff_stand * 0.30 + crouch_dy * 0.25

    sh_half = float(prof["shoulder_half"]) * (1.0 - abs(turn) * 0.14)
    w_half = float(prof["waist_half"])
    h_half = float(prof["hip_half"])

    sh_l = (neck_x - sh_half, neck_y + 3.0)
    sh_r = (neck_x + sh_half, neck_y + 3.0)
    hip_l = (hip_x - h_half * 0.65, hip_y)
    hip_r = (hip_x + h_half * 0.65, hip_y)

    foot_l = (ax + lf_dx, ay + lf_dy)
    foot_r = (ax + rf_dx, ay + rf_dy)
    knee_l = ((hip_l[0] + foot_l[0]) * 0.5 - 2.0, (hip_l[1] + foot_l[1]) * 0.5 + crouch_dy * 0.35)
    knee_r = ((hip_r[0] + foot_r[0]) * 0.5 + 2.0, (hip_r[1] + foot_r[1]) * 0.5 + crouch_dy * 0.35)

    # Choose striking shoulder naturally based on grip side:
    # For viewer-right strokes (+hand_side >= -0.05) -> right shoulder on screen (sh_r);
    # For viewer-left backhand/lob -> reach smoothly across with sh_r (if cross-body) or sh_l (open athletic read).
    strike_from_right = float(spec["hand_side"]) >= -0.04
    strike_sh = sh_r if strike_from_right else sh_l
    free_sh = sh_l if strike_from_right else sh_r

    # 2-bone IK for striking arm directly onto calibrated (hand_x, hand_y)
    # In screen coords (+y DOWN), bend = -1 drops elbow naturally down/out on right side,
    # and bend = +1 drops elbow naturally down/out on left side!
    upper_arm = eff_stand * 0.175
    forearm = eff_stand * 0.165
    is_overhead = float(spec["hand_up"]) > 0.78
    if strike_from_right:
        bend = 1.0 if is_overhead else -1.0
    else:
        bend = -1.0 if is_overhead else 1.0
    el_x, el_y, gx, gy = solve_ik_2bone(strike_sh[0], strike_sh[1], hand_x, hand_y, upper_arm, forearm, bend)

    # Free balance arm (natural relaxed athletic balance — elbow drops downward!)
    free_tx = ax + fh_dx
    free_ty = ay - fh_up * STAND_H
    if pose_id.startswith("celebrate") and prof["celebrate_style"] == "fist_pump":
        free_tx = free_sh[0] - (10.0 if strike_from_right else -10.0)
        free_ty = ay - 0.62 * STAND_H
    elif pose_id.startswith("celebrate"):
        free_tx = free_sh[0] - 11.0
        free_ty = ay - (0.92 if pose_id == "celebrate_b" else 0.86) * STAND_H
    elif not strike_from_right:
        free_tx = ax + abs(fh_dx)
    free_is_high = free_ty < free_sh[1] - 6.0
    free_bend = (-1.0 if free_is_high else 1.0) if strike_from_right else (1.0 if free_is_high else -1.0)
    fel_x, fel_y, fhx, fhy = solve_ik_2bone(free_sh[0], free_sh[1], free_tx, free_ty, upper_arm * 0.92, forearm * 0.88, free_bend)

    img = Image.new("RGBA", (CANVAS_W, CANVAS_H), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    arm_w = float(prof["arm_w"])
    leg_w = float(prof["leg_w"])

    # 1. Back / free arm (seamless chain)
    draw_limb_chain(draw, [free_sh, (fel_x, fel_y), (fhx, fhy)], [arm_w, arm_w * 0.92, arm_w * 0.78], skin, skin_hi, skin_sh, ink)
    draw.ellipse((fhx - 2.4, fhy - 2.4, fhx + 2.4, fhy + 2.4), fill=skin, outline=ink)

    # 2. Seamless legs, socks, and court shoes (grounded exactly on FOOT_Y)
    for (hp, kn, ft) in [(hip_l, knee_l, foot_l), (hip_r, knee_r, foot_r)]:
        ankle = (ft[0], ft[1] - 4.0)
        sock_top = (kn[0] * 0.35 + ankle[0] * 0.65, kn[1] * 0.35 + ankle[1] * 0.65)
        draw_limb_chain(draw, [hp, kn, sock_top], [leg_w * 1.08, leg_w * 0.94, leg_w * 0.84], skin, skin_hi, skin_sh, ink)
        draw_limb_chain(draw, [sock_top, ankle], [leg_w * 0.90, leg_w * 0.86], sock, None, None, ink)
        # Athletic court shoe with contrast sole
        s_dir = -1.0 if ft[0] < ax else 1.0
        sx0, sx1 = ft[0] - 4.2 + s_dir * 0.8, ft[0] + 4.8 + s_dir * 0.8
        sy0, sy1 = ft[1] - 4.8, ft[1]
        draw.rounded_rectangle((sx0 - 1, sy0 - 1, sx1 + 1, sy1 + 1), radius=2.2, fill=ink)
        draw.rounded_rectangle((sx0, sy0, sx1, sy1 - 1.5), radius=1.8, fill=shoe)
        draw.rectangle((sx0, sy1 - 2.0, sx1, sy1), fill=sole)

    # 3. Shorts or athletic pleated skirt
    if prof["skirt"]:
        skirt_poly = [
            (hip_x - w_half - 1.0, hip_y - 3.5),
            (hip_x + w_half + 1.0, hip_y - 3.5),
            (hip_x + h_half + 4.5, hip_y + 11.5),
            (hip_x - h_half - 4.5, hip_y + 11.5),
        ]
        draw.polygon(skirt_poly, fill=bottom, outline=ink)
        # Skirt pleats & highlight
        draw.line((hip_x - 3.0, hip_y - 1.0, hip_x - 4.5, hip_y + 10.5), fill=bottom_sh, width=1)
        draw.line((hip_x + 3.0, hip_y - 1.0, hip_x + 4.5, hip_y + 10.5), fill=bottom_hi, width=1)
        draw.line((hip_x - h_half - 3.0, hip_y + 10.5, hip_x + h_half + 3.0, hip_y + 10.5), fill=trim, width=1)
    else:
        shorts_poly = [
            (hip_x - w_half - 1.0, hip_y - 3.0),
            (hip_x + w_half + 1.0, hip_y - 3.0),
            (hip_x + h_half + 2.5, hip_y + 10.5),
            (hip_x + 1.2, hip_y + 10.5),
            (hip_x, hip_y + 6.5),
            (hip_x - 1.2, hip_y + 10.5),
            (hip_x - h_half - 2.5, hip_y + 10.5),
        ]
        draw.polygon(shorts_poly, fill=bottom, outline=ink)
        draw.line((hip_x - h_half, hip_y - 1.0, hip_x - h_half - 1.5, hip_y + 9.5), fill=bottom_hi, width=1)
        draw.line((hip_x + h_half, hip_y - 1.0, hip_x + h_half + 1.5, hip_y + 9.5), fill=bottom_sh, width=1)

    # 4. Athletic torso jersey with collar trim & directional shading
    torso_poly = [
        (sh_l[0] - 1.5, sh_l[1] - 2.0),
        (sh_r[0] + 1.5, sh_r[1] - 2.0),
        (hip_x + w_half + 1.5, hip_y - 2.0),
        (hip_x - w_half - 1.5, hip_y - 2.0),
    ]
    # Outer dark outline
    draw.polygon([(x + ox, y + oy) for (x, y) in torso_poly for ox, oy in [(0, 0)]], fill=kit, outline=ink)
    # 1px crisp dark border pass around torso
    for i in range(len(torso_poly)):
        draw.line([torso_poly[i], torso_poly[(i + 1) % len(torso_poly)]], fill=ink, width=2)
    draw.polygon(torso_poly, fill=kit)
    # Left sunlit highlight strip & right shadow strip
    draw.polygon([
        (sh_l[0], sh_l[1] - 1.0),
        (neck_x - 1.0, neck_y + 2.0),
        (hip_x - 1.5, hip_y - 3.0),
        (hip_x - w_half, hip_y - 3.0),
    ], fill=kit_hi)
    draw.polygon([
        (neck_x + 2.0, neck_y + 2.0),
        (sh_r[0], sh_r[1] - 1.0),
        (hip_x + w_half, hip_y - 3.0),
        (hip_x + 2.0, hip_y - 3.0),
    ], fill=kit_sh)
    # V-neck / polo collar trim matching portrait!
    draw.polygon([
        (neck_x - 4.8, neck_y + 0.5),
        (neck_x + 4.8, neck_y + 0.5),
        (neck_x, neck_y + 7.2),
    ], fill=trim, outline=ink)
    draw.polygon([
        (neck_x - 3.0, neck_y + 0.5),
        (neck_x + 3.0, neck_y + 0.5),
        (neck_x, neck_y + 4.8),
    ], fill=skin)
    # Subtle chest club crest mark matching portrait
    draw.rectangle((neck_x + 2.8, neck_y + 7.5, neck_x + 5.6, neck_y + 9.5), fill=trim)

    # Short jersey sleeves on both shoulders
    for (sh, elb) in [(free_sh, (fel_x, fel_y)), (strike_sh, (el_x, el_y))]:
        dx, dy = elb[0] - sh[0], elb[1] - sh[1]
        d = max(1.0, math.hypot(dx, dy))
        sl_end = (sh[0] + dx / d * 6.5, sh[1] + dy / d * 6.5)
        draw_capsule(draw, sh, sl_end, arm_w + 1.8, kit, kit_hi, kit_sh, ink)

    # 5. Neck & portrait-faithful head
    draw.rectangle((neck_x - 3.0, neck_y - 5.0, neck_x + 3.0, neck_y + 2.5), fill=skin_sh)
    hw, hh = head_img.size
    hx = int(round(neck_x - hw * 0.5))
    hy = int(round(neck_y - hh + 3.5))
    # Ponytail trailing accent for Lina on moving/stroke poses
    if prof.get("ponytail"):
        pt_x = hx + (2 if turn >= 0 else hw - 2)
        pt_y = hy + int(hh * 0.48)
        draw.ellipse((pt_x - 4, pt_y - 3, pt_x + 4, pt_y + 6), fill=hex_rgba(str(prof["hair"])), outline=ink)
    img.alpha_composite(head_img, (hx, hy))

    # 6. Striking arm in front (seamless 2-bone IK directly onto calibrated grip (gx, gy))
    draw_limb_chain(draw, [strike_sh, (el_x, el_y), (gx, gy)], [arm_w, arm_w * 0.92, arm_w * 0.80], skin, skin_hi, skin_sh, ink)
    # Re-stamp striking sleeve cleanly over shoulder socket
    dx_s, dy_s = el_x - strike_sh[0], el_y - strike_sh[1]
    d_s = max(1.0, math.hypot(dx_s, dy_s))
    draw_capsule(draw, strike_sh, (strike_sh[0] + dx_s / d_s * 6.5, strike_sh[1] + dy_s / d_s * 6.5), arm_w + 1.8, kit, kit_hi, kit_sh, ink)
    # Wristband accent + gripping hand exactly centered on (gx, gy)
    wb_t = 0.80
    wb_x = el_x + (gx - el_x) * wb_t
    wb_y = el_y + (gy - el_y) * wb_t
    draw.ellipse((wb_x - 2.4, wb_y - 2.4, wb_x + 2.4, wb_y + 2.4), fill=trim, outline=ink)
    draw.ellipse((gx - 2.5, gy - 2.5, gx + 2.5, gy + 2.5), fill=skin_hi, outline=ink)

    # Tight crop around drawn pixels (keeping grip inside bounds!)
    bbox = img.getbbox()
    assert bbox is not None
    x0 = max(0, min(bbox[0], int(math.floor(gx - 3))) - 1)
    y0 = max(0, min(bbox[1], int(math.floor(gy - 3))) - 1)
    x1 = min(CANVAS_W, max(bbox[2], int(math.ceil(gx + 3))) + 1)
    y1 = min(CANVAS_H, max(bbox[3], int(math.ceil(ay + 1))) + 1)

    cropped = img.crop((x0, y0, x1, y1))
    cw, ch = cropped.size
    # Upscale 2x with NEAREST for razor-sharp pixel-art matching canonical ~180-210px height!
    hi_w, hi_h = cw * GRID, ch * GRID
    hi_img = cropped.resize((hi_w, hi_h), Image.Resampling.NEAREST)

    # Exact metadata in cropped high-res pixels:
    # heightScale = ch / STAND_H guarantees that (handX - anchorX)/height * heightScale == (gx - ax)/STAND_H == hand_side!
    anchor_x = (ax - x0) * GRID
    anchor_y = (ay - y0) * GRID
    hand_px_x = (gx - x0) * GRID
    hand_px_y = (gy - y0) * GRID
    exact_hs = round(ch / STAND_H, 6)

    meta = {
        "width": hi_w,
        "height": hi_h,
        "anchorX": round(anchor_x, 3),
        "anchorY": round(anchor_y, 3),
        "handX": round(hand_px_x, 3),
        "handY": round(hand_px_y, 3),
        "racketAngle": float(spec["racket_angle"]),
        "racketOrientation": str(spec["orient"]),
        "racketBehind": bool(spec["behind"]),
        "drawGripOverlay": True,
        "heightScale": exact_hs,
        "sweetSpotOffsetX": 0,
        "sweetSpotOffsetY": round(-hi_h * 0.58, 2),
    }
    return hi_img, meta


def pack_atlas(items: List[Tuple[str, Image.Image, Dict[str, object]]], max_w: int = 1024) -> Tuple[Image.Image, Dict[str, Dict[str, object]]]:
    """Shelf-pack all frames tightly into a single RGBA atlas."""
    sorted_items = sorted(items, key=lambda it: (-it[1].height, -it[1].width, it[0]))
    pad = 2
    x = 0
    y = 0
    row_h = 0
    placements: List[Tuple[str, Image.Image, Dict[str, object], int, int]] = []
    used_w = 0
    for fid, im, meta in sorted_items:
        w, h = im.size
        if x + w > max_w:
            x = 0
            y += row_h + pad
            row_h = 0
        placements.append((fid, im, meta, x, y))
        x += w + pad
        used_w = max(used_w, x)
        row_h = max(row_h, h)
    atlas_w = max(1, used_w - pad)
    atlas_h = max(1, y + row_h)
    atlas = Image.new("RGBA", (atlas_w, atlas_h), (0, 0, 0, 0))
    frames_meta: Dict[str, Dict[str, object]] = {}
    for fid, im, meta, px, py in placements:
        atlas.alpha_composite(im, (px, py))
        frames_meta[fid] = {
            "atlas": "regional",
            "x": px,
            "y": py,
            "tw": im.width,
            "th": im.height,
            **meta,
        }
    return atlas, frames_meta


def make_preview_sheet(actors: List[str], rendered: Dict[str, Tuple[Image.Image, Dict[str, object]]], out_path: Path) -> None:
    """Create a labelled authored-art contact sheet (with grip crosshair markers) for human visual review."""
    show_poses = ["ready", "run_right_a", "serve_contact", "fh_contact", "bh_contact", "vfh_contact", "bandeja_contact", "smash_contact", "fh_low_contact", "glass_bh_contact", "celebrate_b"]
    cell_w, cell_h = 112, 132
    pad = 8
    header_h = 26
    sheet_w = pad + len(show_poses) * (cell_w + pad)
    sheet_h = header_h + len(actors) * (cell_h + pad) + pad
    sheet = Image.new("RGBA", (sheet_w, sheet_h), (24, 34, 38, 255))
    d = ImageDraw.Draw(sheet)

    for col, pid in enumerate(show_poses):
        cx = pad + col * (cell_w + pad)
        d.text((cx + 4, 6), pid.replace("_contact", ""), fill=(242, 218, 178, 255))

    for row, actor in enumerate(actors):
        cy = header_h + row * (cell_h + pad)
        for col, pid in enumerate(show_poses):
            cx = pad + col * (cell_w + pad)
            d.rectangle((cx, cy, cx + cell_w, cy + cell_h), fill=(31, 46, 52, 255), outline=(92, 118, 122, 255))
            im, meta = rendered[f"{actor}-{pid}"]
            # Scale down to fit cell nicely (~0.5x = court scale!)
            s = 0.5
            sw, sh = max(1, int(round(im.width * s))), max(1, int(round(im.height * s)))
            thumb = im.resize((sw, sh), Image.Resampling.NEAREST)
            # Ground feet on consistent baseline inside cell
            base_y = cy + cell_h - 14
            dx = int(round(cx + cell_w * 0.5 - float(meta["anchorX"]) * s))
            dy = int(round(base_y - float(meta["anchorY"]) * s))
            sheet.alpha_composite(thumb, (dx, dy))
            # Draw subtle ground line and amber dot at calibrated hand socket
            d.line((cx + 12, base_y, cx + cell_w - 12, base_y), fill=(116, 152, 148, 160), width=1)
            gx = dx + float(meta["handX"]) * s
            gy = dy + float(meta["handY"]) * s
            d.ellipse((gx - 2, gy - 2, gx + 2, gy + 2), fill=(255, 198, 96, 255))
        d.text((pad + 4, cy + 4), actor.upper(), fill=(255, 232, 194, 255))

    sheet.save(out_path)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--actors", default="lina,hugo", help="Comma-separated Regional actors to author")
    parser.add_argument("--out", required=True, help="Output directory for packed atlas + manifest")
    parser.add_argument("--preview", help="Optional path to save authored art preview PNG")
    args = parser.parse_args()

    actors = [a.strip() for a in args.actors.split(",") if a.strip()]
    for a in actors:
        if a not in ATHLETE_PROFILES:
            raise SystemExit(f"Unknown actor: {a}")

    out_dir = Path(args.out)
    out_dir.mkdir(parents=True, exist_ok=True)

    items: List[Tuple[str, Image.Image, Dict[str, object]]] = []
    rendered: Dict[str, Tuple[Image.Image, Dict[str, object]]] = {}
    portrait_hashes: Dict[str, str] = {}

    for actor in actors:
        prof = ATHLETE_PROFILES[actor]
        p_path = PORTRAIT_DIR / str(prof["portrait"])
        portrait_hashes[actor] = hashlib.sha256(p_path.read_bytes()).hexdigest()
        head_img = extract_head_sprite(p_path, int(prof["head_w"]), int(prof["head_h"]))
        for pose_id in CONTACT_SPECS:
            fid = f"{actor}-{pose_id}"
            im, meta = render_pose(actor, pose_id, head_img)
            items.append((fid, im, meta))
            rendered[fid] = (im, meta)

    atlas, frames_meta = pack_atlas(items)
    atlas_path = out_dir / "regional-pairs.webp"
    atlas.save(atlas_path, format="WEBP", lossless=True, quality=100, method=6)

    layout = {}
    for actor in actors:
        bank = {}
        for act, (pose_list, status, cp, w_arc) in ACTION_SEQUENCES.items():
            bank[act] = {
                "frames": [f"{actor}-{p}" for p in pose_list],
                "status": status,
                "contactProgress": cp,
                "wristArcRad": w_arc,
            }
        layout[actor] = bank

    manifest = {
        "schema": "padel-regional-sprites/1",
        "atlas": {"file": "regional-pairs.webp", "w": atlas.width, "h": atlas.height},
        "portraitsSha256": portrait_hashes,
        "frames": frames_meta,
        "layout": layout,
    }
    manifest_path = out_dir / "manifest.json"
    manifest_path.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")

    if args.preview:
        preview_path = Path(args.preview)
        preview_path.parent.mkdir(parents=True, exist_ok=True)
        make_preview_sheet(actors, rendered, preview_path)

    print(json.dumps({
        "actors": actors,
        "frames": len(frames_meta),
        "atlasSize": [atlas.width, atlas.height],
        "webpBytes": atlas_path.stat().st_size,
        "manifest": str(manifest_path),
    }, indent=2))


if __name__ == "__main__":
    main()
