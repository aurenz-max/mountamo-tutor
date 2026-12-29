"""The stored picture library: what finds a picture, what does not, and what is written down about a miss."""
import asyncio
import json
import re

import numpy as np
import pytest
from PIL import Image

from app.services import picture_maker
from app.services.picture_library import LIBRARY_DIR, PictureLibrary


def entry(id_, words, emoji=(), **more):
    return {"id": id_, "words": words, "emoji": list(emoji), "forms": {"photo": {"file": f"{id_}.webp", "width": 9, "height": 6}}, **more}


@pytest.fixture
def library(tmp_path):
    folder = tmp_path / "pictures"
    folder.mkdir()
    pictures = [entry("fox", ["fox"], ["🦊"]), entry("bat-animal", ["bat"], ["🦇"], two_meanings=True),
                entry("bat-sport", ["bat", "baseball bat"], ["🏏", "⚾"], two_meanings=True)]
    (folder / "index.json").write_text(json.dumps({"pictures": pictures}), encoding="utf-8")
    return PictureLibrary((folder, tmp_path / "made"), tmp_path / "made")


@pytest.mark.parametrize("word,emoji,found", [
    ("fox", None, "fox"), ("A Fox", "🦊", "fox"), ("foxglove", None, None), ("foxes", None, None),
    ("bat", "🦇", "bat-animal"), ("bat", "⚾\ufe0f", "bat-sport"), ("bat", None, None), ("bat", "🦊", None),
])
def test_only_an_exact_word_with_one_meaning_finds_a_picture(library, word, emoji, found):
    picture = library.find(word, emoji)
    assert (picture and picture["id"]) == found


def test_a_lesson_on_a_words_sounds_gets_only_a_picture_called_by_it(tmp_path):
    (tmp_path / "index.json").write_text(json.dumps({"pictures": [entry("cup-1", ["cup", "drinking glass"], named="Drinking glass"), entry("cup-2", ["cup"], named="Blue cup"),
        entry("dog-1", ["dog"], named="Golden retriever"), entry("pop-1", ["pop"], named="Popcorn"), entry("mail-1", ["mail", "letter", "envelope"], named="Closed envelope")]}), encoding="utf-8")
    library = PictureLibrary((tmp_path,), tmp_path / "made")
    assert len(library.all_of("cup")) == 2
    assert [p["id"] for p in library.all_of("cup", exact=True)] == ["cup-2"]
    assert library.find("dog", exact=True) and not library.find("pop", exact=True) and not library.find("mail", exact=True)


def test_only_listed_files_are_served(library):
    assert library.file("fox.webp") == library.folders[0] / "fox.webp"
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
    assert all(len({bool(p.get("two_meanings")) for p in ps}) == 1 for ps in owners.values())


def sheet(*boxes):
    pixels = np.zeros((1024, 1536, 4), dtype=np.uint8)
    for left, top, right, bottom in boxes:
        pixels[top:bottom, left:right] = (200, 40, 40, 255)
    return Image.fromarray(pixels, "RGBA")


def test_a_sheet_is_cut_into_whole_things():
    # The second reaches over the grid line at x = 512 and must keep its tail.
    first, second, third = picture_maker.cut(sheet((100, 100, 300, 300), (490, 150, 900, 350)), 3)
    assert first.size == (208, 208) or max(first.size) <= picture_maker.OBJECT_EDGE
    assert abs(second.width / second.height - 410 / 200) < 0.1
    assert third is None


def test_two_things_that_touch_are_both_refused():
    assert picture_maker.cut(sheet((100, 100, 900, 300)), 2) == [None, None]


@pytest.mark.parametrize("names,right", [(["Red dump truck"], True), (["truck"], False), (["lorry", "dump trucks"], True)])
def test_a_picture_must_be_named_by_its_word(names, right):
    assert picture_maker.named_right({"words": ["dump truck"]}, names) is right


def test_kept_pictures_match_their_specs():
    specs = {s["id"]: s for f in (LIBRARY_DIR.parents[1] / "scripts" / "picture_specs").glob("*.json") for s in json.loads(f.read_text(encoding="utf-8"))}
    for p in json.loads((LIBRARY_DIR / "index.json").read_text(encoding="utf-8"))["pictures"]:
        if p["id"] not in specs:  # made on demand, then shipped
            continue
        assert {k: v for k, v in p.items() if k not in ("forms", "named", "source")} == picture_maker.words_of(specs[p["id"]])


# ── On demand ──

SPEC = {"refuse": "", "look": "photo", "subject": "a blue crane", "moment": "", "view": "", "parts": ["a boom"], "setting": "", "other_names": [],
        "also_named": [], "two_meanings": False, "category": "vehicle", "clue": "it lifts heavy things up high", "stand_in": "🏗️"}


