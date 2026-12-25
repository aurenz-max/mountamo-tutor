"""Makes the people in the drawing library move, from the still picture alone: an arm or a hand is lifted off and bent at its joint.

    python scripts/move_people.py [id...]            look: writes my-tutoring-app/qa/drawings/previews/<id>-moving.webp and -moving.jpg (eight moments)
    python scripts/move_people.py [id...] --keep     ...and puts them in the library, then run my-tutoring-app/scripts/drawing-moving.mjs

Free, no model call. People come from the image model (my-tutoring-app/qa/drawings/people), so there is no 3D model to move.
It works where a limb is clear of the body. What the limb hid is either never shown (it only swings over the body), or filled in by `behind`. All places are in pixels of the still picture.
"""
from __future__ import annotations

import argparse
import hashlib
import io
import json
import math
import time
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
from typing import Callable, NamedTuple, Optional, Sequence

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[2]
LIBRARY = ROOT / "backend/assets/pictures-drawn"
PREVIEWS = ROOT / "my-tutoring-app/qa/drawings/previews"
NIGHT = (11, 18, 36, 255)
TAU = 2 * math.pi
FINE = 2  # worked out at twice the size, then halved
MAX_KB = 720

Point = tuple[float, float]


class Bend(NamedTuple):
    """Turns what lies past `joint`, on the side of `toward`. The turn comes in over `soft` pixels, so the skin bends and does not break."""
    joint: Point
    toward: Point
    soft: float
    degrees: Callable[[float], float]  # clockwise, by time 0..1


class Piece(NamedTuple):
    outline: Sequence[Point]
    bends: Sequence[Bend] = ()  # nearest the body first
    slide: Optional[Callable[[float], Point]] = None
    shown: Callable[[float], float] = lambda t: 1.0
    around: Sequence[Point] = ()  # a wider outline that is taken away, with the glow, and not drawn again
    keep_below: Sequence[Point] = ()  # a part of the piece that also stays in the body, under the joint


class Figure(NamedTuple):
    moves: str  # told to the model that chooses pictures
    pieces: Sequence[Piece]
    seconds: float
    frames: int = 24
    room: tuple[int, int, int, int] = (0, 0, 0, 0)  # more space at the left, top, right and bottom
    behind: Optional[Callable] = None  # fills what a piece uncovers
    field: Optional[Callable] = None  # moves every spot a little: (x, y, t) -> (dx, dy)
    size: float = 1.0


def swing(mid: float, reach: float, late: float = 0.0, times: int = 1) -> Callable[[float], float]:
    return lambda t: mid + reach * math.sin(TAU * (t * times - late))


def smooth(k):
    k = np.clip(k, 0, 1)
    return k * k * (3 - 2 * k)


def box(x0: float, y0: float, x1: float, y1: float) -> list[Point]:
    return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]


def disc(x: float, y: float, r: float) -> list[Point]:
    return [(x + r * math.cos(a * TAU / 32), y + r * math.sin(a * TAU / 32)) for a in range(32)]


# ── What a limb uncovers ─────────────────────────────────────────────────────

def hair_beside_the_arm(art, x, y):
    """The curls beside the raised arm, carried on a little way under it."""
    edge = np.where(y < 260, 67, 67 + (y - 260) * 0.47)
    reach = np.interp(y, [172, 190, 225, 260, 312, 325], [0, 10, 17, 24, 15, 0])
    on = (x > edge - reach) & (x < edge + 3.5) & (y > 172) & (y < 325)
    return take(art, np.clip(2 * edge + 4 - x, 0, None), y), soften(on.astype(np.float32), 1.0)


# ── The figures ──────────────────────────────────────────────────────────────

def cheering(left: Sequence[Point], right: Sequence[Point], w: float, inward: bool = False) -> Figure:
    """Both arms go up and out together, and the hands follow a little later. `inward`: they only swing over the hair beside them."""
    mid, reach = (6, 6) if inward else (0, 9)

    def arm(outline, flip):
        s = -1 if flip else 1
        P = lambda x, y: ((w - x) if flip else x, y)
        return Piece(outline, [Bend(P(76, 128), P(34, 80), 34, swing(s * mid, s * reach)), Bend(P(40, 92), P(26, 56), 16, swing(0, s * 9, 0.13))])

    return Figure("Both arms go up and down in the air.", [arm(left, False), arm(right, True)], 0.9, 18, (14, 16, 14, 0))


def juggled(offset: float) -> Callable[[float], Point]:
    """Up in a high arc from one hand to the other, then back low in front of her."""
    def at(t: float) -> Point:
        s = (t + offset) % 1
        if s < 0.74:
            k = s / 0.74
            return 24 + 188 * k, 138 - 460 * k * (1 - k)
        k = (s - 0.74) / 0.26
        return 212 - 188 * k, 138 + 170 * k * (1 - k)
    return at


