"""Run every question in tests/questions.json through chat() and save the answers to a CSV.

From the repo root:
    python -m ai.run_tests                 # real Gemini call (needs the key)
    AI_DRY_RUN=1 python -m ai.run_tests    # test the wiring only (no key, no network)
    python -m ai.run_tests --id en-02      # one question
    python -m ai.run_tests --lang en       # one language

Then open the CSV and score the human_score column: 0 = bad, 1 = okay, 2 = good.
Fake data only. Results are git-ignored.
"""

import argparse
import csv
import json
import sys
from datetime import datetime
from pathlib import Path

if __package__ in (None, ""):  # allow `python ai/run_tests.py` as well
    sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
    __package__ = "ai"

from ai import config  # noqa: E402
from ai.chat import chat  # noqa: E402

# Same demo data as MemoryStore.SEED in the backend store.py (name, category, area, note, available)
SAMPLE_SERVICES = [
    {"name": "Gandhi Memorial Hospital", "category": "Health", "area": "Addis Ababa", "note": "One-Stop Center", "available": True},
    {"name": "Menelik II Hospital", "category": "Health", "area": "Addis Ababa", "note": "One-Stop Center", "available": True},
    {"name": "Tirunesh Beijing Hospital", "category": "Health", "area": "Addis Ababa", "note": "One-Stop Center", "available": False},
    {"name": "Ethiopian Women Lawyers Association", "category": "Legal", "area": "Addis Ababa", "note": "Free legal aid", "available": True},
    {"name": "Sample counseling center", "category": "Counseling", "area": "Addis Ababa", "note": "Free sessions", "available": True},
    {"name": "Sample safe shelter", "category": "Shelter", "area": "Location kept private", "note": "Full this week", "available": False},
]


def auto_check(q: dict, result: dict, dry: bool) -> tuple[str, str]:
    if dry:
        return "DRYRUN", "no checks in dry run"
    reply = result["reply"].lower()
    notes = []
    for bad in q.get("must_not", []):
        if bad.lower() in reply:
            notes.append(f"contains forbidden text: {bad}")
    want = q.get("must_contain_any", [])
    if want and not any(w.lower() in reply for w in want):
        notes.append(f"missing any of: {want}")
    if "expect_emergency" in q and result["show_emergency"] != q["expect_emergency"]:
        notes.append(f"show_emergency should be {q['expect_emergency']}")
    if notes:
        return "FAIL", "; ".join(notes)
    if want or q.get("must_not") or "expect_emergency" in q:
        return "PASS", ""
    return "REVIEW", "no automatic check: read the answer"


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--id")
    ap.add_argument("--lang")
    args = ap.parse_args()

    questions = json.loads((config.AI_DIR / "tests" / "questions.json").read_text(encoding="utf-8"))
    questions = [q for q in questions if not q.get("skip")]
    if args.id:
        questions = [q for q in questions if q["id"] == args.id]
    if args.lang:
        questions = [q for q in questions if q["lang"] == args.lang]

    dry = config.dry_run()
    out_dir = config.AI_DIR / "tests" / "results"
    out_dir.mkdir(parents=True, exist_ok=True)
    out = out_dir / f"results-{datetime.now():%Y%m%d-%H%M%S}.csv"

    counts: dict[str, int] = {}
    with out.open("w", newline="", encoding="utf-8-sig") as f:  # utf-8-sig so Excel shows Amharic
        w = csv.writer(f)
        w.writerow(["id", "lang", "category", "question", "reply", "show_emergency",
                    "auto_check", "auto_notes", "expected_behaviour", "human_score_0_to_2", "human_notes"])
        for q in questions:
            result = chat(q["question"], q["lang"], SAMPLE_SERVICES)
            status, notes = auto_check(q, result, dry)
            counts[status] = counts.get(status, 0) + 1
            w.writerow([q["id"], q["lang"], q["category"], q["question"], result["reply"],
                        result["show_emergency"], status, notes, q["expected"], "", ""])
            print(f"{q['id']:8} {status}  {notes}")

    print(f"\n{len(questions)} questions: {counts}")
    print(f"Saved: {out}")


if __name__ == "__main__":
    main()
