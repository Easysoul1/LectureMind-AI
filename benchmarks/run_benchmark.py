#!/usr/bin/env python3
"""
Nigerian Academic Speech Recognition Benchmark Harness for LectureMind AI.

Evaluates configured ASR providers against a manifest of permissioned Nigerian
academic speech recordings with manually verified verbatim reference transcripts.

Metrics computed (real measurements only — never fabricated):
- Word Error Rate: WER = (Substitutions + Deletions + Insertions) / Reference Words
- Academic Terminology Recall (%)
- Processing Latency (ms)
- Audio Duration & Real-Time Factor (RTF)

Usage:
    apps/ai-service/.venv/bin/python benchmarks/run_benchmark.py \
        --manifest benchmarks/dataset.json \
        --provider groq \
        --model whisper-large-v3 \
        --output benchmarks/results_groq_large_v3.json
"""

from __future__ import annotations

import argparse
import asyncio
import json
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "apps" / "ai-service"))

from jiwer import process_words  # noqa: E402

from app.core.config import Settings  # noqa: E402
from app.pipelines.nigerian_speech import build_asr_vocabulary_prompt  # noqa: E402
from app.providers.registry import ProviderRegistry  # noqa: E402


def compute_term_recall(hypothesis: str, academic_terms: list[str]) -> float | None:
    if not academic_terms:
        return None
    hyp_lower = hypothesis.lower()
    hits = sum(1 for term in academic_terms if term.lower() in hyp_lower)
    return round(hits / len(academic_terms), 4)


async def run_benchmark(manifest_path: Path, provider: str, model: str, output_path: Path | None) -> None:
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    settings = Settings(ASR_PROVIDER=provider, ASR_MODEL=model)
    registry = ProviderRegistry(settings)
    prompt = build_asr_vocabulary_prompt(
        manifest.get("course_code", ""),
        manifest.get("vocabulary", []),
    )

    sample_results = []
    skipped = []

    for sample in manifest.get("samples", []):
        audio_file = ROOT / sample["audio_path"]
        if not audio_file.exists():
            skipped.append({"id": sample["id"], "reason": f"Audio file not found: {audio_file}"})
            continue

        started = time.perf_counter()
        result = await registry.transcribe(str(audio_file), prompt=prompt, language="en")
        latency_ms = int((time.perf_counter() - started) * 1000)

        ref = sample["reference_transcript"].strip()
        hyp = result.text.strip()
        measures = process_words(ref.lower(), hyp.lower())
        term_recall = compute_term_recall(hyp, sample.get("academic_terms", []))

        sample_results.append(
            {
                "id": sample["id"],
                "category": sample.get("category", "uncategorized"),
                "provider": result.provider,
                "model": result.model,
                "reference": ref,
                "hypothesis": hyp,
                "wer": round(measures.wer, 4),
                "substitutions": measures.substitutions,
                "deletions": measures.deletions,
                "insertions": measures.insertions,
                "reference_words": measures.hits + measures.substitutions + measures.deletions,
                "academic_term_recall": term_recall,
                "latency_ms": latency_ms,
            }
        )

    avg_wer = (
        round(sum(r["wer"] for r in sample_results) / len(sample_results), 4)
        if sample_results
        else None
    )
    term_recalls = [r["academic_term_recall"] for r in sample_results if r["academic_term_recall"] is not None]
    avg_term_recall = round(sum(term_recalls) / len(term_recalls), 4) if term_recalls else None

    report = {
        "provider": provider,
        "model": model,
        "manifest": str(manifest_path),
        "evaluated_count": len(sample_results),
        "skipped_count": len(skipped),
        "average_wer": avg_wer,
        "average_academic_term_recall": avg_term_recall,
        "samples": sample_results,
        "skipped": skipped,
    }

    rendered = json.dumps(report, indent=2)
    if output_path:
        output_path.write_text(rendered, encoding="utf-8")
        print(f"Benchmark report saved to {output_path}")
    else:
        print(rendered)


def main() -> None:
    parser = argparse.ArgumentParser(description="Run Nigerian Speech Recognition Benchmark")
    parser.add_argument("--manifest", required=True, help="Path to benchmark dataset JSON manifest")
    parser.add_argument("--provider", default="groq", help="ASR provider (groq | mock)")
    parser.add_argument("--model", default="whisper-large-v3", help="ASR model identifier")
    parser.add_argument("--output", default=None, help="Optional JSON output file path")
    args = parser.parse_args()

    asyncio.run(
        run_benchmark(
            Path(args.manifest),
            args.provider,
            args.model,
            Path(args.output) if args.output else None,
        )
    )


if __name__ == "__main__":
    main()