def ball(x: float, y: float, r: float, offset: float) -> Piece:
    path = juggled(offset)
    return Piece(disc(x, y, r - 2.5), around=disc(x, y, r + 14), slide=lambda t: (path(t)[0] - x, path(t)[1] - y))


def sound(outline: Sequence[Point], late: float) -> Piece:
    return Piece(outline, shown=lambda t: 0.12 + 0.88 * max(0.0, math.cos(TAU * (t - late))) ** 0.7)


ARM = [(0, 0), (125, 0), (118, 75), (85, 112), (71, 120), (67, 140), (65, 175), (66.5, 215), (66, 260), (75, 277), (93, 315), (92, 325), (60, 394), (50, 380), (30, 345), (10, 275), (0, 250)]
FIGURES: dict[str, Figure] = {
    "raised-hand": Figure(
        "The raised arm sways from side to side.",
        [Piece(ARM, [Bend((39, 270), (45, 120), 47, swing(-3, 10)), Bend((47, 117), (45, 60), 37, swing(0, 7, 0.11))],
               keep_below=[(10, 271), (67, 262), (75, 277), (93, 315), (92, 325), (60, 394), (50, 380), (30, 345)])],
        1.2, 24, (66, 12, 0, 0), hair_beside_the_arm),
    "wave-hello": Figure(
        "The hand waves from side to side.",
        [Piece([(98, 90), (140, 60), (165, 0), (290, 0), (392, 60), (392, 160), (344, 180), (318, 200), (322, 240), (318, 305), (270, 330), (205, 395), (95, 335), (108, 290), (60, 270), (40, 150), (88, 148)],
               [Bend((150, 330), (185, 200), 70, swing(0, 12)), Bend((190, 160), (225, 60), 90, swing(0, 4, 0.1))]),
         Piece([(30, 30), (97, 30), (118, 60), (112, 85), (97, 98), (84, 145), (30, 145)], shown=lambda t: 0.0), Piece([(340, 185), (392, 170), (392, 300), (320, 300), (318, 262), (340, 235)], shown=lambda t: 0.0)],
        1.0, 20, (40, 24, 40, 0)),
    "thumbs-up": Figure("The hand nods up and down.", [Piece(box(0, 0, 377, 348), [Bend((112, 250), (240, 215), 70, swing(-2, 5)), Bend((225, 120), (258, 40), 50, swing(0, 3, 0.12))])], 1.2, 20, (0, 24, 12, 18)),
    "thumbs-down": Figure("The hand nods up and down.", [Piece(box(0, 0, 365, 334), [Bend((258, 100), (130, 115), 70, swing(-2, 5)), Bend((150, 205), (140, 290), 50, swing(0, 3, 0.12))])], 1.2, 20, (12, 20, 0, 24)),
    "child-cheering": cheering([(0, 0), (90, 0), (88, 90), (96, 118), (94, 127), (86, 160), (70, 160), (0, 100)], [(329, 0), (245, 0), (240, 90), (228, 118), (234, 127), (243, 160), (260, 160), (329, 100)], 329),
    "boy-cheering": cheering([(0, 0), (90, 0), (88, 90), (98, 118), (97, 127), (90, 161), (74, 160), (0, 100)], [(329, 0), (245, 0), (240, 90), (228, 118), (232, 127), (241, 161), (256, 160), (329, 100)], 329),
    "girl-cheering": cheering([(0, 0), (58, 0), (61, 56), (52, 78), (99, 126), (96, 160), (76, 160), (0, 90)], [(318, 0), (262, 0), (259, 56), (268, 78), (224, 126), (229, 160), (246, 160), (318, 90)], 318, True),
    "ana-laughing": Figure("She shakes her raised fist in the air.", [Piece([(0, 0), (46, 0), (42, 34), (39, 55), (52, 84), (67, 124), (66, 134), (56, 157), (40, 146), (0, 110)],
                                  [Bend((48, 120), (30, 50), 34, swing(6, 6, 0, 1)), Bend((30, 42), (26, 14), 14, swing(0, 6, 0.12))])], 0.8, 18, (6, 10, 0, 0)),
    "child-with-hands": Figure(
        "He waves both hands.",
        [Piece([(0, 200), (240, 200), (300, 430), (290, 470), (170, 640), (30, 640), (0, 500)], [Bend((112, 585), (135, 430), 90, swing(0, 11))]),
         Piece([(1045, 200), (805, 200), (745, 430), (755, 470), (870, 640), (1015, 640), (1045, 500)], [Bend((933, 585), (910, 430), 90, swing(0, -11))])],
        1.0, 20, (50, 0, 50, 0), size=0.5),
    "handshake": Figure("The two hands shake up and down.", [], 1.0, 20, (0, 14, 0, 16), field=lambda x, y, t: (0 * x, 11 * math.sin(TAU * t) * np.sin(math.pi * np.clip(x / 490, 0, 1)) ** 1.2)),
    "juggle": Figure(
        "Three balls fly round from hand to hand.",
        [Piece([(0, 130), (46, 145), (46, 172), (68, 200), (66, 236), (30, 236), (0, 175)], [Bend((50, 205), (32, 165), 24, swing(0, 6, 0, 3))]),
         Piece([(239, 130), (192, 145), (192, 172), (178, 200), (172, 236), (210, 236), (239, 175)], [Bend((190, 205), (207, 165), 24, swing(0, -6, 0.5, 3))]),
         ball(41, 74, 22, 0.0), ball(121, 23, 22, 1 / 3), ball(194, 76, 22, 2 / 3)],
        2.4, 36, (6, 8, 6, 0)),
    "talking": Figure(
        "The mouth moves and sound comes out in waves.",
        [sound([(355, 230), (368, 232), (382, 262), (366, 292), (355, 290)], 0.0), sound([(378, 218), (392, 220), (404, 260), (386, 304), (372, 300), (388, 262)], 0.16), sound([(398, 200), (412, 204), (431, 262), (408, 318), (394, 312), (410, 262)], 0.32)],
        1.0, 20, field=lambda x, y, t: (0 * x, -4.5 * (0.5 - 0.5 * math.cos(TAU * 2 * t)) * np.exp(-(((x - 318) / 26) ** 2) - ((y - 272) / 15) ** 2))),
}


