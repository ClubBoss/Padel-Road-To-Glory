#!/usr/bin/env python3
"""Read-only true-alpha equipment intake. No registry or game writes. See batch-art-preview.md."""
from __future__ import annotations
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import runpy
import subprocess
import time

from PIL import Image, ImageDraw, ImageFont, __version__ as pillow_version

RENDER_PATHS = (
    "scripts/antigravity/cut-art.py", "scripts/antigravity/set.json",
    "src/experimental/waveX2/RarityKitRoom.tsx", "src/experimental/waveX2/CollectionItemIdentity.tsx",
    "src/experimental/waveX2/rarityItemArt.ts", "src/experimental/waveX2/rarityKitRoom.css",
    "src/experimental/waveX2/raritySurface.css",
    "src/experimental/integratedMatch/equipmentAppearance.ts", "src/experimental/integratedMatch/wornEquipment.ts",
)
LEVELS = (1, 2, 3, 4, 5)
SHA = re.compile(r"[0-9a-f]{64}\Z")

def digest(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()

def filehash(path: Path) -> str:
    return digest(path.read_bytes())

def stable(value) -> str:
    return digest(json.dumps(value, sort_keys=True, separators=(",", ":")).encode())

def require(ok, message):
    if not ok:
        raise ValueError(message)

def load_catalog(repo: Path) -> set[str]:
    result = subprocess.check_output(
        ["node", "--import", "tsx", "--input-type=module", "-e",
         "import {rarityPoolModels} from './src/experimental/bplus/rarityPool.ts'; console.log(JSON.stringify(rarityPoolModels.map(m=>m.id)))"],
        cwd=repo, text=True)
    return set(json.loads(result))

def load_cutter(repo: Path):
    cwd = Path.cwd()
    try:
        os.chdir(repo)
        return runpy.run_path(str(repo / "scripts/antigravity/cut-art.py"))
    finally:
        os.chdir(cwd)

def validate_manifest(manifest: dict, catalog: set[str], root: Path) -> list[dict]:
    items = manifest.get("items")
    require(isinstance(items, list) and items, "manifest needs items")
    occupied, cells, entries, grids = set(), set(), [], {}
    for item in items:
        require(isinstance(item, dict), "item must be an object")
        model = item.get("id")
        require(isinstance(model, str) and model in catalog, f"unknown model: {model}")
        levels = item.get("levels", list(LEVELS))
        require(isinstance(levels, list) and levels and all(type(n) is int and n in LEVELS for n in levels)
                and len(set(levels)) == len(levels), f"invalid levels: {model}")
        for level in levels:
            require((model, level) not in occupied, f"duplicate model/level: {model} {level}")
            occupied.add((model, level))
        cols, rows, cell = (item.get(k, 1) for k in ("cols", "rows", "cell"))
        require(all(type(n) is int and n > 0 for n in (cols, rows, cell)) and cell <= cols * rows,
                f"invalid row-major cell: {model}")
        source = item.get("source")
        require(isinstance(source, str) and source, f"missing source: {model}")
        path = (root / source).resolve()
        require(path not in grids or grids[path] == (cols, rows), f"conflicting grid for sheet: {source}")
        grids[path] = (cols, rows)
        key = (path, cols, rows, cell)
        require(key not in cells, f"duplicate sheet cell: {source} {cell}")
        cells.add(key)
        family = item.get("family", "equipment")
        require(isinstance(family, str) and re.fullmatch(r"[a-z0-9][a-z0-9-]{0,39}", family), f"invalid family: {family}")
        for label in ("expected_source_sha256", "expected_sha256"):
            value = item.get(label)
            require(value is None or isinstance(value, str) and SHA.fullmatch(value), f"invalid {label}: {model}")
        entries.append({**item, "id": model, "levels": sorted(levels), "cols": cols, "rows": rows,
                        "cell": cell, "path": path, "family": family})
    return entries

def dimensions(image: Image.Image, minimum: int) -> tuple[dict, list[str]]:
    failures = []
    alpha = image.getchannel("A") if image.mode == "RGBA" else None
    bbox = alpha.getbbox() if alpha else None
    stats = {"dimensions": list(image.size), "mode": image.mode, "alpha_bbox": bbox,
             "alpha_range": alpha.getextrema() if alpha else None, "alpha_zero": alpha.histogram()[0] if alpha else 0}
    if image.size != (256, 256) or not alpha or alpha.getextrema() != (0, 255):
        failures.append("derivative must be 256x256 RGBA with transparent and opaque pixels")
    if not bbox or min(bbox[0], bbox[1], 256-bbox[2], 256-bbox[3]) < minimum:
        failures.append("derivative margin clipped")
    return stats, failures

def contact_sheet(items, images, path):
    # Two fixed-size diagnostic samples per model; not a screenshot of the game.
    board = Image.new("RGB", (6*142, ((len(items)+5)//6)*236), "#13242f")
    pen = ImageDraw.Draw(board)
    font = ImageFont.load_default()
    for i, record in enumerate(items):
        x, y = (i % 6)*142, (i // 6)*236
        im = images[record["key"]]
        for n, offset, bg in ((64, 5, "#13242f"), (96, 82, "#24798d")):
            tile = Image.new("RGBA", (n, n), bg)
            tile.alpha_composite(im.resize((n, n), Image.Resampling.LANCZOS))
            board.paste(tile.convert("RGB"), (x+(142-n)//2, y+offset))
        _, slot, rarity, role = record["id"].split(":")
        pen.text((x+4, y+180), f"{slot} {role}", fill="white", font=font)
        pen.text((x+4, y+195), f"{rarity} L{','.join(map(str,record['levels']))}", fill="white", font=font)
        pen.text((x+4, y+210), "FAIL" if record["errors"] else "VISUAL REVIEW",
                 fill="#ff7777" if record["errors"] else "#ffd98b", font=font)
    board.save(path)

def run_batch(repo: Path, manifest_path: Path, out: Path, *, catalog=None) -> dict:
    began = time.perf_counter()
    repo, manifest_path, out = repo.resolve(), manifest_path.resolve(), out.resolve()
    require(not out.is_relative_to(repo), "output/cache directory must be outside the repository")
    manifest = json.loads(manifest_path.read_text())
    require(isinstance(manifest, dict), "manifest must be an object")
    catalog = load_catalog(repo) if catalog is None else catalog
    entries = validate_manifest(manifest, catalog, manifest_path.parent)
    min_margin, size_limit, min_cell, min_fit = 2, 100*1024, 256, 230
    renderer = {name: filehash(repo/name) for name in RENDER_PATHS}
    expected_renderer = manifest.get("expected_renderer_sha256", {})
    require(isinstance(expected_renderer, dict), "expected_renderer_sha256 must be an object")
    for name, expected in expected_renderer.items():
        require(name in renderer and SHA.fullmatch(str(expected)) and renderer[name] == expected,
                f"renderer hash mismatch: {name}")
    # Host codec/version changes and every normalization/threshold change invalidate derivatives.
    policy = {"helper_sha256": filehash(Path(__file__)), "renderer": renderer, "pillow": pillow_version,
              "size": 256, "fit": .90, "min_cell_px":min_cell, "min_fit_longest_px":min_fit,
              "min_margin_px": min_margin, "byte_limit": size_limit}
    policy_key = stable(policy)
    cutter = load_cutter(repo)
    out.mkdir(parents=True, exist_ok=True)
    cache = out/"cache"
    cache.mkdir(exist_ok=True)
    loaded, reports, images, seen_hash = {}, [], {}, {}
    hits, invalidated = 0, 0
    for item in entries:
        model, source, cols, rows, cell = (item[k] for k in ("id","path","cols","rows","cell"))
        rec = {"key": f"{model}:L{','.join(map(str,item['levels']))}", "id": model, "family": item["family"],
               "levels": item["levels"], "source": item["source"], "cell": cell, "errors": []}
        reports.append(rec)
        try:
            if source not in loaded:
                source_img = Image.open(source)
                source_img.load()
                loaded[source] = source_img, filehash(source)
            source_img, source_hash = loaded[source]
        except (OSError, ValueError) as e:
            rec["errors"].append(f"unreadable source: {e}")
            continue
        rec.update(source_sha256=source_hash, source_size=list(source_img.size))
        if item.get("expected_source_sha256") not in (None, source_hash):
            rec["errors"].append("source SHA256 mismatch")
            continue
        if source_img.mode != "RGBA" or source_img.getchannel("A").getextrema() != (0, 255):
            rec["errors"].append("real RGBA transparency required; no white key")
            continue
        if source_img.width % cols or source_img.height % rows:
            rec["errors"].append("non-integer cell bounds")
            continue
        ci = cutter["cell_of"](source_img, {"cols": cols, "rows": rows}, cell-1)
        box = cutter["solid_box"](ci)
        rec.update(source_bbox_gt60=box, cell_size=list(ci.size))
        if min(ci.size) < min_cell:
            rec["errors"].append("source cell below 256 px; upscaling is not accepted")
            continue
        if not box or box[0] <= 1 or box[1] <= 1 or box[2] >= ci.width-1 or box[3] >= ci.height-1:
            rec["errors"].append("empty or clipped source silhouette")
            continue
        standalone = cols == rows == cell == 1 and source_img.size == (256,256) and source_img.format == "WEBP"
        if not standalone and max(box[2]-box[0],box[3]-box[1]) < min_fit:
            rec["errors"].append("source silhouette would be upscaled by 90% fit")
            continue
        key = stable([source_hash, cols, rows, cell, model, item["levels"], policy_key])
        target, receipt = cache/(key+".webp"), cache/(key+".json")
        good_cache = False
        if target.exists():
            try:
                cached = json.loads(receipt.read_text())
                good_cache = cached == {"key": key, "sha256": filehash(target)}
            except (OSError, ValueError):
                pass
            if not good_cache:
                invalidated += 1
        if good_cache:
            hits += 1
        else:
            # A standalone normalized WebP is checked byte-for-byte; sheets go through the existing fit/save.
            if standalone:
                target.write_bytes(source.read_bytes())
            else:
                tile, problems = cutter["fit"](ci, {"w":256,"h":256,"fit":"contain"})
                rec["errors"].extend(problems)
                if tile is None:
                    continue
                warning = cutter["save"](tile, str(target), size_limit//1024)
                if warning:
                    rec["errors"].append(warning)
            # Never create a reusable receipt for a failed cut.
            if not rec["errors"]:
                receipt.write_text(json.dumps({"key":key,"sha256":filehash(target)}))
        try:
            im = Image.open(target)
            im.load()
            sha = filehash(target)
            stats, failures = dimensions(im, min_margin)
        except (OSError, ValueError) as e:
            rec["errors"].append(f"unreadable derivative: {e}")
            continue
        rec.update(stats, derivative_sha256=sha, bytes=target.stat().st_size, cache_key=key,
                   preview=str(target.relative_to(out)))
        rec["errors"].extend(failures)
        if rec["bytes"] > size_limit:
            rec["errors"].append("derivative exceeds byte limit")
        if item.get("expected_sha256") not in (None, sha):
            rec["errors"].append("derivative SHA256 mismatch")
        duplicate = seen_hash.get(sha)
        if duplicate:
            rec["errors"].append("duplicate bytes: "+duplicate["key"])
            duplicate["errors"].append("duplicate bytes: "+rec["key"])
        else:
            seen_hash[sha] = rec
        if not rec["errors"] or im.mode == "RGBA":
            images[rec["key"]] = im.convert("RGBA")
    contacts, groups = [], {}
    for rec in reports:
        rec["status"] = "FAIL" if rec["errors"] else "READY_FOR_VISUAL_REVIEW"
        if rec["key"] in images:
            groups.setdefault((rec["family"], rec["id"].split(":")[2]), []).append(rec)
    for (family, rarity), group in sorted(groups.items()):
        group.sort(key=lambda rec: (rec["id"], rec["levels"]))
        for offset in range(0,len(group),18):
            chunk = group[offset:offset+18]
            # Include labels, level groups, family, errors and actual hashes: manifest changes cannot reuse stale contact sheets.
            part = stable([policy_key, family, rarity, [(r["key"],r["derivative_sha256"],r["status"],r["errors"]) for r in chunk]])
            path = out/f"{family}-{rarity}-{offset//18+1}-{part[:16]}.png"
            receipt = path.with_suffix(".json")
            try:
                contact_valid = json.loads(receipt.read_text()) == {"key":part,"sha256":filehash(path)}
            except (OSError,ValueError):
                contact_valid = False
            if not contact_valid:
                contact_sheet(chunk, images, path)
                receipt.write_text(json.dumps({"key":part,"sha256":filehash(path)}))
            contacts.append({"path":path.name,"sha256":filehash(path),"models":[r["key"] for r in chunk]})
    report = {"scope":"structural preview; all art requires visual review, no registry/main/FINAL",
              "catalog_ids":len(catalog),"manifest_sha256":filehash(manifest_path),"policy":policy,
              "items":reports,"contacts":contacts,"cache_hits":hits,"cache_invalidated":invalidated,
              "elapsed_s":round(time.perf_counter()-began,3),"failed":sum(bool(r["errors"]) for r in reports),
              "distinct_candidate_artworks":sum(not r["errors"] for r in reports),
              "mapped_level_states":sum(len(r["levels"]) for r in reports if not r["errors"]),
              "validated_visual_variants":0}
    (out/"batch-report.json").write_text(json.dumps(report,indent=2)+"\n")
    return report

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--repo",type=Path,default=Path(__file__).resolve().parents[2])
    parser.add_argument("--manifest",type=Path,required=True)
    parser.add_argument("--out",type=Path,required=True)
    args = parser.parse_args()
    try:
        report = run_batch(args.repo,args.manifest,args.out)
    except (OSError,ValueError,subprocess.SubprocessError) as e:
        parser.exit(1,f"FAIL: {e}\n")
    print(json.dumps({k:report[k] for k in ("catalog_ids","cache_hits","cache_invalidated","elapsed_s","failed","distinct_candidate_artworks","mapped_level_states","validated_visual_variants")},indent=2))
    return int(report["failed"] > 0)

if __name__ == "__main__":
    raise SystemExit(main())
