import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const defaultIndexedDbDir = path.join(
  process.env.HOME ?? "",
  "Library",
  "Application Support",
  "Knotes2",
  "IndexedDB",
  "file__0.indexeddb.leveldb",
);
const defaultOutputDir = path.join(process.env.HOME ?? ".", "Desktop", "knotes2-md");

function parseArgs() {
  const args = process.argv.slice(2);
  const options = {
    indexedDbDir: process.env.KNOTES_INDEXEDDB_DIR || defaultIndexedDbDir,
    outputDir: process.env.KNOTES_MARKDOWN_OUTPUT_DIR || defaultOutputDir,
  };
  for (let index = 0; index < args.length; index += 1) {
    if (args[index] === "--indexeddb-dir") {
      options.indexedDbDir = args[index + 1];
      index += 1;
    } else if (args[index] === "--output-dir") {
      options.outputDir = args[index + 1];
      index += 1;
    }
  }
  return options;
}

function readVarint(buffer, offset) {
  let value = 0;
  let shift = 0;
  let cursor = offset;
  while (cursor < buffer.length) {
    const byte = buffer[cursor];
    value |= (byte & 0x7f) << shift;
    cursor += 1;
    if ((byte & 0x80) === 0) return { value, offset: cursor };
    shift += 7;
  }
  return null;
}

function readSerializedString(buffer, offset) {
  const type = buffer[offset];
  if (type === 0x00) return { value: "", offset: offset + 1 };
  const lengthInfo = readVarint(buffer, offset + 1);
  if (!lengthInfo) return null;
  if (type === 0x22) {
    const start = lengthInfo.offset;
    const end = start + lengthInfo.value;
    return { value: buffer.subarray(start, end).toString("utf8"), offset: end };
  }
  if (type === 0x63) {
    const start = lengthInfo.offset;
    const end = start + lengthInfo.value;
    return { value: buffer.subarray(start, end).toString("utf16le"), offset: end };
  }
  return null;
}

function fieldMarker(name) {
  return Buffer.concat([Buffer.from([0x22, Buffer.byteLength(name)]), Buffer.from(name, "utf8")]);
}

function readFieldString(buffer, fieldName, startOffset = 0, searchLimit = buffer.length) {
  const marker = fieldMarker(fieldName);
  const markerOffset = buffer.indexOf(marker, startOffset);
  if (markerOffset < 0 || markerOffset > searchLimit) return "";
  const parsed = readSerializedString(buffer, markerOffset + marker.length);
  return parsed?.value?.trim() ?? "";
}

function readFieldStringArray(buffer, fieldName, startOffset = 0, searchLimit = buffer.length) {
  const marker = fieldMarker(fieldName);
  const markerOffset = buffer.indexOf(marker, startOffset);
  if (markerOffset < 0 || markerOffset > searchLimit) return [];

  const nextFieldOffset =
    ["authorId", "cover", "link", "lastAccessed"]
      .map((name) => buffer.indexOf(fieldMarker(name), markerOffset + marker.length))
      .filter((offset) => offset > markerOffset)
      .sort((a, b) => a - b)[0] ?? searchLimit;

  const values = [];
  let cursor = markerOffset + marker.length;
  while (cursor < nextFieldOffset) {
    const parsed = readSerializedString(buffer, cursor);
    if (parsed?.value) {
      values.push(cleanText(parsed.value));
      cursor = parsed.offset;
    } else {
      cursor += 1;
    }
  }
  return values.filter(Boolean);
}

function cleanText(value) {
  return value
    .replace(/\r\n/g, "\n")
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\uFFFD]/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function stripHtml(value) {
  return cleanText(
    value
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/p>/gi, "\n")
      .replace(/<[^>]+>/g, "")
      .replace(/&nbsp;/g, " ")
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"'),
  );
}

