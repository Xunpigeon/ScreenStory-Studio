"""Read-only checks for ScreenStory keystroke logs. All event times are seconds."""
import argparse
import json
import math
from pathlib import Path
from statistics import median

def check(rows, fps, history):
    if not isinstance(rows, list) or not rows or not math.isfinite(fps) or fps <= 0 or history < 0:
        raise ValueError("Provide a nonempty list, positive fps and nonnegative history")
    errors, repeated, short, regular, seen, gaps = [], [], [], [], [], []
    measured = {"visible": 0, "audio": 0}
    prev = None
    for i, row in enumerate(rows):
        if not isinstance(row, dict) or not row.get("key"):
            raise ValueError(f"missing key at {i}")
        t = float(row["time"])
        if not math.isfinite(t) or t < 0:
            raise ValueError(f"invalid time at {i}")
        if prev is not None:
            gap = t - prev
            gaps.append(gap)
            if gap < 0:
                errors.append([i, "order"])
            elif gap < 1 / fps - 1e-6:
                short.append(i)
            if len(gaps) >= 6 and max(gaps[-6:]) - min(gaps[-6:]) < .005:
                regular.append(i)
        prev = t
        sample = row.get("sample", row.get("source_ms"))
        if sample is not None and history and sample in seen[-history:]:
            repeated.append(i)
        seen.append(sample)
        for field in measured:
            if row.get(field) is None:
                continue
            measured[field] += 1
            delta = float(row[field]) - t
            low = -.001 if field == "visible" else -1 / fps - .001
            if not low <= delta <= 1 / fps + .001:
                errors.append([i, field, round(delta, 5)])
    return dict(events=len(rows), samples=len(set(seen) - {None}), unknown_samples=seen.count(None),
                measured=measured, errors=errors, recent_reuse=repeated, fast=short,
                regular_run_ends=regular, median_seconds=round(median(gaps), 4) if gaps else None)

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("log", type=Path)
    parser.add_argument("--fps", type=float, default=30)
    parser.add_argument("--history", type=int, default=13)
    args = parser.parse_args()
    report = check(json.loads(args.log.read_text(encoding="utf-8-sig")), args.fps, args.history)
    print(json.dumps(report, indent=2))
    raise SystemExit(int(bool(report["errors"])))
