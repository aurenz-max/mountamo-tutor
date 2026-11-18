"""Give existing units their strand through the draft -> publish pipeline.

New units name a strand when authored (AuthorUnitRequest.strand). This script
covers units published before strands existed, from a rule per subject.

    python scripts/backfill_strands.py --subject MATHEMATICS             # dry run: the proposed mapping
    python scripts/backfill_strands.py --subject MATHEMATICS --apply     # write strands onto the drafts
    python scripts/backfill_strands.py --subject MATHEMATICS --apply --publish [--grade 2]

A subject is clean when its draft, minus strand fields, matches what is
published (accepted units only, authoring metadata stripped). A draft carrying
other unpublished edits is never published here; it is listed for its author.
"""

import argparse
import asyncio
import json
import os
import re
import sys
from copy import deepcopy

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.db.draft_curriculum_service import draft_curriculum, _is_accepted  # noqa: E402
from app.db.firestore_curriculum_service import firestore_curriculum_sync  # noqa: E402
from app.db.firestore_graph_service import firestore_graph_service  # noqa: E402
from app.models.grades import grades_match  # noqa: E402
from app.models.strands import strands_for, subject_key  # noqa: E402

# Unit-id prefix -> strand id. Math unit ids already follow the standards domains.
PREFIX_RULES = {
    "MATHEMATICS": {
        "COUNT": "NUMBER", "NBT": "NUMBER",
        "OPS": "OPERATIONS", "PTRN": "OPERATIONS",
        "NF": "FRACTIONS",
        "MEAS": "MEASUREMENT", "TIME": "MEASUREMENT",
        "GEOM": "GEOMETRY",
    },
}


def propose(subject_id: str, unit_id: str):
    m = re.match(r"[A-Za-z]+", unit_id or "")
    return PREFIX_RULES.get(subject_key(subject_id), {}).get(m.group(0).upper() if m else "")


def _content(curriculum):
    """Curriculum with strand fields removed, for comparing draft and published."""
    c = deepcopy(curriculum or [])
    for u in c:
        u.pop("strand", None)
    return json.dumps(c, sort_keys=True, default=str)


def _published(grade, subject_id):
    snap = (firestore_graph_service.curriculum_published.document(grade)
            .collection("subjects").document(subject_id).get())
    return snap.to_dict() if snap.exists else None


async def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--subject", required=True)
    ap.add_argument("--grade")
    ap.add_argument("--apply", action="store_true")
    ap.add_argument("--publish", action="store_true")
    args = ap.parse_args()
    if args.publish and not args.apply:
        ap.error("--publish needs --apply")

    firestore_graph_service.initialize()
    firestore_curriculum_sync.initialize()
    known = {s["id"] for s in strands_for(args.subject)}
    if not known:
        sys.exit(f"No strands defined for {args.subject} (app/models/strands.py)")

    targets = []
    for grade_doc in list(firestore_curriculum_sync.client.collection("curriculum_drafts").list_documents()):
        if args.grade and not grades_match(grade_doc.id, args.grade):
            continue
        for subj in list(grade_doc.collection("subjects").list_documents()):
            if subject_key(subj.id) == subject_key(args.subject):
                targets.append((grade_doc.id, subj.id))

    for grade, subject_id in sorted(targets):
        doc = await draft_curriculum.get_draft(grade, subject_id) or {}
        units = doc.get("curriculum", [])
        if not units:
            print(f"{grade:>14} {subject_id}: empty draft, skipped")
            continue
        pub = _published(grade, subject_id)
        accepted = [draft_curriculum._strip_authoring_metadata(u) for u in units if _is_accepted(u)]
        clean = pub is not None and _content(accepted) == _content(pub.get("curriculum"))
        label_ok = grades_match(str(doc.get("grade") or ""), grade)
        print(f"{grade:>14} {subject_id}  draft grade field={doc.get('grade')!r}"
              f"{'' if label_ok else '  GRADE LABEL MISMATCH'}  "
              f"{'clean' if clean else 'DRAFT DIFFERS FROM PUBLISHED' if pub else 'never published'}")
        changed, unmapped = 0, []
        for u in units:
            want = propose(subject_id, u.get("unit_id"))
            have = u.get("strand")
            print(f"{'':>16}{u.get('unit_id'):<10} {u.get('unit_title'):<42} {have or '-':<12} -> {want or 'NO RULE'}")
            if not want:
                unmapped.append(u.get("unit_id"))
            elif have != want:
                u["strand"] = want
                changed += 1
        if unmapped:
            print(f"{'':>16}no rule for {unmapped}; nothing written for this subject")
            continue
        if args.apply and changed:
            await draft_curriculum.save_draft(grade, subject_id, doc)
            print(f"{'':>16}draft written ({changed} units)")
        pub_missing = sum(1 for u in (pub or {}).get("curriculum", []) if not u.get("strand"))
        if args.publish and (changed or pub_missing):
            if clean and label_ok:
                before = set((pub or {}).get("subskill_index", {}))
                published = await draft_curriculum.publish(grade, subject_id, deployed_by="backfill_strands")
                after = set(published.get("subskill_index", {}))
                print(f"{'':>16}PUBLISHED: {sum(1 for u in published['curriculum'] if u.get('strand'))}/"
                      f"{len(published['curriculum'])} units with a strand; subskill ids "
                      f"{'unchanged' if before == after else f'CHANGED (-{len(before - after)} +{len(after - before)})'}")
            else:
                print(f"{'':>16}not published ({'grade label mismatch' if not label_ok else 'not clean'})")


if __name__ == "__main__":
    asyncio.run(main())
