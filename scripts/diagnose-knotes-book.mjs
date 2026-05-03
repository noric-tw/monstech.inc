import { readdir, readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, "..");
const defaultIndexedDbDir = path.join(
  process.env.HOME ?? "",
  "Library",
  "Application Support",
  "Knotes2",
  "IndexedDB",
  "file__0.indexeddb.leveldb",
);
const defaultManifestPath = path.join(projectRoot, "imports", "knotes2-local", "manifest.json");
const defaultOutputDir = path.join(projectRoot, "imports", "knotes2-local", "diagnostics");

function parseArgs() {
  const args = process.argv.slice(2);
  return {
    title: args[0] || "",
    indexedDbDir: process.env.KNOTES_INDEXEDDB_DIR || defaultIndexedDbDir,
    manifestPath: process.env.KNOTES_MANIFEST_PATH || defaultManifestPath,
    outputDir: process.env.KNOTES_DIAGNOSTIC_OUTPUT_DIR || defaultOutputDir,
  };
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
  if (type === 0x00) return { value: "", offset: offset + 1, type, byteLength: 0 };
  const lengthInfo = readVarint(buffer, offset + 1);
  if (!lengthInfo) return null;
  const start = lengthInfo.offset;
  const end = start + lengthInfo.value;
  if (end > buffer.length) return null;
  if (type === 0x22) return { value: buffer.subarray(start, end).toString("utf8"), offset: end, type, byteLength: lengthInfo.value };
  if (type === 0x63) return { value: buffer.subarray(start, end).toString("utf16le"), offset: end, type, byteLength: lengthInfo.value };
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

function cleanText(value) {
  return value
    .replace(/\r\n/g, "\n")
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "")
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

function quality(text) {
  const compact = text.replace(/\s/g, "");
  const chars = [...compact];
  if (!chars.length) return { score: 0, suspicious: true, reason: "empty" };
  const good = chars.filter((char) => /[\u4e00-\u9fffA-Za-z0-9，。、「」：；！？（）《》〈〉,.!?;:'"()\-+/%]/u.test(char)).length;
  const replacement = chars.filter((char) => char === "\uFFFD").length;
  const hangulOrIndic = chars.filter((char) => /[\u0900-\u0dff\u1100-\u11ff\uac00-\ud7af]/u.test(char)).length;
  const score = good / chars.length;
  return {
    score: Number(score.toFixed(3)),
    suspicious: score < 0.92 || replacement > 0 || hangulOrIndic > 0,
    reason: score < 0.92 ? "low-readable-ratio" : replacement > 0 ? "replacement-char" : hangulOrIndic > 0 ? "unexpected-script" : "ok",
  };
}

function parseBookRecords(buffer, sourceFile) {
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
    const title = cleanText(
      readFieldString(buffer, "bookTitle", idOffset, searchLimit) ||
        readFieldString(buffer, "bookTitleRaw", idOffset, searchLimit) ||
        readFieldString(buffer, "titleRaw", idOffset, searchLimit),
    );
    const author = cleanText(readFieldString(buffer, "authorRaw", idOffset, searchLimit));
    if (title || author) records.push({ id, title, author, sourceFile, offset: idOffset });
  }
  return records;
}

function parseContentRecords(buffer, sourceFile) {
  const records = [];
  const contentMarker = fieldMarker("content");
  let offset = 0;
  while (offset < buffer.length) {
    const contentOffset = buffer.indexOf(contentMarker, offset);
    if (contentOffset < 0) break;
    offset = contentOffset + contentMarker.length;
    const parsed = readSerializedString(buffer, offset);
    if (!parsed) continue;
    const window = buffer.subarray(contentOffset, Math.min(buffer.length, parsed.offset + 3500));
    const bookMatch = /"\x04book[\s\S]{0,120}?([0-9a-f]{24})/.exec(window.toString("latin1"));
    const content = stripHtml(parsed.value);
    if (bookMatch && content) {
      records.push({
        bookId: bookMatch[1],
        content,
        sourceFile,
        offset: contentOffset,
        encodingType: `0x${parsed.type.toString(16)}`,
        byteLength: parsed.byteLength,
        quality: quality(content),
      });
    }
  }
  return records;
}

async function main() {
  const options = parseArgs();
  if (!options.title) {
    console.error("Usage: node scripts/diagnose-knotes-book.mjs <book-title>");
    process.exit(1);
  }

  const manifest = JSON.parse(await readFile(options.manifestPath, "utf8"));
  const manifestMatches = (manifest.records ?? []).filter((record) => record.title === options.title);
  const levelFiles = (await readdir(options.indexedDbDir)).filter((file) => file.endsWith(".ldb") || file.endsWith(".log")).sort();
  const bookRecords = [];
  const contentRecords = [];
  for (const fileName of levelFiles) {
    const sourceFile = path.join(options.indexedDbDir, fileName);
    const buffer = await readFile(sourceFile);
    bookRecords.push(...parseBookRecords(buffer, sourceFile));
    contentRecords.push(...parseContentRecords(buffer, sourceFile));
  }

  const books = bookRecords.filter((record) => record.title === options.title);
  const bookIds = [...new Set(books.map((record) => record.id).filter(Boolean))];
  const contents = contentRecords.filter((record) => bookIds.includes(record.bookId));
  const report = {
    title: options.title,
    manifestMatches,
    knotesBookIds: bookIds,
    localContentCount: contents.length,
    cleanContentCount: contents.filter((record) => !record.quality.suspicious).length,
    suspiciousContentCount: contents.filter((record) => record.quality.suspicious).length,
    contents: contents.map((record, index) => ({
      index: index + 1,
      bookId: record.bookId,
      sourceFile: record.sourceFile,
      offset: record.offset,
      encodingType: record.encodingType,
      byteLength: record.byteLength,
      quality: record.quality,
      preview: record.content.slice(0, 260),
    })),
  };

  await mkdir(options.outputDir, { recursive: true });
  const outPath = path.join(options.outputDir, `${options.title.replace(/[\\/:*?"<>|]/g, "-")}.json`);
  await writeFile(outPath, `${JSON.stringify(report, null, 2)}\n`, "utf8");
  console.log(JSON.stringify({
    title: report.title,
    manifestMatches: report.manifestMatches.length,
    knotesBookIds: report.knotesBookIds,
    localContentCount: report.localContentCount,
    cleanContentCount: report.cleanContentCount,
    suspiciousContentCount: report.suspiciousContentCount,
    report: outPath,
  }, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
