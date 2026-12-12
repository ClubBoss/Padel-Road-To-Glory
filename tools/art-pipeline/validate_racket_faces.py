"""Validate the admitted Stage 2.1 racket faces and their runtime anchors."""

import hashlib
import json
from pathlib import Path
import sys

from PIL import Image


def validate(pack: Path) -> None:
    manifest = json.loads((pack / "manifest.json").read_text())
    if manifest["overgrip"] != "cream" or set(manifest["models"]) != {"northglass", "backyard"}:
        raise ValueError("Unexpected authored equipment coverage")

    for model, faces in manifest["models"].items():
        if set(faces) != {"upright", "angled"} or faces["upright"]["width"] <= faces["angled"]["width"]:
            raise ValueError(f"{model}: missing or incorrect perspective")
        for face in faces.values():
            path = pack / face["file"]
            if hashlib.sha256(path.read_bytes()).hexdigest() != face["sha256"]:
                raise ValueError(f"{path.name}: asset digest differs")
            with Image.open(path) as image:
                alpha = image.getchannel("A")
                if image.size != (face["width"], face["height"]) or alpha.getextrema() != (0, 255):
                    raise ValueError(f"{path.name}: unexpected dimensions or alpha")
                bounds = alpha.getbbox()
                if bounds is None or bounds[3] - bounds[1] != face["physicalLength"] or face["physicalLength"] != 92:
                    raise ValueError(f"{path.name}: incorrect physical length")
                grip, sweet_spot = tuple(face["anchor"]), tuple(face["sweetSpot"])
                if grip[0] != sweet_spot[0] or grip[1] - sweet_spot[1] != 52:
                    raise ValueError(f"{path.name}: perspective changed the socket or reach")
                if min(alpha.getpixel(grip), alpha.getpixel(sweet_spot)) == 0:
                    raise ValueError(f"{path.name}: grip or sweet spot falls off the racket")


if __name__ == "__main__":
    validate(Path(sys.argv[1]))
    print("Validated 4 authored racket faces")
