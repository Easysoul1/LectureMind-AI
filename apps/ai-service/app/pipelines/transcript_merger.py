import re
from dataclasses import dataclass

from app.schemas.contracts import NoisySection, TranscriptSegmentSchema


@dataclass
class ChunkTranscriptInput:
    chunk_index: int
    start_offset_seconds: float
    segments: list[TranscriptSegmentSchema]


def _normalize_word(word: str) -> str:
    return re.sub(r"[^a-z0-9]", "", word.lower())


def _deduplicate_boundary_overlap(prev_text: str, next_text: str, max_window: int = 24) -> str:
    """
    Remove duplicated overlapping words between the tail of prev_text and the head of next_text
    without discarding genuine new lecture content.
    """
    prev_words = prev_text.strip().split()
    next_words = next_text.strip().split()
    if not prev_words or not next_words:
        return next_text.strip()

    prev_norm = [_normalize_word(w) for w in prev_words]
    next_norm = [_normalize_word(w) for w in next_words]

    # Exact suffix-prefix overlap check (down to 3 words)
    limit = min(len(prev_norm), len(next_norm), max_window)
    for k in range(limit, 2, -1):
        if prev_norm[-k:] == next_norm[:k]:
            remaining = next_words[k:]
            return " ".join(remaining).strip()

    # Check if next_text is almost entirely contained in the trailing window of prev_text
    tail_str = " ".join(prev_norm[-max_window:])
    next_str = " ".join(next_norm)
    if next_str and len(next_norm) >= 4 and next_str in tail_str:
        return ""

    return next_text.strip()


def merge_chunk_transcripts(
    chunk_outputs: list[ChunkTranscriptInput],
    noisy_sections: list[NoisySection] | None = None,
) -> tuple[str, list[TranscriptSegmentSchema]]:
    """
    Merge chunk-level transcripts in chronological order:
    1. Translate chunk-local timestamps to absolute original recording timestamps.
    2. Remove duplicate overlap text across chunk boundaries.
    3. Flag segments that overlap detected noisy/dead-air sections.
    """
    ordered = sorted(chunk_outputs, key=lambda c: (c.chunk_index, c.start_offset_seconds))
    merged: list[TranscriptSegmentSchema] = []
    noisy = noisy_sections or []

    for chunk in ordered:
        offset = chunk.start_offset_seconds
        sorted_segs = sorted(chunk.segments, key=lambda s: s.start_seconds)
        for seg in sorted_segs:
            abs_start = round(offset + seg.start_seconds, 3)
            abs_end = round(offset + max(seg.end_seconds, seg.start_seconds), 3)
            text = seg.text.strip()
            if not text:
                continue

            if merged:
                prev_seg = merged[-1]
                # Only attempt overlap deduplication if this segment comes from a subsequent chunk
                # and falls within or immediately after the previous segment's timestamp window.
                if (
                    chunk.chunk_index != prev_seg.chunk_index
                    and abs_start <= prev_seg.end_seconds + 5.0
                ):
                    deduped = _deduplicate_boundary_overlap(prev_seg.text, text)
                    if not deduped:
                        # Completely duplicated overlap segment — skip
                        continue
                    text = deduped

            is_uncertain = seg.is_uncertain
            uncertainty_reason = seg.uncertainty_reason

            if "[inaudible]" in text.lower() or "[unclear]" in text.lower():
                is_uncertain = True
                uncertainty_reason = (
                    f"{uncertainty_reason}; " if uncertainty_reason else ""
                ) + "Marked inaudible/unclear in ASR output"

            for ns in noisy:
                if ns.end_seconds > ns.start_seconds and not (
                    abs_end < ns.start_seconds or abs_start > ns.end_seconds
                ):
                    is_uncertain = True
                    uncertainty_reason = (
                        f"{uncertainty_reason}; " if uncertainty_reason else ""
                    ) + f"Overlaps audio quality warning: {ns.reason}"
                    break

            merged.append(
                TranscriptSegmentSchema(
                    segment_index=len(merged),
                    chunk_index=chunk.chunk_index,
                    start_seconds=abs_start,
                    end_seconds=abs_end,
                    text=text,
                    speaker_label=seg.speaker_label,
                    confidence=seg.confidence,
                    is_uncertain=is_uncertain,
                    uncertainty_reason=uncertainty_reason,
                )
            )

    full_text = " ".join(seg.text for seg in merged).strip()
    return full_text, merged
