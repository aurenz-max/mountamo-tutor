"""
Check the Jev prerequisite graph against an independent one: the Marble Skill
Taxonomy (github.com/withmarbleapp/os-taxonomy; ODbL + CC BY-SA 4.0). Free: no
model call, no Firestore. The taxonomy is read from a local clone and none of
its text is copied into the report (codes and ids only).

The two graphs share no ids. They are joined on standard codes: a Lumina
subskill's `standards_alignment` and a Marble topic's `standards`. A Marble
edge "topic T depends on prerequisite P" becomes a code edge A -> B for every
code A on P and B on T that some Lumina subskill also cites. Several subskills
share one code, so each code edge is judged on its best subskill pair. This is
a coarse join: read the lists as review leads, not verdicts.

Per Marble code edge:
  in_model     a subskill of A is an in-model Jev parent of a subskill of B
  scored_high  Jev scored a pair >= MIN_SCORE but another parent took the slot
  scored_low   Jev judged the pairs and every score is below MIN_SCORE
  not_scored   no pair was judged (outside the grade window, or A sits in a
               later grade than B)
A conflict is a Marble hard edge A -> B where Jev has B -> A in the model and
not A -> B.

AUC: Jev's best score on Marble hard edges, against code pairs Marble does not
connect in either direction (directly or through a chain).

Usage (from backend/):
  git clone --depth 1 https://github.com/withmarbleapp/os-taxonomy <dir>
  venv/Scripts/python -m scripts.graph_jev_pilot.marble_check <dir> [--subject MATHEMATICS]

Subskill codes come from the 10-11 backup (`--curriculum`), the only local copy
that keeps `standards_alignment`. Kindergarten subskills have no code and drop
out of the join.
"""

from __future__ import annotations

import argparse
import json
import re
from collections import Counter, defaultdict
from pathlib import Path

from .publish_learner_graph import GRADE_KEY, MIN_SCORE, PLAN_DIR
from .run_pilot import OUT, ROOT
from .validate import auc

BACKUP = ROOT / "backend" / "reports" / "curriculum-canonicalize-2026-10-11" / "backup.json"
G_OF = {v: k for k, v in GRADE_KEY.items()}  # "Kindergarten" -> "GK", "3" -> "G3"


def _load(p: Path):
    return json.loads(p.read_text(encoding="utf-8"))


def marble_key(key: str) -> str:
    """Canonical form of a taxonomy standard key. CCSS sub-letters fold into
    their parent (3.NF.3.a -> 3.NF.3): Lumina cites the parent."""
    slug, code = key.split(":", 1)
    if slug.startswith("ccss"):
        code = re.sub(r"\.?[a-z]$", "", code)
    return f"{slug}:{code}"


