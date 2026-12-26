"""Makes the Movies page's two sizes of each poster from big originals
(such as the ones scripts/movie-posters.mjs downloads):
    images/movies/<slug>.jpg     600px wide, for the big spaces
    images/movies/<slug>-s.jpg   300px wide, for the small ones
Each is cut to the poster shape (2:3) from its middle if it isn't already.
    python scripts/movie-poster-sizes.py <folder of originals>
"""
import os
import sys

from PIL import Image

src = sys.argv[1]
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "images", "movies")
for name in sorted(os.listdir(src)):
    slug, ext = os.path.splitext(name)
    if ext.lower() not in (".jpg", ".jpeg", ".png", ".webp"):
        continue
    im = Image.open(os.path.join(src, name)).convert("RGB")
    w, h = im.size
    if abs(w / h - 2 / 3) > 0.01:                       # cut to 2:3 around the middle
        if w / h > 2 / 3:
            nw = round(h * 2 / 3); im = im.crop(((w - nw) // 2, 0, (w - nw) // 2 + nw, h))
        else:
            nh = round(w * 3 / 2); im = im.crop((0, (h - nh) // 2, w, (h - nh) // 2 + nh))
    for width, suffix, quality in ((600, "", 82), (300, "-s", 80)):
        im.resize((width, width * 3 // 2), Image.LANCZOS).save(
            os.path.join(out, slug + suffix + ".jpg"), quality=quality, optimize=True, progressive=True)
    print(slug)
