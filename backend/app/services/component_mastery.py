"""Component mastery: per-student tallies one level below the subskill.

A component is a small part a subskill is made of (a letter-sound pair, a single
math fact). The frontend owns what the kinds are and how a session's work maps
onto component ids (my-tutoring-app .../service/componentMastery). This module
knows neither: it cleans the rows a submission carries and folds them into
counters keyed by (kind, id). No primitive and no subject is named here.

Storage (FirestoreService):
  L0  attempt doc field `component_evidence`: [{kind, id, attempts, correct, mixed?}]
  L2  students/{sid}/component_mastery/{kind}:
        {kind, student_id, updated_at,
         components: {id: {attempts, correct, last_at, mixed?}}}
  `mixed` is what was answered in its place: {other: count}.
The L2 doc is incremented inside save_attempt and is rebuildable from L0 by
scripts/backfill_component_mastery.py.

The tallies are a read model. They never select a lesson, set a mastery gate
or feed calibration.
"""

import re
from typing import Any, Dict, List

KIND_PATTERN = re.compile(r"^[a-z][a-z0-9_]{0,31}$")
MAX_ROWS = 200
MAX_ID_LENGTH = 40
MAX_COUNT = 1000
MAX_MIXED = 12


def _clean_mixed(raw: Any, wrong: int) -> Dict[str, int]:
    """{other: count} of a row's wrong answers; {} when malformed or more than the row got wrong."""
    if not isinstance(raw, dict) or not raw or len(raw) > MAX_MIXED:
        return {}
    for other, n in raw.items():
        if not isinstance(other, str) or not other or len(other) > MAX_ID_LENGTH or not other.isprintable():
            return {}
        if isinstance(n, bool) or not isinstance(n, int) or n < 1:
            return {}
    return dict(raw) if sum(raw.values()) <= wrong else {}


MAX_TRIES = 40
MAX_ABOUT = 12
_TRY_WORDS = ("ask", "letter", "word", "by", "picked")
_TRY_LINES = {"asked": 300, "gave": 160}
_TRY_NUMBERS = {"seconds": 3600, "outOf": 100, "moves": 1000, "needed": 1000}
ABOUT_PATTERN = re.compile(r"^[a-z]+:[A-Za-z0-9:._-]{1,80}$")


def clean_part_tries(raw: Any) -> List[Dict[str, Any]]:
    """What each problem of an activity asked and the child's first answer, as the frontend recorded it.

    Stored on the attempt as `part_tries` so an answer about a child can show the tries behind it. `about` holds the
    ids of what the problem was about; the frontend owns what they mean (lumina/service/tries/about.ts). A try needs
    `right` and something it is about: an id, a letter or a word. Anything malformed is dropped.
    """
    out: List[Dict[str, Any]] = []
    for t in raw[:MAX_TRIES] if isinstance(raw, list) else []:
        if not isinstance(t, dict) or not isinstance(t.get("right"), bool):
            continue
        kept: Dict[str, Any] = {k: t[k] for k in _TRY_WORDS
                                if isinstance(t.get(k), str) and 0 < len(t[k]) <= MAX_ID_LENGTH and t[k].isprintable()}
        about = t.get("about")
        ids = [a for a in about[:MAX_ABOUT] if isinstance(a, str) and ABOUT_PATTERN.match(a)] if isinstance(about, list) else []
        if not ids and not ("ask" in kept and ("letter" in kept or "word" in kept)):
            continue
        if ids:
            kept["about"] = ids
        for k, longest in _TRY_LINES.items():
            if isinstance(t.get(k), str) and t[k].strip():
                kept[k] = t[k].strip()[:longest]
        kept["right"] = t["right"]
        for k in ("helped", "told"):
            if t.get(k) is True:
                kept[k] = True
        for k, most in _TRY_NUMBERS.items():
            v = t.get(k)
            if isinstance(v, int) and not isinstance(v, bool) and 0 <= v <= most:
                kept[k] = v
        out.append(kept)
    return out


