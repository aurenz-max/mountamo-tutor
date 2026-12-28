"""Searching and choosing stored pictures, with the model's answer made up."""
import asyncio
import json
import re
from types import SimpleNamespace

import pytest

from app.services import picture_choice as module
from app.services.picture_choice import PictureChoice
from app.services.picture_library import DRAWN_DIR, PictureLibrary


def entry(id_, word, subject, form="drawing", **more):
    return {"id": id_, "words": [word], "emoji": [], "subject": subject, "forms": {form: {"file": f"{id_}.svg", "width": 9, "height": 6}}, **more}


@pytest.fixture
def shelf(tmp_path):
    for folder, pictures in {
        "drawn": [entry("excavator", "excavator", "a yellow excavator", shows=["digging"]), entry("hammer", "hammer", "a claw hammer", shows=["tools"])],
        "photos": [entry("excavator-photo", "excavator", "a real excavator in a pit", "photo"), entry("kite", "kite", "a red kite", "cutout")],
    }.items():
        (tmp_path / folder).mkdir()
        (tmp_path / folder / "index.json").write_text(json.dumps({"pictures": pictures}), encoding="utf-8")
    return PictureChoice(PictureLibrary((tmp_path / "drawn", tmp_path / "photos", tmp_path / "none"), tmp_path / "made"))


def choose(shelf, monkeypatch, said, needs, **more):
    asked = []

    async def model(key, name, contents, config):
        asked.append(contents)
        return SimpleNamespace(text=said if isinstance(said, str) else json.dumps({"choices": [{"must_show": "", "picture": p} for p in said]}))
    monkeypatch.setattr(module, "openai_generate", model)
    found = asyncio.run(shelf.choose("key", "Building", needs, **more))
    return [p and p["id"] for p in found], asked


def test_search_covers_both_folders_and_ranks_by_meaning(shelf):
    assert [p["id"] for p in shelf.search("digging")] == ["excavator"]
    assert {p["id"] for p in shelf.search("an excavator")} == {"excavator", "excavator-photo"}
    assert [p["id"] for p in shelf.search("excavators", forms=["photo"])] == ["excavator-photo"]
    assert shelf.search("a horse") == []


def test_a_picture_made_for_one_activity_is_never_offered(tmp_path):
    (tmp_path / "index.json").write_text(json.dumps({"pictures": [entry("blank", "child", "a child with a blank face", scene=True)]}), encoding="utf-8")
    library = PictureLibrary((tmp_path,), tmp_path / "made")
    assert library.find("child") is None and library.everything() == [] and library.file("blank.svg")


def test_nothing_fits_is_an_answer(shelf, monkeypatch):
    assert choose(shelf, monkeypatch, ["hammer", "none"], ["a tool", "a horse"])[0] == ["hammer", None]


def test_the_answer_is_held_to_the_catalog(shelf, monkeypatch):
    assert choose(shelf, monkeypatch, ["unicorn", "hammer", "hammer"], ["a", "b", "c"])[0] == [None, "hammer", None]
    assert choose(shelf, monkeypatch, ["hammer"], ["a", "b"])[0] == ["hammer", None]
    assert choose(shelf, monkeypatch, "cut off {", ["a"])[0] == [None]


def test_one_form_only_offers_that_form(shelf, monkeypatch):
    found, asked = choose(shelf, monkeypatch, ["kite"], ["a toy"], forms=["cutout"])
    assert found == ["kite"] and "hammer" not in asked[0]
    assert choose(shelf, monkeypatch, ["kite"], ["a toy"], forms=["moving"]) == ([None], [])  # nothing to choose from, so nothing is spent


def test_cards_shown_together_are_all_drawings_or_all_photographs(shelf):
    library, both = shelf.library, [{"word": "excavator"}]
    assert library.drawn_suits(both)  # each has one of both kinds, so they take turns
    library.showed([library.find("excavator", drawn=True)])
    assert not library.drawn_suits(both)
    assert library.drawn_suits([*both, {"word": "hammer"}])  # the hammer has no photograph
    assert not library.drawn_suits([*both, {"word": "kite"}]) and not library.drawn_suits([])
    assert library.find("hammer", drawn=False) is None


@pytest.mark.parametrize("things,said,words,ordered", [
    (["excavator", "hammer"], [], ["excavator", "hammer"], []),  # both drawn: nothing made
    (["kite", "digging machine"], ["excavator-photo"], ["kite", "excavator"], []),  # the shelf has it under another name
    (["digging machine", "kite"], ["excavator-photo"], ["excavator", "kite"], []),
    (["kite", "horse"], ["none"], ["kite"], ["horse"]),
    (["kite", "hammer"], ["none"], ["kite"], []),  # we have drawn a hammer, so no photograph of one is bought
    (["hammer", "kite"], ["none"], ["kite"], ["hammer"]),  # unless the lesson is about hammers
])
def test_a_lesson_looks_on_the_shelf_before_anything_is_made(shelf, monkeypatch, things, said, words, ordered):
    from app.api.endpoints import pictures as endpoint
    for word in ("excavator", "hammer", "kite"):
        for p in shelf.library.all_of(word):
            p["lesson"] = {"category": "thing", "clue": "a clue", "stand_in": "*"}
    made = []

    async def things_for(topic, count):
        return [{"word": t, "emoji": ""} for t in things]

    async def wait(words, seconds):
        return None
    monkeypatch.setattr(endpoint, "workshop", SimpleNamespace(things_for=things_for, order=lambda want: made.extend(t["word"] for t in want), wait=wait))
    monkeypatch.setattr(endpoint, "picture_library", shelf.library)
    monkeypatch.setattr(endpoint, "picture_choice", shelf)
    monkeypatch.setattr(endpoint.settings, "OPENAI_API_KEY", "key")
    choose(shelf, monkeypatch, said, [])
    answer = asyncio.run(endpoint.pictures_for_lesson(endpoint.LessonAsk(topic="things"), {}))
    assert [w["word"] for w in answer["words"]] == words and made == ordered
    kinds = {"drawing" in w["picture"] for w in answer["words"] + answer["others"]}
    assert len(kinds) == 1


def test_the_drawn_library_is_whole_and_safe():
    folder = DRAWN_DIR
    pictures = json.loads((folder / "index.json").read_text(encoding="utf-8"))["pictures"]
    files = {f["file"] for p in pictures for f in p["forms"].values()}
    assert files == {f.name for f in [*folder.glob("*.svg"), *folder.glob("*.webp")]}
    assert all(p["named"] and p["parts"] and "drawing" in p["forms"] for p in pictures)
    # People are pictures from the image model, and a movement too heavy for an SVG is filmed. Everything else is an SVG of ours.
    made = {f["file"] for p in pictures for form, f in p["forms"].items() if p["source"]["kind"] == "made" or (form == "moving" and f["file"].endswith(".webp"))}
    for name in made:
        assert re.fullmatch(r"[0-9a-f]{16}\.webp", name)
        assert (folder / name).read_bytes()[8:12] == b"WEBP"
    for name in files - made:
        svg = (folder / name).read_text(encoding="utf-8")
        assert re.fullmatch(r"[0-9a-f]{16}\.svg", name)
        assert not re.search(r"<script|<image|<foreignObject|\son\w+=|(?:href|src)=(?!\x22#)|url\((?!#)", svg, re.I)
        assert ("@keyframes" in svg) == ("prefers-reduced-motion" in svg)