def lumina_keys(code: str, valid: set[str]) -> set[str]:
    """Taxonomy keys one `standards_alignment` string names."""
    out = set()
    for c in re.split(r"[,;]", code):
        c = re.sub(r"^(CCSS\.|MATH\.CONTENT\.|ELA-LITERACY\.|NGSS )+", "", c.strip())
        tries = [f"ngss-k5:{c}", f"c3-social-studies:{c}", f"ccss-ela:{c}"]
        m = re.match(r"^(K|\d)\.([A-Z]+)\.(?:[A-Z]\.)?(\d+)[a-z]?$", c)  # 3.NBT.A.2, 1.RF.2a
        if m:
            g, dom, n = m.groups()
            tries += [f"ccss-math:{g}.{dom}.{n}", f"ccss-ela:{dom}.{g}.{n}"]
        m = re.match(r"^([A-Z]+)\.(K|\d)\.(\d+)[a-z]?$", c)  # RF.2.3b
        if m:
            tries.append(f"ccss-ela:{m.group(1)}.{m.group(2)}.{m.group(3)}")
        out |= {t for t in tries if t in valid}
    return out


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("taxonomy", help="path to a local clone of os-taxonomy")
    ap.add_argument("--subject", default="MATHEMATICS")
    ap.add_argument("--curriculum", default=str(BACKUP))
    a = ap.parse_args()
    data = Path(a.taxonomy) / "data"
    topics = {t["id"]: t for t in _load(data / "topics.json")["topics"]}
    deps = _load(data / "dependencies.json")["dependencies"]
    manifest = _load(data / "manifest.json")
    topic_codes = {i: {marble_key(s) for s in t.get("standards", [])} for i, t in topics.items()}
    valid = set().union(*topic_codes.values())

    # Lumina subskill -> codes
    pub = _load(Path(a.curriculum))["curriculum_published"]
    codes: dict[str, set[str]] = {}  # "G3:NBT003-01-a" -> keys
    n_sub = n_coded = 0
    for grade, gv in pub.items():
        subj = gv["subjects"].get(a.subject)
        if not subj or grade not in G_OF:
            continue
        for u in subj["fields"]["curriculum"]:
            for sk in u["skills"]:
                for ss in sk["subskills"]:
                    n_sub += 1
                    raw = ss.get("standards_alignment")
                    n_coded += bool(raw)
                    ks = lumina_keys(raw, valid) if raw else set()
                    if ks:
                        codes[f"{G_OF[grade]}:{ss['subskill_id']}"] = ks
    by_code = defaultdict(set)
    for sid, ks in codes.items():
        for k in ks:
            by_code[k].add(sid)

    # Jev: best score and in-model flag per code pair
    best: dict[tuple[str, str], tuple[float, str]] = {}
    for v in _load(OUT / "jev_answers.json").values():
        if v["subject"] != a.subject:
            continue
        s, t = f"{v['source_grade']}:{v['source']}", f"{v['target_grade']}:{v['target']}"
        score = max(v["step"], v["easier_form"])
        for ca in codes.get(s, ()):
            for cb in codes.get(t, ()):
                if ca != cb and score > best.get((ca, cb), (-1, ""))[0]:
                    best[(ca, cb)] = (score, f"{s}>{t}")
    model: dict[tuple[str, str], str] = {}
    graph = _load(PLAN_DIR / f"{a.subject}.json")
    q = lambda key: f"{G_OF[key.split(':', 1)[0]]}:{key.split(':', 1)[1]}"
    for nk, n in graph["nodes"].items():
        for p in n["parents"]:
            if p["in_model"]:
                for ca in codes.get(q(p["key"]), ()):
                    for cb in codes.get(q(nk), ()):
                        if ca != cb:
                            model.setdefault((ca, cb), f"{q(p['key'])}>{q(nk)}")

    # Marble: direct code edges, and reachability for the AUC negatives
    pre = defaultdict(set)
    for e in deps:
        pre[e["topicId"]].add(e["prerequisiteId"])
    anc: dict[str, set[str]] = {}

    def ancestors(i: str) -> set[str]:
        if i not in anc:
            anc[i] = set()  # the graph is a DAG; this also guards a bad release
            out = set(pre[i])
            for p in pre[i]:
                out |= ancestors(p)
            anc[i] = out
        return anc[i]

    import sys
    sys.setrecursionlimit(20000)
    edges: dict[tuple[str, str], dict] = {}
    for e in deps:
        for ca in topic_codes[e["prerequisiteId"]] & by_code.keys():
            for cb in topic_codes[e["topicId"]] & by_code.keys():
                if ca == cb:
                    continue
                r = edges.setdefault((ca, cb), {"strength": "soft", "marble": []})
                if e["strength"] == "hard":
                    r["strength"] = "hard"
                r["marble"].append(f"{e['prerequisiteId']}>{e['topicId']}")
    connected = set()
    for i in topics:
        for p in ancestors(i):
            for ca in topic_codes[p]:
                for cb in topic_codes[i]:
                    connected.add((ca, cb))

    rows = []
    for (ca, cb), r in sorted(edges.items()):
        fwd, rev = best.get((ca, cb)), best.get((cb, ca))
        status = ("in_model" if (ca, cb) in model else "not_scored" if fwd is None
                  else "scored_high" if fwd[0] >= MIN_SCORE else "scored_low")
        rows.append({
            "prerequisite": ca, "target": cb, "strength": r["strength"], "status": status,
            "jev_score": fwd and fwd[0], "jev_pair": model.get((ca, cb)) or (fwd and fwd[1]),
            "reverse_score": rev and rev[0], "reverse_in_model": model.get((cb, ca)),
            "conflict": r["strength"] == "hard" and status != "in_model" and (cb, ca) in model,
            "marble_edges": r["marble"],
        })
    hard = [r for r in rows if r["strength"] == "hard"]
    pos = [r["jev_score"] for r in hard if r["jev_score"] is not None]
    neg = [s for (ca, cb), (s, _) in best.items() if (ca, cb) not in connected and (cb, ca) not in connected]
    area = auc(pos, neg)
    supported = sum(1 for e in model if e in connected)
    summary = {
        "subject": a.subject,
        "taxonomy": {"version": manifest.get("taxonomyVersion"), "generatedAt": manifest.get("generatedAt"),
                     "topics": len(topics), "dependencies": len(deps)},
        "jev_version": graph.get("version_id"),
        "join": {"subskills": n_sub, "with_code": n_coded, "joined": len(codes), "codes": len(by_code)},
        "marble_code_edges": {s: dict(Counter(r["status"] for r in rows if r["strength"] == s)) for s in ("hard", "soft")},
        "conflicts": sum(r["conflict"] for r in rows),
        "auc_hard_vs_unconnected": area and round(area, 3), "auc_n": [len(pos), len(neg)],
        "jev_model_code_edges": {"total": len(model), "marble_direct_or_chain": supported},
    }
    (OUT / f"marble_check_{a.subject.lower()}.json").write_text(
        json.dumps({"summary": summary, "edges": rows}, indent=1), encoding="utf-8")

    line = lambda r: (f"| {r['prerequisite'].split(':')[1]} | {r['target'].split(':')[1]} | "
                      f"{'-' if r['jev_score'] is None else format(r['jev_score'], '.2f')} | "
                      f"{'-' if r['reverse_score'] is None else format(r['reverse_score'], '.2f')} | {r['jev_pair'] or '-'} |")
    head = "| Prerequisite | Target | Jev | Reverse | Best subskill pair |\n|---|---|---|---|---|"
    md = [f"# Jev graph against the Marble taxonomy: {a.subject}", "",
          f"Jev `{summary['jev_version']}`; Marble {summary['taxonomy']['version']} "
          f"({summary['taxonomy']['generatedAt']}). Joined on standard codes: {len(codes)} of {n_sub} subskills, "
          f"{len(by_code)} codes. Coarse join; these are review leads.", "",
          "| Marble edges | in_model | scored_high | scored_low | not_scored |", "|---|---|---|---|---|"]
    for s in ("hard", "soft"):
        c = summary["marble_code_edges"][s]
        md.append(f"| {s} ({sum(c.values())}) | " + " | ".join(str(c.get(k, 0)) for k in
                  ("in_model", "scored_high", "scored_low", "not_scored")) + " |")
    md += ["", f"AUC, Marble hard edges against unconnected code pairs: "
           f"{'n/a' if area is None else format(area, '.3f')} ({len(pos)} against {len(neg)}).",
           f"Jev in-model code edges that Marble also has, directly or through a chain: {supported} of {len(model)}.", ""]
    for title, pick in (("Direction conflicts", lambda r: r["conflict"]),
                        ("Hard edges Jev scored low", lambda r: r["strength"] == "hard" and r["status"] == "scored_low"),
                        ("Hard edges Jev never judged", lambda r: r["strength"] == "hard" and r["status"] == "not_scored"),
                        ("Hard edges scored high but outside the model", lambda r: r["strength"] == "hard" and r["status"] == "scored_high")):
        sel = sorted((r for r in rows if pick(r)), key=lambda r: r["jev_score"] or 0)
        md += [f"## {title} ({len(sel)})", "", head, *map(line, sel), ""]
    md.append("Marble Skill Taxonomy (v1) · © Generative Spark, Inc. (Marble) · https://withmarble.com · "
              "licensed under ODbL 1.0 (database) and CC BY-SA 4.0 (content).")
    out = OUT / f"marble_check_{a.subject.lower()}.md"
    out.write_text("\n".join(md) + "\n", encoding="utf-8")
    print(json.dumps(summary, indent=1))
    print(f"report: {out}")


if __name__ == "__main__":
    main()
