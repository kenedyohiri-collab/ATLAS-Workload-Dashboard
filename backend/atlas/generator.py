"""Generate a fictional claims workbook (claims, exposures, activities).

Every name, claim number and policy number here is invented. The generator is
seeded, so the same seed always produces the same dataset.
"""
from __future__ import annotations

import random
from datetime import date, timedelta

from . import AS_OF

FIRST = """Ava Liam Noah Emma Olivia Mia Ethan Lucas Isla Cora Iris Luna Miles Theo Nora Ezra Hazel
Silas Jade Felix Ruby Owen Clara Jonah Elise Rhea Caleb Wren Dorian Maeve Tessa Rowan Celia
Grant Imani Kai Leona Marcus Nadia Omar Priya Quinn Rafael Sage Talia Uriel Vera Wesley Yara Zane""".split()
LAST = """Prescott Northcott Hargrove Whitfield Ashby Calloway Delgado Ellery Fairbanks Galloway
Holloway Ivers Jameson Kingsley Lockhart Merriweather Nakamura Okafor Pendleton Quintero
Rutherford Sterling Thornbury Underhill Vance Winslow Yardley Zamora Bellamy Castellano
Drummond Everhart Fontaine Greaves Hawthorne Iverson Juarez Kensington Langford Mbeki""".split()

STATES = [("Texas", 72), ("Colorado", 8), ("Nebraska", 6), ("Iowa", 6), ("Oklahoma", 5), ("Kansas", 3)]
EXPOSURE_TYPES = [("Bodily Injury", 48), ("Property Damage", 38), ("Collision", 9), ("Rental", 5)]
PRIORITIES = [("Urgent", 17), ("High", 37), ("Normal", 45), ("Low", 1)]

# (activity name, optional detail lines it may carry)
ACTIVITIES = [
    ("Exposure Auto Close Attempt", []),
    ("General Reminder", ["Follow up with claimant", "Call insured re: statement", "Check repair estimate status"]),
    ("Letter of Representation Added", ["Attorney representation confirmed"]),
    ("Attorney Correspondence added", ["Attorney requesting policy limits", "Attorney status letter"]),
    ("3 Month Reserve Review", ["Reserve adequacy review due"]),
    ("Handling Complete Or Auto Close Not Initiated", []),
    ("Exposure(s) Transferred", []),
    ("General Mail added", ["Medical records received", "Medical bills received"]),
    ("PENDING SUBRO DEMAND", ["Subrogation demand pending response"]),
    ("Vehicle Photo Review Required", []),
    ("ISSUE ARB PAYMENT", []),
    ("CONFIRM WHO IS REPPING CLIENT", ["Possible attorney representation"]),
    ("Signed Release added", []),
    ("Pending Affidavits", []),
    ("Lien Added", ["Hospital lien filed"]),
    ("ACK LOR", ["Acknowledge letter of representation"]),
    ("REVIEW CLAIM", ["Coverage question on permissive use", "Review claim for closure"]),
    ("Time-Limited Demand Received", ["Policy limit demand, response deadline 30 days", "Demand with regulatory deadline"]),
    ("Coverage Review Required", ["Coverage position letter needed"]),
    ("Reserve Change Request", ["Increase BI reserve per medical specials"]),
]
ACTIVITY_WEIGHTS = [57, 53, 33, 28, 26, 23, 22, 16, 15, 11, 10, 9, 9, 9, 8, 8, 8, 12, 10, 8]


def _weighted(rng: random.Random, pairs):
    names, weights = zip(*pairs)
    return rng.choices(names, weights=weights, k=1)[0]


def _digits(rng: random.Random, n: int) -> str:
    return str(rng.randint(1, 9)) + "".join(str(rng.randint(0, 9)) for _ in range(n - 1))


def _person(rng: random.Random) -> str:
    return f"{rng.choice(FIRST)} {rng.choice(LAST)}"


def generate(seed: int = 2026, n_claims: int = 306) -> dict:
    """Return a raw workbook dict with claims, exposures and activities."""
    rng = random.Random(seed)
    as_of = date.fromisoformat(AS_OF)
    claims, exposures, activities = [], [], []
    seen: set[str] = set()

    for _ in range(n_claims):
        claim_no = _digits(rng, 16)
        while claim_no in seen:
            claim_no = _digits(rng, 16)
        seen.add(claim_no)
        state = _weighted(rng, STATES)
        loss = as_of - timedelta(days=rng.randint(20, 330))
        claims.append({
            "claim": claim_no,
            "policy": _digits(rng, 10),
            "insured": _person(rng),
            "lossDate": loss.isoformat(),
            "lossState": state,
            "claimStatus": "Open",
            "owned": "Yes",
            "handlingComplete": rng.random() < 0.35,
        })

        claimant = _person(rng)
        for num in range(1, rng.choices([1, 2, 3, 4], weights=[35, 40, 18, 7])[0] + 1):
            etype = _weighted(rng, EXPOSURE_TYPES)
            if rng.random() < 0.3:
                claimant = _person(rng)
            incurred = 0.0 if rng.random() < 0.3 else round(rng.lognormvariate(8.6, 1.0), 2)
            exposures.append({
                "claim": claim_no,
                "exposureNumber": num,
                "type": etype,
                "claimant": claimant,
                "status": "Open",
                "incurred": incurred,
            })

        for _ in range(rng.choices([0, 1, 2, 3, 4], weights=[10, 35, 30, 17, 8])[0]):
            idx = rng.choices(range(len(ACTIVITIES)), weights=ACTIVITY_WEIGHTS)[0]
            name, details = ACTIVITIES[idx]
            age = int(min(120, rng.expovariate(1 / 22)))
            activities.append({
                "claim": claim_no,
                "due": (as_of - timedelta(days=age)).isoformat(),
                "priority": _weighted(rng, PRIORITIES),
                "status": "Open",
                "activity": name,
                "detail": rng.choice(details) if details and rng.random() < 0.6 else None,
                "state": state if rng.random() > 0.15 else None,
            })

    return {"asOf": AS_OF, "claims": claims, "exposures": exposures, "activities": activities}
