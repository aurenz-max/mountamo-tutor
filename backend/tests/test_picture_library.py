"""The stored picture library: what finds a picture, what does not, and what is written down about a miss."""
import json
import re

import numpy as np
import pytest
from PIL import Image

from app.services.picture_library import LIBRARY_DIR, PictureLibrary
from scripts import make_pictures


def entry(id_, words, emoji=(), **more):
    return {"id": id_, "words": words, "emoji": list(emoji), "forms": {"photo": {"file": f"{id_}.webp", "width": 9, "height": 6}}, **more}


@pytest.fixture
def library(tmp_path):
    folder = tmp_path / "pictures"
    folder.mkdir()
    pictures = [entry("fox", ["fox"], ["🦊"]), entry("bat-animal", ["bat"], ["🦇"], two_meanings=True),
                entry("bat-sport", ["bat", "baseball bat"], ["🏏", "⚾"], two_meanings=True)]
    (folder / "index.json").write_text(json.dumps({"pictures": pictures}), encoding="utf-8")
    return PictureLibrary(folder, tmp_path / "wanted.json")


@pytest.mark.parametrize("word,emoji,found", [
    ("fox", None, "fox"), ("A Fox", "🦊", "fox"), ("foxglove", None, None), ("foxes", None, None),
    ("bat", "🦇", "bat-animal"), ("bat", "⚾\ufe0f", "bat-sport"), ("bat", None, None), ("bat", "🦊", None),
])
def test_only_an_exact_word_with_one_meaning_finds_a_picture(library, word, emoji, found):
    picture = library.find(word, emoji)
    assert (picture and picture["id"]) == found


def test_a_miss_is_counted_without_names(library):
    library.want([{"word": "kite", "emoji": "🪁"}, {"word": "kite", "emoji": None}, {"word": "Mia", "emoji": None}, {"word": "my dog's 3 toys", "emoji": None}])
    assert json.loads(library.wanted_file.read_text(encoding="utf-8")) == {"kite": {"count": 2, "emoji": ["🪁"]}}


def test_only_listed_files_are_served(library):
    assert library.file("fox.webp") == library.folder / "fox.webp"
    assert library.file("../index.json") is None
    assert library.file("index.json") is None


def test_the_kept_library_is_whole():
    pictures = json.loads((LIBRARY_DIR / "index.json").read_text(encoding="utf-8"))["pictures"]
    files = {f["file"] for p in pictures for f in p["forms"].values()}
    assert files == {f.name for f in LIBRARY_DIR.glob("*.webp")}
    assert all(re.fullmatch(r"[0-9a-f]{16}\.webp", f) for f in files)
    owners = {}
    for p in pictures:
        for w in p["words"]:
            owners.setdefault(w, []).append(p)
    assert all(len(ps) == 1 or all(p.get("two_meanings") for p in ps) for ps in owners.values())


def sheet(*boxes):
    pixels = np.zeros((1024, 1536, 4), dtype=np.uint8)
    for left, top, right, bottom in boxes:
        pixels[top:bottom, left:right] = (200, 40, 40, 255)
    return Image.fromarray(pixels, "RGBA")


def test_a_sheet_is_cut_into_whole_things():
    # The second reaches over the grid line at x = 512 and must keep its tail.
    first, second, third = make_pictures.cut(sheet((100, 100, 300, 300), (490, 150, 900, 350)), 3)
    assert first.size == (208, 208) or max(first.size) <= make_pictures.OBJECT_EDGE
    assert abs(second.width / second.height - 410 / 200) < 0.1
    assert third is None


def test_two_things_that_touch_are_both_refused():
    assert make_pictures.cut(sheet((100, 100, 900, 300)), 2) == [None, None]


@pytest.mark.parametrize("names,right", [(["Red dump truck"], True), (["truck"], False), (["lorry", "dump trucks"], True)])
def test_a_picture_must_be_named_by_its_word(names, right):
    assert make_pictures.named_right({"words": ["dump truck"]}, names) is right