function contentQuality(text) {
  const compact = text.replace(/\s/g, "");
  const chars = [...compact];
  if (!chars.length) return { score: 0, suspicious: true, reason: "empty" };
  const readable = chars.filter((char) =>
    /[\u4e00-\u9fffA-Za-z0-9，。、「」：；！？（）《》〈〉,.!?;:'"()\-+/%]/u.test(char),
  ).length;
  const replacement = chars.filter((char) => char === "\uFFFD").length;
  const unexpectedScript = chars.filter((char) => /[\u0900-\u0dff\u1100-\u11ff\uac00-\ud7af]/u.test(char)).length;
  const score = readable / chars.length;
  return {
    score,
    suspicious: score < 0.92 || replacement > 0 || unexpectedScript > 0,
    reason: score < 0.92 ? "low-readable-ratio" : replacement > 0 ? "replacement-char" : unexpectedScript > 0 ? "unexpected-script" : "ok",
  };
}

function slugify(value) {
  return value
    .trim()
    .replace(/[\\/:*?"<>|]/g, "-")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 90) || "untitled";
}

function normalizeTitle(value) {
  return cleanText(value).replace(/\s+/g, " ").toLocaleLowerCase();
}

function parseBookRecords(buffer) {
  const records = [];
  const idMarker = Buffer.from([0x22, 0x02, 0x69, 0x64, 0x22, 0x18]);
  let offset = 0;
  while (offset < buffer.length) {
    const idOffset = buffer.indexOf(idMarker, offset);
    if (idOffset < 0) break;
    const idStart = idOffset + idMarker.length;
    const id = buffer.subarray(idStart, idStart + 24).toString("utf8");
    offset = idStart + 24;
    if (!/^[0-9a-f]{24}$/.test(id)) continue;
    const searchLimit = Math.min(buffer.length, idOffset + 2500);
    const hasBookShape =
      buffer.indexOf(fieldMarker("bookTitle"), idOffset) > -1 ||
      buffer.indexOf(fieldMarker("titleRaw"), idOffset) > -1 ||
      buffer.indexOf(fieldMarker("author"), idOffset) > -1;
    if (!hasBookShape) continue;
    const title = cleanText(
      readFieldString(buffer, "bookTitle", idOffset, searchLimit) ||
        readFieldString(buffer, "bookTitleRaw", idOffset, searchLimit) ||
        readFieldString(buffer, "titleRaw", idOffset, searchLimit),
    );
    const author = cleanText(
      readFieldString(buffer, "authorRaw", idOffset, searchLimit) ||
        readFieldStringArray(buffer, "author", idOffset, searchLimit).join("; "),
    );
    if (title || author) records.push({ id, title, author });
  }
  return records;
}

function parseContentRecords(buffer) {
  const records = [];
  const contentMarker = Buffer.from([0x22, 0x07, ...Buffer.from("content")]);
  let offset = 0;
  while (offset < buffer.length) {
    const contentOffset = buffer.indexOf(contentMarker, offset);
    if (contentOffset < 0) break;
    offset = contentOffset + contentMarker.length;
    const parsed = readSerializedString(buffer, offset);
    if (!parsed) continue;
    const window = buffer.subarray(contentOffset, Math.min(buffer.length, parsed.offset + 3500));
    const bookMatch = /"\x04book[\s\S]{0,80}?([0-9a-f]{24})/.exec(window.toString("latin1"));
    if (!bookMatch) continue;
    const content = stripHtml(parsed.value);
    if (content) records.push({ bookId: bookMatch[1], content, quality: contentQuality(content) });
  }
  return records;
}

async function main() {
  const options = parseArgs();
  const files = (await readdir(options.indexedDbDir))
    .filter((fileName) => fileName.endsWith(".ldb") || fileName.endsWith(".log"))
    .sort();
  const books = new Map();
  const skipped = [];

  for (const fileName of files) {
    const buffer = await readFile(path.join(options.indexedDbDir, fileName));
    for (const book of parseBookRecords(buffer)) {
      const current = books.get(book.id) ?? { id: book.id, title: "", author: "", contents: [] };
      if (!current.title && book.title) current.title = book.title;
      if (!current.author && book.author) current.author = book.author;
      books.set(book.id, current);
    }
    for (const item of parseContentRecords(buffer)) {
      const current = books.get(item.bookId) ?? { id: item.bookId, title: "", author: "", contents: [] };
      if (item.quality.suspicious) {
        skipped.push({
          bookId: item.bookId,
          reason: item.quality.reason,
          score: Number(item.quality.score.toFixed(3)),
          preview: item.content.slice(0, 160),
        });
        books.set(item.bookId, current);
        continue;
      }
      current.contents.push(item.content);
      books.set(item.bookId, current);
    }
  }

  const readyRecords = [...books.values()]
    .filter((book) => book.title && book.contents.length > 0)
    .sort((a, b) => a.title.localeCompare(b.title, "zh-Hant"));

  const mergedByTitle = new Map();
  for (const book of readyRecords) {
    const key = normalizeTitle(book.title);
    const current = mergedByTitle.get(key) ?? {
      title: book.title,
      author: "",
      ids: [],
      contents: [],
    };
    if (!current.author || book.author.length > current.author.length) current.author = book.author;
    current.ids.push(book.id);
    for (const content of book.contents) {
      if (!current.contents.includes(content)) current.contents.push(content);
    }
    mergedByTitle.set(key, current);
  }

  const ready = [...mergedByTitle.values()].sort((a, b) => a.title.localeCompare(b.title, "zh-Hant"));

  await mkdir(options.outputDir, { recursive: true });
  let written = 0;
  for (const book of ready) {
    const markdown = [
      `# ${book.title}`,
      "",
      `- 作者：${book.author || "未知"}`,
      `- Knotes book ids：${book.ids.join(", ")}`,
      `- 書摘段落數：${book.contents.length}`,
      "",
      "## 書摘",
      "",
      ...book.contents.map((content, index) => `### ${index + 1}\n\n${content}`),
      "",
    ].join("\n");
    const filename = `${slugify(book.title)}.md`;
    await writeFile(path.join(options.outputDir, filename), markdown, "utf8");
    written += 1;
  }

  const index = [
    "# Knotes2 Markdown Export",
    "",
    `- Source book ids with title and excerpts: ${readyRecords.length}`,
    `- Exported unique-title books: ${written}`,
    `- Suspicious excerpt blocks skipped: ${skipped.length}`,
    `- Output dir: ${options.outputDir}`,
    "",
    "## Books",
    ...ready.map((book) => `- ${book.title}${book.author ? ` / ${book.author}` : ""} (${book.contents.length})`),
    "",
  ].join("\n");
  await writeFile(path.join(options.outputDir, "INDEX.md"), index, "utf8");
  const skippedLines = [
    "# Skipped Suspicious Knotes2 Excerpts",
    "",
    `- Count: ${skipped.length}`,
    "",
    ...skipped.map(
      (item, index) =>
        `## ${index + 1}. ${item.bookId}\n\n- Reason: ${item.reason}\n- Score: ${item.score}\n\n${item.preview}`,
    ),
    "",
  ];
  await writeFile(path.join(options.outputDir, "SKIPPED-SUSPICIOUS.md"), skippedLines.join("\n"), "utf8");
  console.log(`Exported ${written} Markdown files to ${options.outputDir}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
