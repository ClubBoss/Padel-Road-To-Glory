#!/usr/bin/env python3
"""Validate a padel-art-pack/1 runtime export. Requires Pillow and NumPy."""
import argparse
import hashlib
import json
import math
from pathlib import Path

import numpy as np
from PIL import Image

BYTE_BUDGET = 512_000
GRIP_ERROR_PCT = 5


def validate(root):
    manifest = json.loads((root / "manifest.json").read_text())
    if manifest.get("schema") != "padel-art-pack/1":
        return ["invalid manifest schema"]

    frames = manifest.get("frames", {})
    source = manifest.get("source", {})
    if not frames or not all(manifest.get(key) for key in ("athlete", "view", "anchors")):
        return ["missing athlete, view, anchors or frames"]
    required = manifest.get("requiredPoses")
    kits = manifest.get("supportedKits")
    errors = []
    if not source.get("provenance") or len(source.get("sha256", "")) != 64:
        errors.append("missing source hash or provenance")
    if not isinstance(required, list) or not required or not set(required) <= frames.keys():
        errors.append("missing required poses")
    if not isinstance(kits, list) or not kits or any(
        kit not in ("starter:navy", "starter:amber", "starter:teal",
                    "backyard:navy", "backyard:amber", "backyard:teal",
                    "club_slate:navy", "club_slate:amber", "club_slate:teal") for kit in kits
    ) or (manifest["athlete"], manifest["view"]) != ("alex", "rear"):
        errors.append("unsupported athlete, view or equipment combination")

    total = 0
    seen = {}
    reuse = manifest.get("intentionalReuse", {})
    for pose, frame in frames.items():
        try:
            source_file = root / frame["file"]
            if source_file.resolve().parent != root.resolve():
                raise ValueError("frame must live beside the manifest")
            data = source_file.read_bytes()
            total += len(data)
            if frame.get("sha256") != hashlib.sha256(data).hexdigest():
                errors.append(f"{pose}: wrong file digest")
            with Image.open(source_file) as image:
                if image.mode != "RGBA":
                    errors.append(f"{pose}: requires RGBA")
                width, height = image.size
                rgba = np.asarray(image.convert("RGBA")).astype(np.int16)
            if (width, height) != (frame["w"], frame["h"]):
                errors.append(f"{pose}: wrong dimensions")
            alpha = rgba[:, :, 3]
            if alpha.min() != 0 or alpha.max() != 255 or frame.get("clippedAtCellEdge"):
                errors.append(f"{pose}: invalid alpha or clipped source cell")
            magenta = (alpha > 8) & (np.minimum(rgba[:, :, 0], rgba[:, :, 2]) - rgba[:, :, 1] > 55)
            if int(magenta.sum()) > 6:
                errors.append(f"{pose}: magenta halo")

            # Compare visible pixels even when PNG compression or transparent RGB differs.
            rgba[alpha == 0] = 0
            digest = hashlib.sha256(rgba.tobytes()).hexdigest()
            prior = seen.setdefault((width, height, digest), pose)
            exception = reuse.get(pose, {})
            if prior != pose and (exception.get("source") != prior or not exception.get("reason", "").strip()):
                errors.append(f"{pose}: duplicate frame of {prior}")
            foot_x, foot_y = frame["foot"]
            hand_x, hand_y = frame["hand"]
            if not (0 < foot_x < width and height * 0.95 <= foot_y < height):
                errors.append(f"{pose}: foot anchor outside the foot region")
            if not (0 <= hand_x < width and 0 <= hand_y < height) or not math.isfinite(frame["racketAngleRad"]):
                errors.append(f"{pose}: invalid racket anchor")
            if frame.get("handStatus") != "ok" or not 0 <= frame.get("handDeltaPctHeight", math.inf) <= GRIP_ERROR_PCT:
                errors.append(f"{pose}: unverified grip or discontinuity")
            if "mask" in frame:
                mask_path = (root / frame["mask"]).resolve()
                if mask_path.parent != root.resolve():
                    raise ValueError("mask must live beside the manifest")
                with Image.open(mask_path) as mask:
                    if mask.mode != "RGBA" or mask.size != (width, height):
                        errors.append(f"{pose}: invalid mask format or dimensions")
                    elif np.any(np.asarray(mask)[:, :, 3] > alpha):
                        errors.append(f"{pose}: mask extends outside athlete alpha")
        except (KeyError, OSError, TypeError, ValueError) as exc:
            errors.append(f"{pose}: {exc}")
    if total > BYTE_BUDGET:
        errors.append(f"frame budget exceeded ({total}/{BYTE_BUDGET} bytes)")
    return errors


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("pack", type=Path)
    args = parser.parse_args()
    try:
        errors = validate(args.pack)
    except (AttributeError, OSError, ValueError, TypeError) as exc:
        errors = [f"invalid pack: {exc}"]
    print(json.dumps({"ok": not errors, "errors": errors}, indent=2))
    raise SystemExit(bool(errors))


if __name__ == "__main__":
    main()
