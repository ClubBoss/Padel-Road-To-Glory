"""Negative admission fixtures derived from a copy of the accepted pack."""
import hashlib
import json
from pathlib import Path
import shutil
import tempfile
import unittest

from PIL import Image

from validate_pack import validate

ROOT = Path(__file__).resolve().parents[2] / "src/assets/integrated-match/authored-smash"


class PackAdmission(unittest.TestCase):
    def check_edit(self, edit, reason=None):
        with tempfile.TemporaryDirectory() as directory:
            pack = Path(directory) / "pack"
            shutil.copytree(ROOT, pack)
            path = pack / "manifest.json"
            manifest = json.loads(path.read_text())
            frames = manifest["frames"]
            edit(pack, manifest, frames["overhead_load"])
            path.write_text(json.dumps(manifest))
            errors = validate(pack)
            if reason is None:
                self.assertEqual([], errors)
            else:
                self.assertTrue(any(reason in error for error in errors), errors)

    def test_valid(self):
        self.check_edit(lambda *_: None)

    def test_missing_pose(self):
        self.check_edit(lambda _, m, __: m["frames"].pop("overhead_load"), "missing required")

    def test_duplicate_and_documented_reuse(self):
        def duplicate(_, manifest, frame):
            manifest["frames"]["unrelated"] = dict(frame)
        self.check_edit(duplicate, "duplicate frame")

        def intentional(pack, manifest, frame):
            duplicate(pack, manifest, frame)
            manifest["intentionalReuse"] = {"unrelated": {"source": "overhead_load", "reason": "Identical hold across phase boundary"}}
        self.check_edit(intentional)

    def test_impossible_anchor_and_grip(self):
        self.check_edit(lambda _, __, f: f.update(hand=[-1, 3]), "racket anchor")
        self.check_edit(lambda _, __, f: f.update(handDeltaPctHeight=18), "discontinuity")
        self.check_edit(lambda _, __, f: f.update(foot=[10, 10]), "foot region")

    def test_mask_and_alpha(self):
        def bad_mask(pack, _, frame):
            Image.new("RGBA", (1, 2)).save(pack / "mask.png")
            frame["mask"] = "mask.png"
        self.check_edit(bad_mask, "mask format or dimensions")

        def unkeyed(pack, _, frame):
            path = pack / frame["file"]
            Image.new("RGBA", (frame["w"], frame["h"]), (255, 0, 255, 255)).save(path)
            frame["sha256"] = hashlib.sha256(path.read_bytes()).hexdigest()
        self.check_edit(unkeyed, "invalid alpha")

    def test_unavailable_kit(self):
        self.check_edit(lambda _, m, __: m.update(supportedKits=["crown:navy"]), "unsupported")


if __name__ == "__main__":
    unittest.main()
