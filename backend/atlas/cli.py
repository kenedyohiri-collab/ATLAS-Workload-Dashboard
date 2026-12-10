"""Command line entry point: `python -m atlas.cli build`."""
from __future__ import annotations

import argparse
import json
from pathlib import Path

from .generator import generate
from .scoring import enrich

ROOT = Path(__file__).resolve().parents[2]
DEFAULT_OUT = ROOT / "web" / "src" / "data" / "dashboard.json"


def main(argv: list[str] | None = None) -> None:
    p = argparse.ArgumentParser(description="Build the fictional ATLAS dataset.")
    p.add_argument("command", choices=["build"], help="build: generate + score + write JSON")
    p.add_argument("--seed", type=int, default=2026)
    p.add_argument("--claims", type=int, default=306)
    p.add_argument("--out", type=Path, default=DEFAULT_OUT)
    args = p.parse_args(argv)

    data = enrich(generate(seed=args.seed, n_claims=args.claims))
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(data, separators=(",", ":")))
    print(f"Wrote {args.out} — {len(data['claims'])} claims, "
          f"{len(data['exposures'])} exposures, {len(data['activities'])} activities")


if __name__ == "__main__":
    main()
