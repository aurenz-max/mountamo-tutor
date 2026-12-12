"""
Compare the published curriculum with the Marble Skill Taxonomy
(github.com/withmarbleapp/os-taxonomy; ODbL + CC BY-SA 4.0) on standard codes.
Free: no model call, no Firestore, nothing written to the curriculum.

Four outputs, all leads for a person or an authoring run to review:

  gaps          US standards (CCSS maths, CCSS ELA, NGSS) for a grade that no
                subskill of that grade cites. A subskill carries one code, so
                "not cited" is not "not taught": each row also names the
                subskill whose text is nearest, with its similarity.
  kindergarten  Kindergarten subskills have no code. For each, the three
                nearest Kindergarten standards by text. The same matcher is
                scored on Grades 1-5, where the code is known, and that
                accuracy is printed beside the proposals.
  crosswalk     For each subskill with a code, the England, Australia, Ontario
                and India standards that share a Marble topic with it, and per
                framework how many of its primary standards are reached.
  topics        Marble topics (ages up to 11) in maths, English and science
                whose US codes no subskill cites.

Text matching is TF-IDF over words: cheap and literal. It ranks candidates; it
does not decide.

Usage (from backend/):
  git clone --depth 1 https://github.com/withmarbleapp/os-taxonomy <dir>
  venv/Scripts/python -m scripts.curriculum_marble_gap <dir>
"""

from __future__ import annotations

import argparse
import json
import math
import re
from collections import Counter, defaultdict
from datetime import date
from pathlib import Path

from .graph_jev_pilot.marble_check import BACKUP, lumina_keys, marble_key
from .graph_jev_pilot.run_pilot import ROOT

US = {"MATHEMATICS": "ccss-math", "LANGUAGE_ARTS": "ccss-ela", "SCIENCE": "ngss-k5"}
MARBLE_SUBJECT = {"MATHEMATICS": "Mathematics", "LANGUAGE_ARTS": "English", "SCIENCE": "Science"}
GRADES = {"Kindergarten": "K", **{str(i): str(i) for i in range(1, 6)}}
OTHER = {"uk-nc-2013": "England", "acara-v9": "Australia", "the-ontario-curriculum-mathematics-2020": "Ontario maths",
         "the-ontario-curriculum-language-2023": "Ontario language",
         "the-ontario-curriculum-science-and-technology-20": "Ontario science",
         "ncert-fs-2025": "India foundational", "ncert-elementary-learning-outcomes-2017": "India elementary"}
STOP = set("a an and are as at be by for from in is it of on or that the this to with using use students student "
           "focus examples constraints e g such each their they can will when which into than then".split())


def words(text: str) -> list[str]:
    out = []
    for w in re.findall(r"[a-z]+|\d+", (text or "").lower()):
        if w in STOP:
            continue
        for suf in ("ing", "es", "ed", "s"):
            if len(w) > 4 and w.endswith(suf):
                w = w[: -len(suf)]
                break
        out.append(w)
    return out


class Matcher:
    """TF-IDF cosine between a query and a fixed set of documents."""

    def __init__(self, docs: dict[str, str]):
        toks = {k: Counter(words(v)) for k, v in docs.items()}
        df = Counter(w for t in toks.values() for w in t)
        self.idf = {w: math.log((1 + len(toks)) / (1 + n)) + 1 for w, n in df.items()}
        self.vecs = {k: self._vec(t) for k, t in toks.items()}

    def _vec(self, counts: Counter) -> dict[str, float]:
        v = {w: (1 + math.log(c)) * self.idf.get(w, 0.0) for w, c in counts.items()}
        norm = math.sqrt(sum(x * x for x in v.values())) or 1.0
        return {w: x / norm for w, x in v.items()}

    def rank(self, text: str, top: int = 3) -> list[tuple[str, float]]:
        q = self._vec(Counter(words(text)))
        scored = [(k, sum(x * d.get(w, 0.0) for w, x in q.items())) for k, d in self.vecs.items()]
        return sorted(scored, key=lambda s: -s[1])[:top]


