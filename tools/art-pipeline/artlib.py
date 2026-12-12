"""Shared helpers for the original-asset pipeline. Dependencies: Pillow + numpy only (no new project deps)."""
import hashlib, json, numpy as np
from PIL import Image

def sha256(path):
    return hashlib.sha256(open(path, 'rb').read()).hexdigest()

def key_magenta(im: Image.Image, lo=0.28, hi=0.55):
    """Soft chroma key for the AI Studio magenta sheet background with edge despill.
    magentaness m = (min(R,B) - G)/255: ~0 for skin/teal/navy, ~0.7+ for the magenta backdrop.
    Pixels in/next to the keyed boundary get R/B clamped to G+25 so no pink fringe survives compositing."""
    from PIL import ImageFilter
    a = np.asarray(im.convert('RGB')).astype(np.float32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    m = (np.minimum(r, b) - g) / 255.0
    alpha = 1.0 - np.clip((m - lo) / (hi - lo), 0, 1)
    bg = Image.fromarray(((alpha < 0.5) * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5))
    edge = (np.asarray(bg) > 0) | (alpha < 0.999)
    r2 = np.where(edge & (m > 0.04), np.minimum(r, g + 25), r)
    b2 = np.where(edge & (m > 0.04), np.minimum(b, g + 25), b)
    out = np.stack([r2, g, b2, alpha * 255], -1).clip(0, 255).astype(np.uint8)
    return Image.fromarray(out, 'RGBA')

def tight(im: Image.Image, thresh=24):
    al = np.asarray(im)[..., 3]
    ys, xs = np.where(al > thresh)
    if len(xs) == 0: return None
    return xs.min(), ys.min(), xs.max() + 1, ys.max() + 1

def foot_anchor(im: Image.Image, band=0.06):
    """Bottom-centre contact point: mean x of opaque pixels in the lowest `band` of the body."""
    al = np.asarray(im)[..., 3] > 24
    ys, xs = np.where(al)
    y1 = ys.max(); h = ys.max() - ys.min()
    sel = ys >= y1 - max(3, int(h * band))
    return float(xs[sel].mean()), float(y1)
