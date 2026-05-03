import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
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
const defaultOutputDir = path.join(projectRoot, "imports", "knotes2-local");

function parseArgs() {
  const args = process.argv.slice(2);
  const options = {
    indexedDbDir: process.env.KNOTES_INDEXEDDB_DIR || defaultIndexedDbDir,
    outputDir: process.env.KNOTES_OUTPUT_DIR || defaultOutputDir,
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
    if ((byte & 0x80) === 0) {
      return { value, offset: cursor };
    }
    shift += 7;
  }

  return null;
}

function readSerializedString(buffer, offset) {
  const type = buffer[offset];
  if (type === 0x00) {
    return { value: "", offset: offset + 1 };
  }

  const lengthInfo = readVarint(buffer, offset + 1);
  if (!lengthInfo) {
    return null;
  }

  if (type === 0x22) {
    const start = lengthInfo.offset;
    const end = start + lengthInfo.value;
    return {
      value: buffer.subarray(start, end).toString("utf8"),
      offset: end,
    };
  }

  if (type === 0x63) {
    const start = lengthInfo.offset;
    const end = start + lengthInfo.value;
    return {
      value: buffer.subarray(start, end).toString("utf16le"),
      offset: end,
    };
  }

  return null;
}

function readFieldString(buffer, fieldName, startOffset = 0, searchLimit = buffer.length) {
  const marker = Buffer.concat([
    Buffer.from([0x22, Buffer.byteLength(fieldName)]),
    Buffer.from(fieldName, "utf8"),
  ]);
  const markerOffset = buffer.indexOf(marker, startOffset);
  if (markerOffset < 0 || markerOffset > searchLimit) {
    return "";
  }

  const valueOffset = markerOffset + marker.length;
  const parsed = readSerializedString(buffer, valueOffset);
  return parsed?.value?.trim() ?? "";
}

function readFieldStringArray(buffer, fieldName, startOffset = 0, searchLimit = buffer.length) {
  const marker = Buffer.concat([
    Buffer.from([0x22, Buffer.byteLength(fieldName)]),
    Buffer.from(fieldName, "utf8"),
  ]);
  const markerOffset = buffer.indexOf(marker, startOffset);
  if (markerOffset < 0 || markerOffset > searchLimit) {
    return [];
  }

  const nextKnownFieldOffset = [
    "authorId",
    "cover",
    "link",
    "lastAccessed",
  ]
    .map((name) =>
      buffer.indexOf(
        Buffer.concat([Buffer.from([0x22, Buffer.byteLength(name)]), Buffer.from(name, "utf8")]),
        markerOffset + marker.length,
      ),
    )
    .filter((offset) => offset > markerOffset)
    .sort((a, b) => a - b)[0] ?? searchLimit;

  const values = [];
  let cursor = markerOffset + marker.length;
  while (cursor < nextKnownFieldOffset) {
    const parsed = readSerializedString(buffer, cursor);
    if (parsed?.value) {
      values.push(cleanText(parsed.value));
      cursor = parsed.offset;
      continue;
    }
    cursor += 1;
  }
  return values.filter(Boolean);
}

