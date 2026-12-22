"""Searching and choosing stored pictures, with the model's answer made up."""
import asyncio
import json
import re
from types import SimpleNamespace

import pytest

from app.services import picture_choice as module
from app.services.picture_choice import FOLDERS, PictureChoice


def entry(id_, word, subject, form="drawing", **more):
    return {"id": id_, "words": [word], "emoji": [], "subject": subject, "forms": {form: {"file": f"{id_}.svg", "width": 9, "height": 6}}, **more}


@pytest.fixture
def shelf(tmp_path):
    for folder, pictures in {
        "drawn": [entry("excavator", "excavator", "a yellow excavator", shows=["digging"]), entry("hammer", "hammer", "a claw hammer", shows=["tools"])],
        "photos": [entry("excavator", "excavator", "a real excavator in a pit", "photo"), entry("kite", "kite", "a red kite", "cutout")],
    }.items():
        (tmp_path / folder).mkdir()
        (tmp_path / folder / "index.json").write_text(json.dumps({"pictures": pictures}), encoding="utf-8")
    return PictureChoice((tmp_path / "drawn", tmp_path / "photos", tmp_path / "none"))


def choose(shelf, monkeypatch, said, needs, **more):
    asked = []

    async def model(key, name, contents, config):
        asked.append(contents)
        return SimpleNamespace(text=said if isinstance(said, str) else json.dumps({"choices": [{"must_show": "", "picture": p} for p in said]}))
    monkeypatch.setattr(module, "openai_generate", model)
    found = asyncio.run(shelf.choose("key", "Building", needs, **more))
    return [p and p["ref"] for p in found], asked


def test_search_covers_both_folders_and_ranks_by_meaning(shelf):
    assert [p["ref"] for p in shelf.search("digging")] == ["excavator"]
    assert {p["ref"] for p in shelf.search("an excavator")} == {"excavator", "photos/excavator"}
    assert [p["ref"] for p in shelf.search("excavators", form="photo")] == ["photos/excavator"]
    assert shelf.search("a horse") == []


def test_nothing_fits_is_an_answer(shelf, monkeypatch):
    assert choose(shelf, monkeypatch, ["hammer", "none"], ["a tool", "a horse"])[0] == ["hammer", None]


def test_the_answer_is_held_to_the_catalog(shelf, monkeypatch):
    assert choose(shelf, monkeypatch, ["unicorn", "hammer", "hammer"], ["a", "b", "c"])[0] == [None, "hammer", None]
    assert choose(shelf, monkeypatch, ["hammer"], ["a", "b"])[0] == ["hammer", None]
    assert choose(shelf, monkeypatch, "cut off {", ["a"])[0] == [None]


def test_one_form_only_offers_that_form(shelf, monkeypatch):
    found, asked = choose(shelf, monkeypatch, ["kite"], ["a toy"], form="cutout")
    assert found == ["kite"] and "hammer" not in asked[0]
    assert choose(shelf, monkeypatch, ["kite"], ["a toy"], form="moving") == ([None], [])  # nothing to choose from, so nothing is spent


def test_the_drawn_library_is_whole_and_safe():
    folder = FOLDERS[0]
    pictures = json.loads((folder / "index.json").read_text(encoding="utf-8"))["pictures"]
    files = {f["file"] for p in pictures for f in p["forms"].values()}
    assert files == {f.name for f in folder.glob("*.svg")}
    assert all(p["named"] and p["parts"] and "drawing" in p["forms"] for p in pictures)
    for name in files:
        svg = (folder / name).read_text(encoding="utf-8")
        assert re.fullmatch(r"[0-9a-f]{16}\.svg", name)
        assert not re.search(r"<script|<image|<foreignObject|\son\w+=|(?:href|src)=|url\((?!#)", svg, re.I)
        assert ("@keyframes" in svg) == ("prefers-reduced-motion" in svg)
