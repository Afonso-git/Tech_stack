"""Measure how well the configured model detects attacks in the sample logs.

Usage (from backend/, with Ollama running and the model pulled):

    python evaluate.py                      # uses OLLAMA_MODEL / OLLAMA_HOST from the environment or .env
    python evaluate.py --runs 3             # repeat each sample to see how stable the answers are
    python evaluate.py --output results.md  # also save the Markdown table
    python evaluate.py --record ../frontend/src/demo/recordings.json   # save the answers for the online demo

Prints a Markdown table to paste in the README, and exits with 1 if any check fails.
"""

import argparse
import json
import sys
import time
from dataclasses import dataclass
from datetime import date
from pathlib import Path

from app.config import settings
from app.schemas import Analysis
from app.services.ai_service import AIServiceError, analyze_log_with_ai

SAMPLES_DIR = Path(__file__).resolve().parent.parent / "samples"
SEVERITY_RANK = {"UNKNOWN": -1, "NONE": 0, "LOW": 1, "MEDIUM": 2, "HIGH": 3, "CRITICAL": 4}


@dataclass
class Result:
    sample: str
    expected: str
    detected: str
    severity: str
    passed: bool
    seconds: float
    analysis: Analysis | None = None  # None when the model gave no usable answer


def grade(expectation: dict, analysis: Analysis) -> bool:
    """An attack passes when it is named and rated at least min_severity; a clean log passes at NONE or LOW."""
    if expectation["attack"] is None:
        return analysis.severity in ("NONE", "LOW")

    name = analysis.detected_vulnerability.lower()
    named = any(keyword in name for keyword in expectation["keywords"])
    severe_enough = SEVERITY_RANK[analysis.severity] >= SEVERITY_RANK[expectation["min_severity"]]
    return named and severe_enough


def evaluate(samples_dir: Path = SAMPLES_DIR, runs: int = 1, analyze=analyze_log_with_ai) -> list[Result]:
    expectations = json.loads((samples_dir / "expected.json").read_text())
    results = []
    for filename, expectation in expectations.items():
        log_text = (samples_dir / filename).read_text()
        for _ in range(runs):
            start = time.perf_counter()
            answered = True
            try:
                analysis = analyze(log_text)
            except AIServiceError as exc:
                answered = False
                analysis = Analysis(detected_vulnerability=f"Error: {exc}", severity="UNKNOWN")
            results.append(
                Result(
                    sample=filename,
                    expected=expectation["attack"] or "none",
                    detected=analysis.detected_vulnerability,
                    severity=analysis.severity,
                    passed=grade(expectation, analysis),
                    seconds=time.perf_counter() - start,
                    analysis=analysis if answered else None,
                )
            )
    return results


def to_markdown(results: list[Result], model: str) -> str:
    passed = sum(r.passed for r in results)
    lines = [
        f"Model: `{model}` · {passed}/{len(results)} checks passed",
        "",
        "| Sample | Expected | Detected | Severity | Result | Time (s) |",
        "| --- | --- | --- | --- | --- | --- |",
    ]
    for r in results:
        detected = r.detected.replace("|", "/")[:60]
        verdict = "pass" if r.passed else "FAIL"
        lines.append(f"| {r.sample} | {r.expected} | {detected} | {r.severity} | {verdict} | {r.seconds:.1f} |")
    return "\n".join(lines)


def to_recordings(results: list[Result], model: str, samples_dir: Path = SAMPLES_DIR) -> dict:
    """Answers for the online demo: the first run of each sample, unedited, right or wrong."""
    first_runs: dict[str, Result] = {}
    for result in results:
        first_runs.setdefault(result.sample, result)

    unanswered = [r.sample for r in first_runs.values() if r.analysis is None]
    if unanswered:
        raise ValueError(f"No answer to record for: {', '.join(unanswered)}")

    return {
        "model": model,
        "recorded_at": date.today().isoformat(),
        "samples": [
            {
                "filename": r.sample,
                "log_content": (samples_dir / r.sample).read_text(),
                "analysis": r.analysis.model_dump(),
            }
            for r in first_runs.values()
        ],
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--runs", type=int, default=1, help="times to analyse each sample")
    parser.add_argument("--samples", type=Path, default=SAMPLES_DIR, help="folder with the logs and expected.json")
    parser.add_argument("--output", type=Path, help="also write the Markdown table to this file")
    parser.add_argument("--record", type=Path, help="save the answers as JSON for the online demo")
    args = parser.parse_args()

    results = evaluate(args.samples, args.runs)
    report = to_markdown(results, settings.ollama_model)
    print(report)
    if args.output:
        args.output.write_text(report + "\n")
    if args.record:
        recordings = to_recordings(results, settings.ollama_model, args.samples)
        args.record.write_text(json.dumps(recordings, indent=2, ensure_ascii=False) + "\n")
    return 0 if all(r.passed for r in results) else 1


if __name__ == "__main__":
    sys.exit(main())
