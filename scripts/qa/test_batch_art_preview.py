"""Small tooling contract tests, no career/game runtime or image generation."""
import importlib.util
import json
from pathlib import Path
import tempfile
import unittest
from PIL import Image, ImageDraw

SCRIPT = Path(__file__).with_name("batch-art-preview.py")
spec = importlib.util.spec_from_file_location("batch_art_preview", SCRIPT)
qa = importlib.util.module_from_spec(spec)
spec.loader.exec_module(qa)
REPO = SCRIPT.resolve().parents[2]
SHOES = "r:shoes:common:sprint"
JERSEY = "r:jersey:common:motion"
CATALOG = {SHOES,JERSEY}

class BatchPreviewTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        self.manifest = self.root/"map.json"
        self.out = self.root/"qa"
    def source(self, name, *, color=(90,100,110,255), clipped=False, opaque=False, size=256, small=False):
        # Synthetic rectangles only exercise alpha and bounding-box logic.
        path = self.root/name
        im = Image.new("RGBA", (size,size), (255,255,255,255) if opaque else (0,0,0,0))
        ImageDraw.Draw(im).rectangle((0 if clipped else 8,8,50 if small else size-9,50 if small else size-9),fill=color)
        im.save(path)
        return path
    def run_map(self, items, **extra):
        self.manifest.write_text(json.dumps({"items":items,**extra}))
        return qa.run_batch(REPO,self.manifest,self.out,catalog=CATALOG)
    def test_model_levels_duplicate_cell_and_grid_fail_before_cut(self):
        self.source("a.png")
        with self.assertRaisesRegex(ValueError,"duplicate model/level"):
            self.run_map([{"id":SHOES,"source":"a.png"},{"id":SHOES,"source":"b.png","levels":[2]}])
        with self.assertRaisesRegex(ValueError,"duplicate sheet cell"):
            self.run_map([{"id":SHOES,"source":"a.png"},{"id":JERSEY,"source":"a.png"}])
        with self.assertRaisesRegex(ValueError,"conflicting grid"):
            self.run_map([{"id":SHOES,"source":"a.png"},{"id":JERSEY,"source":"a.png","cols":2,"cell":2}])
        with self.assertRaisesRegex(ValueError,"unknown model"):
            self.run_map([{"id":"unknown","source":"a.png"}])
    def test_invalid_alpha_clipping_and_duplicate_bytes(self):
        self.source("opaque.png",opaque=True)
        self.source("clipped.png",clipped=True)
        bad=self.run_map([{"id":SHOES,"source":"opaque.png"},{"id":JERSEY,"source":"clipped.png"}])
        self.assertEqual(bad["failed"],2)
        self.assertIn("RGBA",bad["items"][0]["errors"][0])
        self.assertIn("clipped",bad["items"][1]["errors"][0])
        self.source("one.png")
        self.source("two.png")
        duplicate=self.run_map([{"id":SHOES,"source":"one.png"},{"id":JERSEY,"source":"two.png"}])
        self.assertEqual(duplicate["failed"],2)
        self.assertTrue(all("duplicate bytes" in r["errors"][0] for r in duplicate["items"]))
    def test_no_upscale_for_small_cells_or_subjects(self):
        self.source("small-cell.png",size=128)
        self.source("small-subject.png",small=True)
        result=self.run_map([{"id":SHOES,"source":"small-cell.png"},{"id":JERSEY,"source":"small-subject.png"}])
        self.assertEqual(result["failed"],2)
        self.assertIn("below 256",result["items"][0]["errors"][0])
        self.assertIn("upscaled",result["items"][1]["errors"][0])
    def test_reuse_integrity_and_manifest_level_group(self):
        a=self.source("a.png")
        b=self.source("b.png",color=(20,100,120,255))
        items=[{"id":SHOES,"source":a.name,"family":"street","levels":[1,2]},
               {"id":SHOES,"source":b.name,"family":"street","levels":[3,4,5]}]
        first=self.run_map(items)
        self.assertEqual(first["failed"],0)
        self.assertEqual(first["mapped_level_states"],5)
        self.assertEqual(first["distinct_candidate_artworks"],2)
        self.assertEqual(first["validated_visual_variants"],0)
        self.assertEqual(first["items"][0]["status"],"READY_FOR_VISUAL_REVIEW")
        again=self.run_map(items)
        self.assertEqual(again["cache_hits"],2)
        self.assertEqual(again["contacts"],first["contacts"])
        cache=self.out/first["items"][0]["preview"]
        cache.write_bytes(b"corrupt")
        repaired=self.run_map(items)
        self.assertEqual(repaired["cache_invalidated"],1)
        self.assertEqual(repaired["cache_hits"],1)
        self.assertEqual(repaired["items"][0]["derivative_sha256"],first["items"][0]["derivative_sha256"])
        # Manifest family/levels changes contact grouping even for unchanged source.
        items[0]["family"]="club"
        moved=self.run_map(items)
        self.assertEqual(moved["cache_hits"],2)
        self.assertNotEqual(moved["contacts"],first["contacts"])
        # Expected SHA is re-checked on every cache hit.
        items[0]["expected_sha256"]="0"*64
        mismatch=self.run_map(items)
        self.assertEqual(mismatch["cache_hits"],2)
        self.assertEqual(mismatch["failed"],1)
        self.assertIn("derivative SHA256 mismatch",mismatch["items"][0]["errors"])
    def test_renderer_pin_and_source_hash_fail(self):
        self.source("a.png")
        items=[{"id":SHOES,"source":"a.png","expected_source_sha256":"0"*64}]
        self.assertEqual(self.run_map(items)["failed"],1)
        with self.assertRaisesRegex(ValueError,"renderer hash mismatch"):
            self.run_map(items,expected_renderer_sha256={qa.RENDER_PATHS[0]:"0"*64})
    def test_output_must_not_be_inside_checkout(self):
        self.manifest.write_text('{"items":[]}')
        with self.assertRaisesRegex(ValueError,"outside"):
            qa.run_batch(REPO,self.manifest,REPO/"forbidden-cache",catalog=CATALOG)

if __name__ == "__main__":
    unittest.main()
