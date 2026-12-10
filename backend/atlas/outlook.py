"""Match an Outlook CSV export to claim numbers."""
from __future__ import annotations

import csv
import io
import re

from .scoring import email_action

_CLAIM_NO = re.compile(r"\b\d{14,20}\b")


def _pick(row: dict, names: list[str]) -> str:
    norm = {re.sub(r"[^a-z]", "", k.lower()): v for k, v in row.items() if k}
    for n in names:
        if norm.get(n):
            return norm[n]
    return ""


def match_emails(csv_text: str, known_claims: set[str]) -> list[dict]:
    rows = list(csv.DictReader(io.StringIO(csv_text)))
    out = []
    for r in rows:
        subject = _pick(r, ["subject"])
        body = _pick(r, ["body", "message", "bodypreview"])
        hits = _CLAIM_NO.findall(f"{subject} {body}")
        claim = next((h for h in hits if h in known_claims), hits[0] if hits else "")
        out.append({
            "subject": subject,
            "body": body,
            "sender": _pick(r, ["from", "sender", "fromaddress"]),
            "received": _pick(r, ["received", "receivedtime", "date"]),
            "claim": claim,
            "matched": claim in known_claims,
            "action": email_action(f"{subject} {body}"),
        })
    return out
