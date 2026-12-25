"""Makes an animated WebP from numbered PNG frames. my-tutoring-app/qa/drawings/kit/film.mjs calls it; Node has no WebP writer here.

    python scripts/film_frames.py <folder of PNGs> <out.webp> <seconds> <most KB>
"""
import io
import json
import sys
from pathlib import Path

from PIL import Image

folder, out, seconds, most = Path(sys.argv[1]), Path(sys.argv[2]), float(sys.argv[3]), int(sys.argv[4])
shots = [Image.open(f).convert("RGBA") for f in sorted(folder.glob("*.png"))]
# A rougher picture, then a smaller one, then fewer moments, until it is small enough to send.
for step, size, quality in ((1, 1, 80), (1, 1, 68), (1, 0.75, 74), (2, 0.75, 74), (2, 0.75, 60)):
    if len(shots) % step:
        continue
    some, data = shots[::step], io.BytesIO()
    if size < 1:
        some = [s.resize((round(s.width * size), round(s.height * size)), Image.LANCZOS) for s in some]
    some[0].save(data, "WEBP", save_all=True, append_images=some[1:], duration=round(1000 * seconds / len(some)), loop=0, quality=quality, alpha_quality=75, method=4)
    if len(data.getvalue()) <= most * 1024:
        out.write_bytes(data.getvalue())
        print(json.dumps({"width": some[0].width, "height": some[0].height, "moments": len(some), "quality": quality}))
        break
else:
    raise SystemExit(f"the film is over {most} KB: make the movement shorter")
