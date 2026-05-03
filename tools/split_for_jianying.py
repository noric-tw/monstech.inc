#!/usr/bin/env python3
"""Split transcript text into CapCut/Jianying-friendly chunks.

The tool corrects common mistaken host-name transcriptions to 王政皓 and
splits the cleaned transcript into text files no longer than a configurable
visible-character limit. It can also split by estimated audio time, which is
usually better for CapCut/Jianying transcript matching. It accepts plain text or
SRT input.
"""

from __future__ import annotations

import argparse
import re
import sys
from pathlib import Path


HOST_NAME_FIXES = {
    "王章浩": "王政皓",
    "王政浩": "王政皓",
    "王正皓": "王政皓",
    "王正浩": "王政皓",
}

SRT_INDEX_RE = re.compile(r"^\d+$")
SRT_TIMING_RE = re.compile(
    r"^\d{2}:\d{2}:\d{2},\d{3}\s+-->\s+\d{2}:\d{2}:\d{2},\d{3}"
)


def visible_len(text: str) -> int:
    """Count visible characters, excluding whitespace used only for layout."""
    return sum(1 for ch in text if not ch.isspace())


def strip_srt(text: str) -> str:
    lines = []
    for line in text.splitlines():
        clean = line.strip()
        if not clean:
            lines.append("")
            continue
        if SRT_INDEX_RE.match(clean) or SRT_TIMING_RE.match(clean):
            continue
        lines.append(clean)
    return "\n".join(lines)


def correct_host_name(text: str) -> str:
    for wrong, correct in HOST_NAME_FIXES.items():
        text = text.replace(wrong, correct)
    return text


def normalize_text(text: str) -> str:
    text = text.replace("\ufeff", "")
    text = strip_srt(text)
    text = correct_host_name(text)
    text = re.sub(r"[ \t]+", " ", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()


def split_units(text: str) -> list[str]:
    """Split by paragraph first, then sentence-like boundaries."""
    paragraphs = [p.strip() for p in re.split(r"\n\s*\n", text) if p.strip()]
    units: list[str] = []

    for paragraph in paragraphs:
        parts = re.split(r"(?<=[。！？!?])\s*", paragraph)
        parts = [part.strip() for part in parts if part.strip()]
        units.extend(parts or [paragraph])

    return units


def hard_split(text: str, limit: int) -> list[str]:
    chunks: list[str] = []
    current = []
    count = 0

    for ch in text:
        extra = 0 if ch.isspace() else 1
        if count + extra > limit and current:
            chunks.append("".join(current).strip())
            current = []
            count = 0
        current.append(ch)
        count += extra

    if current:
        chunks.append("".join(current).strip())
    return chunks


def split_chunks(text: str, limit: int) -> list[str]:
    chunks: list[str] = []
    current: list[str] = []
    current_len = 0

    for unit in split_units(text):
        unit_len = visible_len(unit)
        if unit_len > limit:
            if current:
                chunks.append("\n\n".join(current).strip())
                current = []
                current_len = 0
            chunks.extend(hard_split(unit, limit))
            continue

        separator_len = 0
        if current:
            separator_len = 0
        if current and current_len + separator_len + unit_len > limit:
            chunks.append("\n\n".join(current).strip())
            current = [unit]
            current_len = unit_len
        else:
            current.append(unit)
            current_len += separator_len + unit_len

    if current:
        chunks.append("\n\n".join(current).strip())

    return chunks


def cumulative_lengths(units: list[str]) -> list[int]:
    totals = []
    total = 0
    for unit in units:
        total += visible_len(unit)
        totals.append(total)
    return totals


def split_by_estimated_minutes(
    text: str,
    duration_minutes: float,
    chunk_minutes: float,
    limit: int,
) -> list[str]:
    """Split transcript into chunks aligned to estimated audio time.

    Without real word timestamps, the best approximation is visible-character
    ratio. Boundaries are snapped to existing paragraph/sentence-like units.
    If a time chunk would exceed limit, it is further split by the normal limit.
    """
    units = split_units(text)
    if not units:
        return []

    total_chars = visible_len(text)
    if total_chars == 0 or duration_minutes <= 0 or chunk_minutes <= 0:
        return split_chunks(text, limit)

    targets = []
    elapsed = chunk_minutes
    while elapsed < duration_minutes:
        targets.append(round(total_chars * (elapsed / duration_minutes)))
        elapsed += chunk_minutes

    totals = cumulative_lengths(units)
    boundary_indexes = []
    start_index = 0
    for target in targets:
        best_index = start_index
        best_delta = None
        for index in range(start_index, len(units) - 1):
            delta = abs(totals[index] - target)
            if best_delta is None or delta < best_delta:
                best_delta = delta
                best_index = index
            elif totals[index] > target:
                break
        boundary_indexes.append(best_index + 1)
        start_index = best_index + 1

    chunks = []
    start = 0
    for end in boundary_indexes + [len(units)]:
        chunk = "\n".join(units[start:end]).strip()
        if visible_len(chunk) > limit:
            chunks.extend(split_chunks(chunk, limit))
        elif chunk:
            chunks.append(chunk)
        start = end

    return chunks


def write_chunks(chunks: list[str], input_path: Path | None, output_dir: Path) -> None:
    output_dir.mkdir(parents=True, exist_ok=True)
    stem = input_path.stem if input_path else "jianying_transcript"
    width = max(2, len(str(len(chunks))))

    for index, chunk in enumerate(chunks, start=1):
        path = output_dir / f"{stem}_part_{index:0{width}d}.txt"
        path.write_text(chunk + "\n", encoding="utf-8")
        print(f"{path} ({visible_len(chunk)} chars)")


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Split transcript text into <=5000-character chunks for Jianying matching."
    )
    parser.add_argument(
        "input",
        nargs="?",
        help="Plain text or SRT file. If omitted, reads from stdin.",
    )
    parser.add_argument(
        "-o",
        "--output-dir",
        default="jianying_parts",
        help="Directory for split text files. Default: jianying_parts",
    )
    parser.add_argument(
        "-l",
        "--limit",
        type=int,
        default=5000,
        help="Maximum visible characters per part. Default: 5000",
    )
    parser.add_argument(
        "--duration-minutes",
        type=float,
        help="Audio duration in minutes. Enables estimated time-based splitting.",
    )
    parser.add_argument(
        "--chunk-minutes",
        type=float,
        default=15,
        help="Target minutes per part when --duration-minutes is set. Default: 15",
    )
    return parser.parse_args()


def main() -> None:
    args = parse_args()
    input_path = Path(args.input) if args.input else None

    if input_path:
        raw_text = input_path.read_text(encoding="utf-8-sig")
    else:
        raw_text = sys.stdin.read()

    text = normalize_text(raw_text)
    if not text:
        raise SystemExit("No transcript text found.")

    if args.duration_minutes:
        chunks = split_by_estimated_minutes(
            text,
            duration_minutes=args.duration_minutes,
            chunk_minutes=args.chunk_minutes,
            limit=args.limit,
        )
    else:
        chunks = split_chunks(text, args.limit)
    write_chunks(chunks, input_path, Path(args.output_dir))
    print(f"\nDone: {len(chunks)} part(s), {visible_len(text)} visible chars total.")


if __name__ == "__main__":
    main()