def std_grade(slug: str, st: dict) -> str | None:
    """'K' or '1'..'5' for a US standard, else None."""
    code, data = st["code"], st.get("data") or {}
    if slug == "ngss-k5":
        g = code.split("-")[0]
    else:
        g = str(data.get("gradeLevel") or "").replace("Grade ", "").replace("Kindergarten", "K")
    return g if g in GRADES.values() else None


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("taxonomy")
    ap.add_argument("--curriculum", default=str(BACKUP))
    a = ap.parse_args()
    load = lambda p: json.loads(Path(p).read_text(encoding="utf-8"))
    data = Path(a.taxonomy) / "data"
    topics = load(data / "topics.json")["topics"]
    catalogue = {c["slug"]: c for c in load(data / "curriculum-standards.json")["curricula"]}
    by_code = defaultdict(list)  # canonical key -> topics
    for t in topics:
        for s in {marble_key(s) for s in t.get("standards", [])}:
            by_code[s].append(t)
    valid = set(by_code)

    # US standards per subject and grade, sub-letters folded into the parent
    standards: dict[tuple[str, str], dict[str, dict]] = defaultdict(dict)
    for subject, slug in US.items():
        for st in catalogue[slug]["topics"]:
            g = std_grade(slug, st)
            if not g:
                continue
            key = marble_key(st["key"])
            rec = standards[(subject, g)].setdefault(key, {"title": "", "text": ""})
            d = st.get("data") or {}
            if key == st["key"]:
                rec["title"] = d.get("title") or rec["title"]
            rec["text"] += " " + (d.get("description") or "")
    for (subject, g), recs in standards.items():
        for key, rec in recs.items():  # topic text is what lets a codes-only framework (NGSS) be matched
            ts = by_code.get(key, [])
            rec["topics"] = [t["name"] for t in ts]
            rec["match"] = rec["text"] + " " + " ".join(
                f"{t['name']} {t['description']} {' '.join(t.get('evidence', []))}" for t in ts)

    # published subskills
    subs = []
    for grade, gv in load(a.curriculum)["curriculum_published"].items():
        if grade not in GRADES:
            continue
        for subject, sv in gv["subjects"].items():
            if subject not in US:
                continue
            for u in sv["fields"]["curriculum"]:
                for sk in u["skills"]:
                    for ss in sk["subskills"]:
                        raw = ss.get("standards_alignment")
                        subs.append({"subject": subject, "grade": GRADES[grade], "id": ss["subskill_id"],
                                     "skill": sk["skill_description"], "text": ss["subskill_description"],
                                     "code": raw, "keys": sorted(lumina_keys(raw, valid | set().union(
                                         *(set(v) for v in standards.values())))) if raw else []})
    scope = defaultdict(list)
    for s in subs:
        scope[(s["subject"], s["grade"])].append(s)

    # 1. gaps
    gaps, gap_rows = {}, []
    for (subject, g), recs in sorted(standards.items()):
        here = scope.get((subject, g), [])
        if not here or g == "K":
            continue
        cited = {k for s in here for k in s["keys"]}
        m = Matcher({s["id"]: f"{s['skill']} {s['text']}" for s in here})
        missing = []
        for key, rec in sorted(recs.items()):
            if key in cited:
                continue
            near = m.rank(rec["match"], 1)[0]
            missing.append({"code": key.split(":")[1], "title": rec["title"], "marble_topics": rec["topics"],
                            "nearest_subskill": near[0], "similarity": round(near[1], 2)})
        gaps[f"{subject}:{g}"] = {"standards": len(recs), "cited": len(recs) - len(missing), "missing": missing}
        gap_rows += [(subject, g, x) for x in missing]

    # 2. kindergarten proposals, with the matcher scored on grades 1-5
    def propose(s):
        recs = standards.get((s["subject"], s["grade"]), {})
        return Matcher({k: r["match"] for k, r in recs.items()}).rank(f"{s['skill']} {s['text']}", 3) if recs else []
    hit1 = hit3 = n = 0
    for s in subs:
        if s["grade"] != "K" and s["keys"]:
            got = [k for k, _ in propose(s)]
            if got:
                n += 1
                hit1 += got[0] in s["keys"]
                hit3 += any(k in s["keys"] for k in got)
    kinder = [{"subject": s["subject"], "id": s["id"], "skill": s["skill"],
               "proposals": [{"code": k.split(":")[1], "similarity": round(v, 2)} for k, v in propose(s)]}
              for s in subs if s["grade"] == "K"]

    # 3. crosswalk to other countries' frameworks
    reach = defaultdict(set)
    crosswalk = {}
    for s in subs:
        linked = defaultdict(set)
        for k in s["keys"]:
            for t in by_code.get(k, []):
                for code in t.get("standards", []):
                    slug = code.split(":")[0]
                    if slug in OTHER:
                        linked[slug].add(code.split(":", 1)[1])
                        reach[(slug, MARBLE_SUBJECT[s["subject"]])].add(code)
        if linked:
            crosswalk[f"{s['subject']}:{s['grade']}:{s['id']}"] = {k: sorted(v) for k, v in linked.items()}
    totals = defaultdict(set)  # framework standards that Marble ties to a primary topic of that subject
    for t in topics:
        if t["subject"] in MARBLE_SUBJECT.values() and t["ageRangeStart"] <= 10:
            for code in t.get("standards", []):
                if code.split(":")[0] in OTHER:
                    totals[(code.split(":")[0], t["subject"])].add(code)
    coverage = {f"{OTHER[slug]} / {subj}": {"reached": len(reach[(slug, subj)] & codes), "of": len(codes)}
                for (slug, subj), codes in sorted(totals.items()) if len(codes) >= 20}

    # 4. Marble topics whose US codes nobody cites
    cited_all = {k for s in subs for k in s["keys"]}
    us_keys = {k for recs in standards.values() for k in recs}
    uncovered = defaultdict(list)
    for t in topics:
        if t["subject"] not in MARBLE_SUBJECT.values() or t["ageRangeStart"] > 10:
            continue
        us = {marble_key(s) for s in t.get("standards", [])} & us_keys
        if us and not us & cited_all:
            uncovered[f"{t['subject']} / {t['domain']}"].append(
                {"id": t["id"], "name": t["name"], "ages": [t["ageRangeStart"], t["ageRangeEnd"]],
                 "codes": sorted(k.split(":")[1] for k in us)})

    out = ROOT / "backend" / "reports" / f"marble-gap-{date.today().isoformat()}"
    out.mkdir(parents=True, exist_ok=True)
    dump = lambda name, obj: (out / name).write_text(json.dumps(obj, indent=1), encoding="utf-8")
    dump("gaps.json", gaps)
    dump("kindergarten_codes.json", {"matcher_accuracy_g1_g5": {"n": n, "top1": round(hit1 / n, 3), "top3": round(hit3 / n, 3)},
                                     "proposals": kinder})
    dump("crosswalk.json", {"coverage": coverage, "subskills": crosswalk})
    dump("uncovered_topics.json", uncovered)

    md = [f"# Published curriculum against the Marble taxonomy ({date.today().isoformat()})", "",
          "Joined on standard codes. Every list is a lead to review, not a verdict.", "",
          "## Standards no subskill cites", "",
          "| Scope | Standards | Cited | Not cited | Of those, no subskill text is close (similarity < 0.15) |", "|---|---|---|---|---|"]
    for k, v in gaps.items():
        far = sum(1 for x in v["missing"] if x["similarity"] < 0.15)
        md.append(f"| {k} | {v['standards']} | {v['cited']} | {len(v['missing'])} | {far} |")
    md += ["", "### Not cited and no close subskill text (most likely real gaps first)", "",
           "| Scope | Code | Standard / Marble topics | Nearest subskill | Similarity |", "|---|---|---|---|---|"]
    for subject, g, x in sorted(gap_rows, key=lambda r: r[2]["similarity"])[:80]:
        label = x["title"] if x["title"] and x["title"] != x["code"] else "; ".join(x["marble_topics"][:3])
        md.append(f"| {subject} {g} | {x['code']} | {label[:90]} | {x['nearest_subskill']} | {x['similarity']:.2f} |")
    md += ["", "## Kindergarten code proposals", "",
           f"The text matcher, scored on {n} Grade 1-5 subskills whose code is known: top choice right "
           f"{hit1 / n:.0%}, right code in the top three {hit3 / n:.0%}. {len(kinder)} proposals are in "
           "`kindergarten_codes.json`; they need review before any draft edit.", "",
           "## Other countries' frameworks reached through shared topics", "",
           "| Framework / subject | Standards reached | Of |", "|---|---|---|"]
    md += [f"| {k} | {v['reached']} | {v['of']} |" for k, v in coverage.items()]
    md += ["", f"{len(crosswalk)} subskills have at least one equivalent; the map is `crosswalk.json`.", "",
           "## Marble topics whose US codes no subskill cites", "", "| Subject / domain | Topics |", "|---|---|"]
    md += [f"| {k} | {len(v)} |" for k, v in sorted(uncovered.items(), key=lambda kv: -len(kv[1]))]
    md += ["", "Marble Skill Taxonomy (v1) · © Generative Spark, Inc. (Marble) · https://withmarble.com · "
           "licensed under ODbL 1.0 (database) and CC BY-SA 4.0 (content)."]
    (out / "REPORT.md").write_text("\n".join(md) + "\n", encoding="utf-8")
    print("\n".join(md[:60]))
    print(f"\nreport: {out}")


if __name__ == "__main__":
    main()
