"""Strands: the cross-grade themes a subject's units belong to.

A unit carries one `strand` id. The list here names the strands of each subject
in display order, so "Fractions" in grade 3 and "Fractions" in grade 5 are one
row on a cross-grade view. The list lives outside the grade documents because it
spans grades; publish copies it onto each published subject doc as `strands`, so
readers need no second source.

A subject with no entry here has no strands yet, and its units publish without
one. A unit naming a strand that is not in its subject's list blocks publish.
"""

import re
from typing import Any, Dict, List

STRANDS: Dict[str, List[Dict[str, str]]] = {
    "MATHEMATICS": [
        {"id": "NUMBER", "name": "Number & place value"},
        {"id": "OPERATIONS", "name": "Operations & algebra"},
        {"id": "FRACTIONS", "name": "Fractions"},
        {"id": "MEASUREMENT", "name": "Measurement & data"},
        {"id": "GEOMETRY", "name": "Geometry"},
    ],
}


def subject_key(subject_id: str) -> str:
    """"MATHEMATICS", "Mathematics", "MATHEMATICS_G2" -> "MATHEMATICS"."""
    s = re.sub(r"[\s\-]+", "_", str(subject_id or "").strip().upper())
    return re.sub(r"_G\d+$", "", s)


def strands_for(subject_id: str) -> List[Dict[str, Any]]:
    """The subject's strands in display order, each with its `order`."""
    return [{**s, "order": i} for i, s in enumerate(STRANDS.get(subject_key(subject_id), []))]


def strand_errors(subject_id: str, curriculum: List[Dict[str, Any]]) -> List[str]:
    """One message per unit whose strand is not in the subject's list."""
    known = {s["id"] for s in strands_for(subject_id)}
    return [
        f"{u.get('unit_id')}: strand {u['strand']!r} is not a {subject_key(subject_id)} strand ({sorted(known) or 'none defined'})"
        for u in curriculum or []
        if u.get("strand") and u["strand"] not in known
    ]
