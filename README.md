# ATLAS Workload Dashboard

**A single-file triage dashboard that tells a claims adjuster what to work on next.**

[**▶ Try the live demo**](https://kenedyohiri-collab.github.io/ATLAS-Workload-Dashboard/)

ATLAS pulls claims, exposures and diary activities into one screen, scores every open activity by urgency, and turns the backlog into a day-by-day catch-up plan. Version 6 pairs a **Python data layer** (dataset generator, scoring engine and FastAPI service) with a **React front end** in a liquid-glass style: frosted translucent panels over a drifting aurora, pointer-following highlights and spring animations throughout. The build still ships as one self-contained `index.html`, so it opens straight from disk and runs on GitHub Pages with no server.

> **Note:** every claim, claimant, insured and policy in the demo is fictional sample data created for this project.

## Features

- **Priority scoring.** Each activity gets a score built from its priority, its age and what it says. Demands, policy-limit deadlines and regulatory items rise to the top, followed by attorney representation, reserve and coverage work.
- **Action queues.** Activities are grouped into Demand, LOR, Reserve, Coverage and Other queues, each with a recommended next step.
- **5-day catch-up planner.** Set how many items you can handle per day and ATLAS spreads the backlog across the week, highest score first. Completed items are remembered in your browser.
- **Clickable queues.** Tap a queue to filter the table and planner to it.
- **Claim drill-down.** Pick a claim number to see its exposures, incurred amounts, related activities and status in one place.
- **Offline Outlook matching.** Drop in an Outlook email export (CSV) and ATLAS matches each email to a claim and suggests what to do with it. Unmatched emails get their own list.
- **Filters and search.** Filter by priority, state and age bucket (0–7, 8–30, 31–60, 61+ days), or search by claim, insured, claimant or activity.

## Run it locally

**Just look at it:** open `index.html` in a browser. Everything, including the data, is inlined.

**Develop:**

```bash
# 1. Python: generate + score the fictional dataset (stdlib only)
cd backend
python -m atlas.cli build            # writes web/src/data/dashboard.json
python -m unittest discover -s tests -t .

# 2. React: dev server with hot reload
cd ../web
npm install
npm run dev                          # http://localhost:5173

# 3. Build the single-file app (also copies it to ../index.html for Pages)
npm run build
```

**Run with the live Python API:**

```bash
cd backend
pip install -r requirements.txt
uvicorn atlas.server:app --reload    # http://127.0.0.1:8000
```

When the page is served by the API it loads `/api/dashboard` and shows a *Live · Python API* badge; otherwise it falls back to the embedded dataset.

| Endpoint | Purpose |
| --- | --- |
| `GET /api/dashboard` | Claims, exposures and scored activities |
| `GET /api/claims/{claim}` | One claim with its exposures and activities |
| `POST /api/outlook/match` | Upload an Outlook CSV, get claim matches and actions |
| `POST /api/regenerate?seed=N` | Swap in a new fictional dataset |

## Project layout

```
backend/atlas/generator.py   seeded fictional claims generator
backend/atlas/scoring.py     priority score, queues, age buckets (source of truth)
backend/atlas/outlook.py     Outlook CSV → claim matching
backend/atlas/server.py      FastAPI service
web/src/                     React app (Vite + Framer Motion)
index.html                   built single-file app served by GitHub Pages
```

## Outlook CSV format

Export emails from Outlook to CSV with these columns (the app also offers a template download):

| Column | Used for |
| --- | --- |
| Subject | Claim-number matching and action suggestion |
| Body / Body Preview | Claim-number matching |
| From / Sender | Display |
| Received / Received Time | Sorting |

## Built with

Python 3.11+ (stdlib for data, FastAPI for the API) · React 19 · Vite · Framer Motion · CSS `backdrop-filter` glass. Respects `prefers-reduced-motion`.