@pytest.fixture
def shop(library, monkeypatch):
    """The workshop with OpenAI stood in for: `made` lists what was drawn, `spec` is what the writer answers."""
    class Fake(picture_maker.Maker):
        async def ask(self, text, schema, picture=None):
            shop.asked.append(text)
            return {**SPEC, **shop.spec}

        async def photo(self, spec):
            self.usd += 0.5
            shop.made.append(spec["id"])
            return Image.new("RGB", (60, 40), (len(shop.made) * 9, 80, 80))

        async def check(self, spec, picture):
            return spec["words"][0], shop.problems

    monkeypatch.setattr(picture_maker, "Maker", Fake)
    shop = picture_maker.Workshop(library)
    shop.made, shop.asked, shop.spec, shop.problems, shop.limit = [], [], {}, [], 5.0
    shop._settings = lambda: ("key", shop.limit)

    async def get(*words):
        started = shop.order([{"word": w, "emoji": e} for w, e in words])
        await shop.wait([w for w, _ in words], 20)
        return started
    shop.get = lambda *words: asyncio.run(get(*words))
    return shop


def test_a_missing_picture_is_made_once_and_kept(shop):
    assert shop.get(("crane", None), ("crane", None)) == ["crane", "crane"]
    assert shop.made == ["crane-1"]
    kept = PictureLibrary(shop.library.folders, shop.library.made).find("crane")
    assert kept["lesson"]["category"] == "vehicle" and shop.library.file(kept["forms"]["photo"]["file"]).exists()
    assert shop.left_today() == 4.5


def test_another_picture_of_a_thing_is_a_different_one_and_the_least_shown_comes_first(shop):
    shop.get(("crane", None))
    shop.library.showed([shop.library.find("crane")])
    shop.get(("crane", None))
    assert "We have: a blue crane" in shop.asked[-1]
    assert [p["id"] for p in shop.library.all_of("crane")] == ["crane-2", "crane-1"]
    assert len({json.dumps(p["lesson"]) for p in shop.library.all_of("crane")}) == 1


@pytest.mark.parametrize("word", ["Mia", "my dog's 3 toys", ""])
def test_a_possible_name_is_never_sent_out(shop, word):
    assert shop.get((word, None)) == [] and shop.asked == []


@pytest.mark.parametrize("spec", [{"refuse": "a feeling"}, {"two_meanings": True}])
def test_a_refused_word_is_not_asked_about_again(shop, spec):
    shop.spec = spec
    shop.get(("happy", None))
    assert shop.get(("happy", None)) == [] and shop.made == [] and len(shop.asked) == 1


def test_why_a_word_was_refused_is_kept_and_an_unclear_word_is_not_locked_for_a_week(shop):
    shop.spec = {"two_meanings": True}
    shop.get(("crane", None))
    # Kept beside the pictures (state.json), so it outlives a restart.
    again = PictureLibrary(shop.library.folders, shop.library.made).state()
    assert again["refusals"][-1] == {"day": picture_maker._today(), "word": "crane", "why": "two meanings and no emoji to choose", "kind": "unclear"}
    assert "crane" not in again.get("refused", {})
    # The same word with an emoji to settle which one may be made at once.
    shop.spec = {}
    assert shop.get(("crane", "\U0001f3d7")) == ["crane"] and shop.made == ["crane-1"]
    shop.spec = {"refuse": "a feeling"}
    shop.get(("happy", None))
    assert shop.library.state()["refusals"][-1]["why"] == "a feeling" and "happy" in shop.library.state()["refused"]


def test_a_picture_that_fails_its_check_is_not_kept(shop):
    shop.problems = ["it has five wheels"]
    shop.get(("crane", None))
    assert shop.made == ["crane-1", "crane-1"] and shop.library.find("crane") is None


def test_nothing_is_made_past_the_daily_limit(shop):
    shop.limit = 0.5
    shop.get(("crane", None))
    assert shop.get(("barn", None)) == [] and shop.made == ["crane-1"]


def test_find_says_what_is_wanted_and_make_answers_when_it_is_kept(shop, monkeypatch):
    from app.api.endpoints import pictures as endpoint
    monkeypatch.setattr(endpoint, "picture_library", shop.library)
    monkeypatch.setattr(endpoint, "workshop", shop)
    asks = lambda *words: endpoint.PictureAsks(items=[{"word": w} for w in words])  # noqa: E731

    async def lesson():
        first = await endpoint.find_pictures(asks("fox", "Crane", "crane"), {})
        assert first["wanted"] == [False, True, True] and first["making"] == [False, True, True] and shop.made == []
        assert await endpoint.make_pictures(asks("crane"), {}) == {"asked": 1}
        return await endpoint.find_pictures(asks("crane"), {})
    found = asyncio.run(lesson())
    assert shop.made == ["crane-1"] and found["pictures"][0]["id"] == "crane-1" and found["making"] == [False]