# ── Working it out ───────────────────────────────────────────────────────────

def soften(a, r: float):
    return np.asarray(Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r * FINE))).astype(np.float32) / 255


def polygon(points: Sequence[Point], shape, x0: float, y0: float, soft: float = 0.4):
    m = Image.new("L", (shape[1], shape[0]))
    ImageDraw.Draw(m).polygon([((x - x0) * FINE, (y - y0) * FINE) for x, y in points], fill=255)
    return soften(np.asarray(m).astype(np.float32) / 255, soft)


def take(art, x, y):
    """The colours at places (x, y) of the still, in its own pixels. `take.origin` is the place of the first pixel of `art`."""
    x0, y0 = take.origin
    h, w = art.shape[:2]
    u, v = np.clip((x - x0) * FINE, 0, w - 1.001), np.clip((y - y0) * FINE, 0, h - 1.001)
    i, j = u.astype(int), v.astype(int)
    f, g = (u - i)[..., None], (v - j)[..., None]
    return (art[j, i] * (1 - f) + art[j, i + 1] * f) * (1 - g) + (art[j + 1, i] * (1 - f) + art[j + 1, i + 1] * f) * g


def bent(piece: Piece, x, y, t: float):
    """Where in the still each spot of the moved piece comes from. The spots at the far end pass every joint, so they are undone from the last back."""
    def undo(b: Bend, x, y):
        a = math.radians(b.degrees(t))
        dx, dy = b.toward[0] - b.joint[0], b.toward[1] - b.joint[1]
        n = math.hypot(dx, dy)
        qx, qy = x, y
        for _ in range(6):
            along = ((qx - b.joint[0]) * dx + (qy - b.joint[1]) * dy) / n
            k = a * smooth(along / b.soft + 0.5)
            c, s, ex, ey = np.cos(k), np.sin(k), x - b.joint[0], y - b.joint[1]
            qx, qy = b.joint[0] + c * ex + s * ey, b.joint[1] - s * ex + c * ey
        return qx, qy

    if piece.slide:
        dx, dy = piece.slide(t)
        x, y = x - dx, y - dy
    for b in piece.bends:
        x, y = undo(b, x, y)
    return x, y


def over(top, under):
    return top + under * (1 - top[..., 3:])