def first_responses(content: Any) -> List[Dict[str, Any]]:
    """The first answer to each problem, from the work a review keeps (`problem_content`).

    Every activity on the shared teaching screen saves `learningResponses` (what was asked, wanted and given) beside
    `teachingAttempts` (the same answers in the same order, with the help given). Read for activities that saved no
    tries of their own. No activity is named here.
    """
    work = content.get("student_work") if isinstance(content, dict) else None
    rows = work.get("learningResponses") if isinstance(work, dict) else None
    if not isinstance(rows, list):
        return []
    attempts = work.get("teachingAttempts")
    if not isinstance(attempts, list) or len(attempts) != len(rows):
        attempts = [{}] * len(rows)
    out: Dict[str, Dict[str, Any]] = {}
    for row, attempt in zip(rows[:200], attempts):
        if not isinstance(row, dict) or not isinstance(row.get("itemId"), str) or row["itemId"] in out:
            continue
        attempt = attempt if isinstance(attempt, dict) else {}
        if attempt.get("practice"):
            continue
        helped = bool(attempt.get("assisted") or attempt.get("levers") or attempt.get("answerExposure") not in (None, "none"))
        out[row["itemId"]] = {
            "item": row["itemId"],
            "asked": str(row.get("challenge") or "")[:300],
            "wanted": str(row.get("expected") or "")[:160],
            "gave": str(attempt.get("response") or row.get("observed") or "")[:160],
            "by": "said" if row.get("source") == "voice" else "picked",
            "right": row.get("verdict") == "affirmed",
            **({"helped": True} if helped else {}),
        }
    return list(out.values())[:MAX_TRIES]


def add_mixed(entry: Dict[str, Any], mixed: Dict[str, int]) -> None:
    """Add a row's mix-ups to a tally entry; an entry with none has no `mixed` key."""
    for other, n in mixed.items():
        at = entry.setdefault("mixed", {})
        at[other] = at.get(other, 0) + n


def clean_component_evidence(raw: Any) -> List[Dict[str, Any]]:
    """The valid rows of a submission's component evidence; a bad row is dropped.

    A row needs a kind matching KIND_PATTERN, a printable id of at most
    MAX_ID_LENGTH characters, 1 <= attempts <= MAX_COUNT and
    0 <= correct <= attempts. Rows for the same (kind, id) are added together.
    A malformed `mixed` is dropped and its row kept.
    """
    if not isinstance(raw, list):
        return []
    merged: Dict[tuple, Dict[str, Any]] = {}
    for row in raw[:MAX_ROWS]:
        if not isinstance(row, dict):
            continue
        kind, cid = row.get("kind"), row.get("id")
        attempts, correct = row.get("attempts"), row.get("correct")
        if not isinstance(kind, str) or not KIND_PATTERN.match(kind):
            continue
        if not isinstance(cid, str) or not cid or len(cid) > MAX_ID_LENGTH or not cid.isprintable():
            continue
        if isinstance(attempts, bool) or isinstance(correct, bool):
            continue
        if not isinstance(attempts, int) or not isinstance(correct, int):
            continue
        if not (1 <= attempts <= MAX_COUNT) or not (0 <= correct <= attempts):
            continue
        entry = merged.setdefault((kind, cid), {"kind": kind, "id": cid, "attempts": 0, "correct": 0})
        entry["attempts"] += attempts
        entry["correct"] += correct
        add_mixed(entry, _clean_mixed(row.get("mixed"), attempts - correct))
    return list(merged.values())


def tally_by_kind(rows: List[Dict[str, Any]]) -> Dict[str, Dict[str, Dict[str, Any]]]:
    """Cleaned rows as {kind: {id: {attempts, correct, mixed?}}}."""
    out: Dict[str, Dict[str, Dict[str, Any]]] = {}
    for row in rows:
        entry = out.setdefault(row["kind"], {}).setdefault(row["id"], {"attempts": 0, "correct": 0})
        entry["attempts"] += row["attempts"]
        entry["correct"] += row["correct"]
        add_mixed(entry, row.get("mixed") or {})
    return out


MAX_PACKET_COMPONENTS = 400


def packet_components(docs: List[Dict[str, Any]]) -> Dict[str, Dict[str, List[int]]]:
    """Stored tallies as the launch packet carries them: {kind: {id: [attempts, correct]}}.

    Every kind is passed through; which kinds a generator reads, and how, is the
    frontend's. A malformed entry is dropped. Each kind keeps its
    MAX_PACKET_COMPONENTS most-read ids.
    """
    out: Dict[str, Dict[str, List[int]]] = {}
    for doc in docs:
        kind, comps = doc.get("kind"), doc.get("components")
        if not isinstance(kind, str) or not KIND_PATTERN.match(kind) or not isinstance(comps, dict):
            continue
        rows = []
        for cid, entry in comps.items():
            if not isinstance(cid, str) or not cid or len(cid) > MAX_ID_LENGTH or not isinstance(entry, dict):
                continue
            attempts, correct = entry.get("attempts"), entry.get("correct")
            if isinstance(attempts, bool) or isinstance(correct, bool):
                continue
            if not isinstance(attempts, int) or not isinstance(correct, int) or not (0 <= correct <= attempts) or attempts < 1:
                continue
            rows.append((cid, attempts, correct))
        rows.sort(key=lambda r: -r[1])
        if rows:
            out[kind] = {cid: [a, c] for cid, a, c in rows[:MAX_PACKET_COMPONENTS]}
    return out
