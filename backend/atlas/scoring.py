"""Triage logic: scores, queues, age buckets and email action suggestions.

This is the single source of truth for how ATLAS ranks work. The React app
reads the pre-computed fields; the API serves them live.
"""
from __future__ import annotations

import re
from datetime import date

PRIORITY_POINTS = {"Urgent": 100, "High": 70, "Normal": 35, "Low": 10}
QUEUES = ["Demand", "LOR", "Reserve", "Coverage", "Other"]

_DEMAND = re.compile(r"demand|policy limit|deadline|regulatory")
_DEMAND_Q = re.compile(r"demand|policy limit|deadline")
_LOR = re.compile(r"lor|attorney|representation|repping")
_RESERVE = re.compile(r"reserve")
_COVERAGE = re.compile(r"coverage")


def _text(a: dict) -> str:
    return f"{a.get('activity') or ''} {a.get('detail') or ''}".lower()


def age_days(a: dict, as_of: str) -> int:
    return max(0, (date.fromisoformat(as_of) - date.fromisoformat(a["due"])).days)


def bucket(days: int) -> str:
    if days <= 7:
        return "0-7"
    if days <= 30:
        return "8-30"
    if days <= 60:
        return "31-60"
    return "61+"


def score(a: dict, as_of: str) -> int:
    t = _text(a)
    s = PRIORITY_POINTS.get(a.get("priority"), 20) + min(age_days(a, as_of), 90)
    if _DEMAND.search(t):
        s += 40
    if _LOR.search(t):
        s += 20
    if _RESERVE.search(t) or _COVERAGE.search(t):
        s += 15
    return s


def queue(a: dict) -> str:
    t = _text(a)
    if _DEMAND_Q.search(t):
        return "Demand"
    if _LOR.search(t):
        return "LOR"
    if _RESERVE.search(t):
        return "Reserve"
    if _COVERAGE.search(t):
        return "Coverage"
    return "Other"


def email_action(text: str) -> str:
    s = text.lower()
    if re.search(r"lor|letter of representation", s):
        return "Review LOR, acknowledge, update representation, document file"
    if "demand" in s:
        return "Review demand and deadline; evaluate and respond"
    if "reserve" in s:
        return "Complete reserve review and document rationale"
    if "coverage" in s:
        return "Complete coverage review and correspondence"
    if re.search(r"medical|bill|record", s):
        return "Review medical records/bills and update evaluation"
    return "Review, document claim, and complete requested action"


def enrich(workbook: dict) -> dict:
    """Add id, score, age, bucket and queue to every activity, ranked by score."""
    as_of = workbook["asOf"]
    acts = []
    for a in workbook["activities"]:
        days = age_days(a, as_of)
        acts.append({
            **a,
            "id": "|".join(str(a.get(k) or "") for k in ("claim", "due", "activity", "detail")),
            "age": days,
            "bucket": bucket(days),
            "score": score(a, as_of),
            "queue": queue(a),
        })
    acts.sort(key=lambda x: (-x["score"], x["due"]))
    # Disambiguate identical ids so React keys and "done" state stay unique.
    seen: dict[str, int] = {}
    for a in acts:
        n = seen.get(a["id"], 0)
        seen[a["id"]] = n + 1
        if n:
            a["id"] += f"#{n}"
    return {**workbook, "activities": acts, "queues": QUEUES}