def moments(figure: Figure, still: Image.Image) -> list[Image.Image]:
    left, up, right, down = figure.room
    W, H = still.width + left + right, still.height + up + down
    page = Image.new("RGBA", (W, H))
    page.paste(still, (left, up))
    art = np.asarray(page.resize((W * FINE, H * FINE), Image.LANCZOS)).astype(np.float32) / 255
    art[..., :3] *= art[..., 3:]
    take.origin = (-left, -up)
    gy, gx = np.mgrid[0:H * FINE, 0:W * FINE].astype(np.float32) / FINE
    x, y = gx - left, gy - up
    free, body, tops = np.ones(x.shape, np.float32), art, []
    for p in figure.pieces:
        m = polygon(p.outline, x.shape, -left, -up) * free
        free = np.minimum(free - m, 1 - polygon(p.around, x.shape, -left, -up)) if p.around else free - m
        tops.append(art * m[..., None])
    body = art * free[..., None]
    for p, top in zip(figure.pieces, tops):
        if p.keep_below:
            k = polygon(p.keep_below, x.shape, -left, -up, 0.7)[..., None]
            body = over(body, top * k)
    fill = None
    if figure.behind:
        colour, on = figure.behind(art, x, y)
        fill = colour * on[..., None]
    out = []
    for f in range(figure.frames):
        t = f / figure.frames
        now = body
        if fill is not None:
            now = over(now, fill)
        for p, top in zip(figure.pieces, tops):
            now = over(take(top, *bent(p, x, y, t)) * p.shown(t), now)
        if figure.field:
            dx, dy = figure.field(x, y, t)
            now = take(now, x - dx, y - dy)
        rgb = np.where(now[..., 3:] > 1e-3, now[..., :3] / np.maximum(now[..., 3:], 1e-3), 0)
        whole = Image.fromarray((np.clip(np.concatenate([rgb, now[..., 3:]], -1), 0, 1) * 255).round().astype(np.uint8))
        out.append(whole.resize((round(W * figure.size), round(H * figure.size)), Image.LANCZOS))
    return out


def film(figure: Figure, frames: list[Image.Image]) -> bytes:
    data = io.BytesIO()
    frames[0].save(data, "WEBP", save_all=True, append_images=frames[1:], duration=round(1000 * figure.seconds / figure.frames), loop=0, quality=76, alpha_quality=70, method=4)
    return data.getvalue()


def look(frames: list[Image.Image]) -> Image.Image:
    w, h = frames[0].size
    sheet = Image.new("RGBA", (w * 4, h * 2), NIGHT)
    for k in range(8):
        sheet.alpha_composite(frames[k * len(frames) // 8], (k % 4 * w, k // 4 * h))
    return sheet.convert("RGB")


def make(name: str, still: dict) -> tuple[list[Image.Image], bytes]:
    frames = moments(FIGURES[name], Image.open(LIBRARY / still["file"]).convert("RGBA"))
    return frames, film(FIGURES[name], frames)


def main() -> None:
    ask = argparse.ArgumentParser()
    ask.add_argument("ids", nargs="*")
    ask.add_argument("--keep", action="store_true")
    said = ask.parse_args()
    if unknown := set(said.ids) - set(FIGURES):
        raise SystemExit(f"no movement for {', '.join(sorted(unknown))}: add it to FIGURES")
    index_file = LIBRARY / "index.json"
    rows = {p["id"]: p for p in json.loads(index_file.read_text("utf8"))["pictures"]}
    PREVIEWS.mkdir(parents=True, exist_ok=True)
    made: dict[str, dict] = {}
    names = said.ids or list(FIGURES)
    stills = [rows[f"{name}-drawing"]["forms"]["drawing"] for name in names]
    with ProcessPoolExecutor() as pool:
        films = list(pool.map(make, names, stills))
    for name, still, (frames, data) in zip(names, stills, films):
        figure = FIGURES[name]
        kb = len(data) // 1024
        (PREVIEWS / f"{name}-moving.webp").write_bytes(data)
        look(frames).save(PREVIEWS / f"{name}-moving.jpg", quality=88)
        print(f"{'NO  ' if kb > MAX_KB else 'ok  '}{name}: {frames[0].width}x{frames[0].height}, {kb} KB")
        if kb > MAX_KB:
            continue
        left, up, right, down = figure.room
        w, h = still["width"], still["height"]
        # `box`: the moving picture's place, in pixels of the still one, which drawing-moving.mjs reads.
        made[f"{name}-drawing"] = {"file": f"{hashlib.sha256(data).hexdigest()[:16]}.webp", "width": frames[0].width, "height": frames[0].height,
                                   "box": [-left, -up, w + left + right, h + up + down], "data": data, "moves": figure.moves}
    if not said.keep:
        return
    # The catalog is written by one script at a time (drawing-make.mjs uses the same lock).
    lock = LIBRARY / ".lock"
    for _ in range(600):
        try:
            lock.mkdir()
            break
        except FileExistsError:
            time.sleep(0.1)
    else:
        raise SystemExit(f"{lock} is left from a run that stopped: delete it")
    try:
        index = json.loads(index_file.read_text("utf8"))
        for p in index["pictures"]:
            if form := made.get(p["id"]):
                (LIBRARY / form["file"]).write_bytes(form.pop("data"))
                p["moves"] = form.pop("moves")
                p["forms"]["moving"] = form
        index_file.write_text(json.dumps(index, ensure_ascii=False, indent=1) + "\n", "utf8")
        used = {f["file"] for p in index["pictures"] for f in p["forms"].values()}
        for f in LIBRARY.glob("*.webp"):
            if f.name not in used:
                f.unlink()
    finally:
        lock.rmdir()


if __name__ == "__main__":
    main()
