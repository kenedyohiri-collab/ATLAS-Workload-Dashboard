# ATLAS Workload Dashboard

**A single-file triage dashboard that tells a claims adjuster what to work on next.**

[**▶ Try the live demo**](https://kenedyohiri-collab.github.io/ATLAS-Workload-Dashboard/)

ATLAS pulls claims, exposures and diary activities into one screen, scores every open activity by urgency, and turns the backlog into a day-by-day catch-up plan. It runs entirely in the browser from one `index.html` file, with no install, no server and no data leaving your machine.

> **Note:** every claim, claimant, insured and policy in the demo is fictional sample data created for this project.

## Features

- **Priority scoring.** Each activity gets a score built from its priority, its age and what it says. Demands, policy-limit deadlines and regulatory items rise to the top, followed by attorney representation, reserve and coverage work.
- **Action queues.** Activities are grouped into Demand, LOR, Reserve, Coverage and Other queues, each with a recommended next step.
- **5-day catch-up planner.** Set how many items you can handle per day and ATLAS spreads the backlog across the week, highest score first.
- **Claim drill-down.** Pick a claim number to see its exposures, incurred amounts, related activities and status in one place.
- **Offline Outlook matching.** Drop in an Outlook email export (CSV) and ATLAS matches each email to a claim and suggests what to do with it. Unmatched emails get their own list.
- **Filters and search.** Filter by priority, state and age bucket (0–7, 8–30, 31–60, 61+ days), or search by claim, insured, claimant or activity.

## Run it locally

```bash
git clone https://github.com/kenedyohiri-collab/ATLAS-Workload-Dashboard.git
open ATLAS-Workload-Dashboard/index.html   # or double-click the file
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

Plain HTML, CSS and JavaScript in one self-contained file. No frameworks, no build step.
