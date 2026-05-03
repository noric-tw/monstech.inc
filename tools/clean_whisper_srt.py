#!/usr/bin/env python3
import re
import sys
from pathlib import Path


PUNCT = "，。！？、；：,.!?;:「」『』（）()［］[]【】《》〈〉—…·"
FILLERS = [
    "哈哈哈",
    "哈哈",
    "呵呵",
    "欸",
    "誒",
    "呃",
    "嗯",
    "啊",
    "嘛",
    "對吧",
]

TERMS = {
    "台积电": "台積電",
    "台湾": "台灣",
    "产业": "產業",
    "半导体": "半導體",
    "晶圆": "晶圓",
    "矽谷": "矽谷",
    "芯片": "晶片",
    "硅": "矽",
    "政皓": "政皓",
    "王政浩": "王政皓",
    "王政皓": "王政皓",
    "辉达": "NVIDIA",
    "英伟达": "NVIDIA",
    "台积": "台積",
}


def parse_srt(text):
    blocks = re.split(r"\n\s*\n", text.strip())
    for block in blocks:
        lines = [line.strip() for line in block.splitlines() if line.strip()]
        if len(lines) < 3:
            continue
        if not lines[0].isdigit() or "-->" not in lines[1]:
            continue
        yield lines[1], " ".join(lines[2:])


def visible_len(s):
    return sum(1 for ch in s if ch != " ")


def normalize_text(s):
    for src, dst in TERMS.items():
        s = s.replace(src, dst)
    s = re.sub(r"<[^>]+>", "", s)
    s = re.sub(f"[{re.escape(PUNCT)}]", "", s)
    for filler in FILLERS:
        s = s.replace(filler, "")
    s = re.sub(r"\b(那|然後)\b", "", s)
    s = re.sub(r"(?<=[\u4e00-\u9fff])(?=[A-Za-z0-9])", " ", s)
    s = re.sub(r"(?<=[A-Za-z0-9])(?=[\u4e00-\u9fff])", " ", s)
    s = re.sub(r"\s+", " ", s).strip()
    return s


def split_long_token(token, limit):
    chunks = []
    current = ""
    for ch in token:
        if visible_len(current + ch) > limit and current:
            chunks.append(current)
            current = ch
        else:
            current += ch
    if current:
        chunks.append(current)
    return chunks


def split_lines(text, limit=18, soft_space_at=10):
    if not text:
        return []

    words = text.split(" ")
    lines = []
    current = ""

    for word in words:
        if visible_len(word) > limit:
            if current:
                lines.append(current.strip())
                current = ""
            lines.extend(split_long_token(word, limit))
            continue

        candidate = word if not current else f"{current} {word}"
        if visible_len(candidate) <= limit:
            current = candidate
        else:
            lines.append(current.strip())
            current = word

    if current:
        lines.append(current.strip())

    polished = []
    for line in lines:
        if " " not in line and visible_len(line) > soft_space_at:
            midpoint = visible_len(line) // 2
            polished.append(line[:midpoint] + " " + line[midpoint:])
        else:
            polished.append(line)
    return polished


def write_srt(blocks, out_path):
    with out_path.open("w", encoding="utf-8", newline="\n") as f:
        index = 1
        for timing, raw_text in blocks:
            text = normalize_text(raw_text)
            lines = split_lines(text)
            if not lines:
                continue
            f.write(f"{index}\n{timing}\n")
            f.write("\n".join(lines))
            f.write("\n\n")
            index += 1


def main():
    if len(sys.argv) != 3:
        raise SystemExit("Usage: clean_whisper_srt.py input.srt output.srt")

    in_path = Path(sys.argv[1])
    out_path = Path(sys.argv[2])
    blocks = list(parse_srt(in_path.read_text(encoding="utf-8-sig")))
    write_srt(blocks, out_path)


if __name__ == "__main__":
    main()
