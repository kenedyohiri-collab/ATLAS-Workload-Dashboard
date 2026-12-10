"""FastAPI server: serves the scored dataset and the built React app.

Run:  uvicorn atlas.server:app --reload   (from the backend/ folder)
"""
from __future__ import annotations

from pathlib import Path

from fastapi import FastAPI, HTTPException, UploadFile
from fastapi.responses import FileResponse

from .generator import generate
from .outlook import match_emails
from .scoring import enrich

DIST = Path(__file__).resolve().parents[2] / "web" / "dist" / "index.html"

app = FastAPI(title="ATLAS Workload API", version="6.0")
DATA = enrich(generate())
KNOWN = {c["claim"] for c in DATA["claims"]}


@app.get("/api/dashboard")
def dashboard() -> dict:
    return DATA


@app.get("/api/claims/{claim_id}")
def claim(claim_id: str) -> dict:
    c = next((c for c in DATA["claims"] if c["claim"] == claim_id), None)
    if not c:
        raise HTTPException(404, "Claim not found")
    return {
        "claim": c,
        "exposures": [e for e in DATA["exposures"] if e["claim"] == claim_id],
        "activities": [a for a in DATA["activities"] if a["claim"] == claim_id],
    }


@app.post("/api/outlook/match")
async def outlook(file: UploadFile) -> list[dict]:
    text = (await file.read()).decode("utf-8-sig", errors="replace")
    return match_emails(text, KNOWN)


@app.post("/api/regenerate")
def regenerate(seed: int = 2026) -> dict:
    """Swap in a freshly generated fictional dataset."""
    global DATA, KNOWN
    DATA = enrich(generate(seed=seed))
    KNOWN = {c["claim"] for c in DATA["claims"]}
    return {"seed": seed, "activities": len(DATA["activities"])}


@app.get("/")
def index():
    if not DIST.exists():
        raise HTTPException(404, "Front end not built. Run `npm run build` in web/.")
    return FileResponse(DIST)