function cleanText(value) {
  return value
    .replace(/\r\n/g, "\n")
    .replace(/\u0000/g, "")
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

function parseBookRecords(buffer, sourceFile) {
  const records = [];
  const idMarker = Buffer.from([0x22, 0x02, 0x69, 0x64, 0x22, 0x18]);
  let offset = 0;

  while (offset < buffer.length) {
    const idOffset = buffer.indexOf(idMarker, offset);
    if (idOffset < 0) {
      break;
    }
    const idStart = idOffset + idMarker.length;
    const id = buffer.subarray(idStart, idStart + 24).toString("utf8");
    offset = idStart + 24;
    if (!/^[0-9a-f]{24}$/.test(id)) {
      continue;
    }

    const searchLimit = Math.min(buffer.length, idOffset + 2500);
    const hasBookShape =
      buffer.indexOf(Buffer.from([0x22, 0x08, ...Buffer.from("titleRaw")]), idOffset) > -1 ||
      buffer.indexOf(Buffer.from([0x22, 0x0c, ...Buffer.from("bookTitleRaw")]), idOffset) > -1 ||
      buffer.indexOf(Buffer.from([0x22, 0x09, ...Buffer.from("authorRaw")]), idOffset) > -1;
    if (!hasBookShape) {
      continue;
    }

    const rawTitle = readFieldString(buffer, "titleRaw", idOffset, searchLimit);
    const bookTitleRaw = readFieldString(buffer, "bookTitleRaw", idOffset, searchLimit);
    const bookTitle = readFieldString(buffer, "bookTitle", idOffset, searchLimit);
    const authorRaw = readFieldString(buffer, "authorRaw", idOffset, searchLimit);
    const authors = readFieldStringArray(buffer, "author", idOffset, searchLimit);
    const title = cleanText(bookTitle || bookTitleRaw || rawTitle);
    const author = cleanText(authorRaw || authors.join("; "));
    if (!title && !author) {
      continue;
    }

    records.push({
      id,
      title,
      author,
      sourceFile,
    });
  }

  return records;
}

function parseContentRecords(buffer, sourceFile) {
  const records = [];
  const contentMarker = Buffer.from([0x22, 0x07, ...Buffer.from("content")]);
  let offset = 0;

  while (offset < buffer.length) {
    const contentOffset = buffer.indexOf(contentMarker, offset);
    if (contentOffset < 0) {
      break;
    }
    offset = contentOffset + contentMarker.length;
    const parsed = readSerializedString(buffer, offset);
    if (!parsed) {
      continue;
    }

    const window = buffer.subarray(contentOffset, Math.min(buffer.length, parsed.offset + 3500));
    const bookMatch = /"\x04book[\s\S]{0,80}?([0-9a-f]{24})/.exec(window.toString("latin1"));
    if (!bookMatch) {
      continue;
    }

    const rawContent = cleanText(parsed.value);
    const content = stripHtml(rawContent);
    if (!content) {
      continue;
    }

    records.push({
      bookId: bookMatch[1],
      content,
      sourceFile,
    });
  }

  return records;
}

function mergeBooks(bookRecords, contentRecords) {
  const books = new Map();
  for (const record of bookRecords) {
    const existing = books.get(record.id) ?? {
      id: record.id,
      title: "",
      author: "",
      contents: [],
      sourceFiles: new Set(),
    };
    if (!existing.title && record.title) {
      existing.title = record.title;
    }
    if (!existing.author && record.author) {
      existing.author = record.author;
    }
    existing.sourceFiles.add(record.sourceFile);
    books.set(record.id, existing);
  }

  for (const record of contentRecords) {
    const existing = books.get(record.bookId) ?? {
      id: record.bookId,
      title: "",
      author: "",
      contents: [],
      sourceFiles: new Set(),
    };
    existing.contents.push(record.content);
    existing.sourceFiles.add(record.sourceFile);
    books.set(record.bookId, existing);
  }

  return [...books.values()].map((book) => ({
    ...book,
    sourceFiles: [...book.sourceFiles].sort(),
    contentCount: book.contents.length,
    contentChars: book.contents.join("\n\n").length,
  }));
}

async function main() {
  const options = parseArgs();
  const fileNames = (await readdir(options.indexedDbDir))
    .filter((fileName) => fileName.endsWith(".ldb") || fileName.endsWith(".log"))
    .sort();

  const bookRecords = [];
  const contentRecords = [];

  for (const fileName of fileNames) {
    const filePath = path.join(options.indexedDbDir, fileName);
    const buffer = await readFile(filePath);
    bookRecords.push(...parseBookRecords(buffer, filePath));
    contentRecords.push(...parseContentRecords(buffer, filePath));
  }

  const books = mergeBooks(bookRecords, contentRecords);
  const booksWithContent = books.filter((book) => book.contentCount > 0);
  const booksReadyForMarkdown = books.filter((book) => book.title && book.contentCount > 0);
  const generatedAt = new Date().toISOString();
  const report = {
    generatedAt,
    source: {
      indexedDbDir: options.indexedDbDir,
      filesScanned: fileNames.length,
    },
    counts: {
      expectedBooks: 1189,
      parsedBookMetadataRecords: bookRecords.length,
      parsedContentRecords: contentRecords.length,
      uniqueBookIds: books.length,
      booksWithContent: booksWithContent.length,
      booksWithTitle: books.filter((book) => book.title).length,
      booksWithAuthor: books.filter((book) => book.author).length,
      booksReadyForMarkdown: booksReadyForMarkdown.length,
      missingFromExpected: Math.max(0, 1189 - books.length),
    },
    samples: {
      ready: booksReadyForMarkdown.slice(0, 20).map((book) => ({
        id: book.id,
        title: book.title,
        author: book.author,
        contentCount: book.contentCount,
        contentPreview: book.contents.join("\n\n").slice(0, 240),
      })),
      contentWithoutTitle: booksWithContent
        .filter((book) => !book.title)
        .slice(0, 20)
        .map((book) => ({
          id: book.id,
          contentCount: book.contentCount,
          contentPreview: book.contents.join("\n\n").slice(0, 240),
        })),
    },
    books: books.map((book) => ({
      id: book.id,
      title: book.title,
      author: book.author,
      contentCount: book.contentCount,
      contentChars: book.contentChars,
      sourceFiles: book.sourceFiles,
    })),
  };

  await mkdir(options.outputDir, { recursive: true });
  const jsonPath = path.join(options.outputDir, "content-check.json");
  const mdPath = path.join(options.outputDir, "CONTENT-CHECK.md");
  await writeFile(jsonPath, `${JSON.stringify(report, null, 2)}\n`, "utf8");

  const lines = [
    "# Knotes2 Content Check",
    "",
    `- Generated at: ${generatedAt}`,
    `- Expected books: ${report.counts.expectedBooks}`,
    `- Unique book ids found: ${report.counts.uniqueBookIds}`,
    `- Parsed content records: ${report.counts.parsedContentRecords}`,
    `- Books with content: ${report.counts.booksWithContent}`,
    `- Books with title: ${report.counts.booksWithTitle}`,
    `- Books with author: ${report.counts.booksWithAuthor}`,
    `- Books ready for Markdown: ${report.counts.booksReadyForMarkdown}`,
    `- Missing from expected: ${report.counts.missingFromExpected}`,
    "",
    "## Ready Samples",
    ...report.samples.ready.map(
      (book) => `- ${book.title}${book.author ? ` / ${book.author}` : ""} (${book.contentCount} excerpts)`,
    ),
    "",
    "## Content Without Title Samples",
    ...report.samples.contentWithoutTitle.map((book) => `- ${book.id} (${book.contentCount} excerpts)`),
    "",
  ];
  await writeFile(mdPath, `${lines.join("\n")}`, "utf8");

  console.log(JSON.stringify(report.counts, null, 2));
  console.log(`Report: ${mdPath}`);
  console.log(`JSON: ${jsonPath}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
