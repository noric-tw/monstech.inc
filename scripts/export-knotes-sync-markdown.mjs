import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const defaultInputDir = path.join(process.cwd(), "imports", "knotes2-local", "sync-api");
const defaultOutputDir = path.join(process.cwd(), "imports", "knotes2-complete-md");

function parseArgs() {
  const args = process.argv.slice(2);
  const options = {
    inputDir: process.env.KNOTES_SYNC_INPUT_DIR || defaultInputDir,
    outputDir: process.env.KNOTES_SYNC_MARKDOWN_OUTPUT_DIR || defaultOutputDir,
    includeEmptyBooks: true,
  };

  for (let index = 0; index < args.length; index += 1) {
    if (args[index] === "--input-dir") {
      options.inputDir = args[index + 1];
      index += 1;
    } else if (args[index] === "--output-dir") {
      options.outputDir = args[index + 1];
      index += 1;
    } else if (args[index] === "--content-only") {
      options.includeEmptyBooks = false;
    }
  }

  return options;
}

async function loadRows(inputDir, model) {
  const chunks = JSON.parse(await readFile(path.join(inputDir, `${model}.json`), "utf8"));
  return chunks.flatMap((chunk) => chunk.data?.[model] ?? []);
}

function isActive(record) {
  return record && record.deleted !== 1 && record.expunge !== 1;
}

function cleanText(value) {
  return String(value ?? "")
    .replace(/\r\n/g, "\n")
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\uFFFD]/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function authorText(author) {
  if (Array.isArray(author)) return author.map(cleanText).filter(Boolean).join(", ");
  return cleanText(author);
}

function logicalBookKey(book) {
  return `${cleanText(book.bookTitle).toLocaleLowerCase("zh-Hant")}::${authorText(book.author).toLocaleLowerCase("zh-Hant")}`;
}

function fileSafe(value) {
  return cleanText(value)
    .replace(/[\\/:*?"<>|]/g, "-")
    .replace(/\s+/g, " ")
    .replace(/-+/g, "-")
    .slice(0, 120)
    .trim() || "未命名";
}

function numericParts(value) {
  return String(value ?? "")
    .match(/\d+/g)
    ?.map((part) => Number(part)) ?? [];
}

function compareNumberArrays(left, right) {
  const length = Math.max(left.length, right.length);
  for (let index = 0; index < length; index += 1) {
    const a = left[index] ?? Number.POSITIVE_INFINITY;
    const b = right[index] ?? Number.POSITIVE_INFINITY;
    if (a !== b) return a - b;
  }
  return 0;
}

function compareClippings(left, right) {
  const pageCompare = compareNumberArrays(numericParts(left.page), numericParts(right.page));
  if (pageCompare !== 0) return pageCompare;

  const locationCompare = compareNumberArrays(numericParts(left.location), numericParts(right.location));
  if (locationCompare !== 0) return locationCompare;

  const dateCompare = String(left.date ?? "").localeCompare(String(right.date ?? ""));
  if (dateCompare !== 0) return dateCompare;

  return Number(left.updateSequence ?? 0) - Number(right.updateSequence ?? 0);
}

function headingForClipping(clipping, index) {
  const meta = [];
  if (cleanText(clipping.page)) meta.push(`頁 ${cleanText(clipping.page)}`);
  if (cleanText(clipping.location)) meta.push(`位置 ${cleanText(clipping.location)}`);
  return `### ${index + 1}. ${meta.length ? meta.join(" / ") : "書摘"}`;
}

function quoteBlock(text) {
  return cleanText(text)
    .split("\n")
    .map((line) => (line ? `> ${line}` : ">"))
    .join("\n");
}

function makeUniqueFileName(book, titleCounts) {
  const title = cleanText(book.bookTitle);
  const count = titleCounts.get(title) ?? 0;
  if (count <= 1) return `${fileSafe(title)}.md`;

  const author = authorText(book.author);
  const suffix = author ? ` - ${author}` : ` - ${book.id}`;
  return `${fileSafe(`${title}${suffix}`)}.md`;
}

function makeCollisionSafeFileName(baseName, usedFileNames) {
  if (!usedFileNames.has(baseName)) {
    usedFileNames.add(baseName);
    return baseName;
  }

  const extension = path.extname(baseName);
  const stem = baseName.slice(0, -extension.length);
  let counter = 2;
  while (usedFileNames.has(`${stem} (${counter})${extension}`)) {
    counter += 1;
  }

  const fileName = `${stem} (${counter})${extension}`;
  usedFileNames.add(fileName);
  return fileName;
}

function recordTimestamp(book) {
  const candidates = [book.updateAt, book.createAt]
    .map((value) => Date.parse(value))
    .filter((value) => Number.isFinite(value));
  const isoTime = candidates.length ? Math.max(...candidates) : 0;
  return Math.max(isoTime, Number(book.updateSequence ?? 0));
}

function metadataLines(book) {
  const rows = [
    ["作者", authorText(book.author) || "未知"],
    ["Knotes Book ID", (book.ids ?? [book.id]).join(", ")],
    ["建立時間", cleanText(book.createAt)],
    ["更新時間", cleanText(book.updateAt)],
    ["Update Sequence", cleanText(book.updateSequence)],
    ["Evernote ID", cleanText(book.EvernoteId)],
    ["OneNote ID", cleanText(book.OneNoteId)],
    ["OneNote Web URL", cleanText(book.OneNoteWebUrl)],
    ["Cover", cleanText(book.cover)],
  ].filter(([, value]) => value);

  return rows.map(([label, value]) => `- ${label}：${value}`);
}

function buildMarkdown(book, clippings, notes, fileName) {
  const notesByClipping = new Map();
  const unattachedNotes = [];
  for (const note of notes) {
    if (note.clipping) {
      const list = notesByClipping.get(note.clipping) ?? [];
      list.push(note);
      notesByClipping.set(note.clipping, list);
    } else {
      unattachedNotes.push(note);
    }
  }

  const lines = [
    `# ${cleanText(book.bookTitle)}`,
    "",
    ...metadataLines(book),
    `- 書摘數：${clippings.length}`,
    `- 筆記數：${notes.length}`,
    `- 來源檔名：${fileName}`,
    "",
  ];

  if (clippings.length === 0 && notes.length === 0) {
    lines.push("## 內容狀態", "", "此書在 Knotes sync payload 中是有效書目，但目前沒有可匯出的書摘或筆記。", "");
    return `${lines.join("\n").trim()}\n`;
  }

  lines.push("## 書摘與筆記", "");

  clippings.forEach((clipping, index) => {
    lines.push(headingForClipping(clipping, index), "");
    lines.push(quoteBlock(clipping.content), "");

    const relatedNotes = notesByClipping.get(clipping.id) ?? [];
    if (relatedNotes.length > 0) {
      lines.push("#### 筆記", "");
      relatedNotes.forEach((note) => {
        lines.push(`- ${cleanText(note.content).replace(/\n/g, "\n  ")}`);
      });
      lines.push("");
    }
  });

  if (unattachedNotes.length > 0) {
    lines.push("## 未連結筆記", "");
    unattachedNotes.forEach((note) => {
      lines.push(`- ${cleanText(note.content).replace(/\n/g, "\n  ")}`);
    });
    lines.push("");
  }

  return `${lines.join("\n").trim()}\n`;
}

async function main() {
  const options = parseArgs();
  const [booksRaw, clippingsRaw, notesRaw] = await Promise.all([
    loadRows(options.inputDir, "Book"),
    loadRows(options.inputDir, "Clipping"),
    loadRows(options.inputDir, "Note"),
  ]);

  const books = booksRaw
    .filter((book) => isActive(book) && cleanText(book.bookTitle))
    .sort((a, b) => cleanText(a.bookTitle).localeCompare(cleanText(b.bookTitle), "zh-Hant"));
  const clippings = clippingsRaw.filter((clipping) => isActive(clipping) && cleanText(clipping.content));
  const notes = notesRaw.filter((note) => isActive(note) && cleanText(note.content));

  const clippingsByBook = new Map();
  for (const clipping of clippings) {
    const list = clippingsByBook.get(clipping.book) ?? [];
    list.push({ ...clipping, content: cleanText(clipping.content) });
    clippingsByBook.set(clipping.book, list);
  }

  const notesByBook = new Map();
  for (const note of notes) {
    const list = notesByBook.get(note.book) ?? [];
    list.push({ ...note, content: cleanText(note.content) });
    notesByBook.set(note.book, list);
  }

  const booksWithContent = books.filter(
    (book) => (clippingsByBook.get(book.id)?.length ?? 0) > 0 || (notesByBook.get(book.id)?.length ?? 0) > 0,
  );

  const logicalBookGroups = new Map();
  for (const book of books) {
    const key = logicalBookKey(book);
    const list = logicalBookGroups.get(key) ?? [];
    list.push(book);
    logicalBookGroups.set(key, list);
  }

  const duplicateSameTitleAuthorGroups = [];
  const logicalBooks = [...logicalBookGroups.values()].map((group) => {
    const ranked = group.toSorted((a, b) => {
      const aContent = (clippingsByBook.get(a.id)?.length ?? 0) + (notesByBook.get(a.id)?.length ?? 0);
      const bContent = (clippingsByBook.get(b.id)?.length ?? 0) + (notesByBook.get(b.id)?.length ?? 0);
      if (aContent !== bContent) return bContent - aContent;
      return recordTimestamp(b) - recordTimestamp(a);
    });
    const representative = { ...ranked[0], ids: ranked.map((book) => book.id) };
    if (group.length > 1) {
      duplicateSameTitleAuthorGroups.push({
        title: cleanText(representative.bookTitle),
        author: authorText(representative.author),
        mergedBookIds: representative.ids,
        reason: "Same title and same author; exported as one logical book with all linked clippings/notes preserved.",
      });
    }
    return representative;
  });

  const logicalBooksWithContent = logicalBooks.filter((book) =>
    book.ids.some((id) => (clippingsByBook.get(id)?.length ?? 0) > 0 || (notesByBook.get(id)?.length ?? 0) > 0),
  );
  const booksToExport = options.includeEmptyBooks ? logicalBooks : logicalBooksWithContent;

  const titleCounts = new Map();
  for (const book of booksToExport) {
    const title = cleanText(book.bookTitle);
    titleCounts.set(title, (titleCounts.get(title) ?? 0) + 1);
  }

  await mkdir(options.outputDir, { recursive: true });

  const indexLines = [
    "# Knotes Sync Markdown 匯出索引",
    "",
    `- 有效書本：${books.length}`,
    `- 邏輯書本：${logicalBooks.length}`,
    `- 有內容書本：${logicalBooksWithContent.length}`,
    `- 無內容書本：${logicalBooks.length - logicalBooksWithContent.length}`,
    `- 有效書摘：${clippings.length}`,
    `- 有效筆記：${notes.length}`,
    `- 匯出 Markdown：${booksToExport.length}`,
    "",
    "## 書本",
    "",
  ];
  const exported = [];
  const usedFileNames = new Set(["INDEX.md", "SUMMARY.json", "BOOKS_WITHOUT_CONTENT.md"]);

  for (const book of booksToExport) {
    const bookClippings = book.ids.flatMap((id) => clippingsByBook.get(id) ?? []).sort(compareClippings);
    const bookNotes = book.ids.flatMap((id) => notesByBook.get(id) ?? []).sort((a, b) => {
      const clipCompare = String(a.clipping ?? "").localeCompare(String(b.clipping ?? ""));
      if (clipCompare !== 0) return clipCompare;
      return Number(a.updateSequence ?? 0) - Number(b.updateSequence ?? 0);
    });
    const fileName = makeCollisionSafeFileName(makeUniqueFileName(book, titleCounts), usedFileNames);
    const markdown = buildMarkdown(book, bookClippings, bookNotes, fileName);
    await writeFile(path.join(options.outputDir, fileName), markdown, "utf8");

    const row = {
      id: book.id,
      ids: book.ids,
      title: cleanText(book.bookTitle),
      author: authorText(book.author),
      fileName,
      clippingCount: bookClippings.length,
      noteCount: bookNotes.length,
      hasContent: bookClippings.length > 0 || bookNotes.length > 0,
      updateAt: cleanText(book.updateAt),
      updateSequence: Number(book.updateSequence ?? 0),
    };
    exported.push(row);
    indexLines.push(
      `- [${row.title}${row.author ? ` - ${row.author}` : ""}](./${encodeURIComponent(fileName)})：${row.clippingCount} 書摘 / ${row.noteCount} 筆記`,
    );
  }

  const duplicateTitleGroups = [...titleCounts.entries()]
    .filter(([, count]) => count > 1)
    .map(([title]) => ({
      title,
      books: exported
        .filter((book) => book.title === title)
        .map(({ id, author, fileName, clippingCount, noteCount }) => ({
          id,
          author,
          fileName,
          clippingCount,
          noteCount,
        })),
    }));

  const booksWithoutContent = exported.filter((book) => !book.hasContent);
  const booksWithoutContentLines = [
    "# Knotes 有效但無內容書目",
    "",
    `共 ${booksWithoutContent.length} 本。這些書在 Book payload 中有效，但沒有 active clipping/note content。`,
    "",
    ...booksWithoutContent.map(
      (book) => `- [${book.title}${book.author ? ` - ${book.author}` : ""}](./${encodeURIComponent(book.fileName)})`,
    ),
    "",
  ];

  const summary = {
    inputDir: options.inputDir,
    outputDir: options.outputDir,
    counts: {
      rawBooks: booksRaw.length,
      rawClippings: clippingsRaw.length,
      rawNotes: notesRaw.length,
      activeBooks: books.length,
      activeClippings: clippings.length,
      activeNotes: notes.length,
      activeLogicalBooks: logicalBooks.length,
      mergedSameTitleAuthorGroups: duplicateSameTitleAuthorGroups.length,
      booksWithContent: logicalBooksWithContent.length,
      booksWithoutContent: logicalBooks.length - logicalBooksWithContent.length,
      exportedMarkdown: exported.length,
      exportedWithContent: exported.filter((book) => book.hasContent).length,
      exportedWithoutContent: booksWithoutContent.length,
      duplicateTitleGroups: duplicateTitleGroups.length,
    },
    duplicateTitleGroups,
    duplicateSameTitleAuthorGroups,
    latestImportedTitles: booksWithContent
      .toSorted((a, b) => recordTimestamp(b) - recordTimestamp(a))
      .slice(0, 20)
      .map((book) => cleanText(book.bookTitle)),
    booksWithoutContent,
    exported,
  };

  await writeFile(path.join(options.outputDir, "INDEX.md"), `${indexLines.join("\n")}\n`, "utf8");
  await writeFile(path.join(options.outputDir, "BOOKS_WITHOUT_CONTENT.md"), booksWithoutContentLines.join("\n"), "utf8");
  await writeFile(path.join(options.outputDir, "SUMMARY.json"), `${JSON.stringify(summary, null, 2)}\n`, "utf8");

  console.log(
    JSON.stringify(
      {
        outputDir: options.outputDir,
        counts: summary.counts,
        duplicateTitleGroups,
      },
      null,
      2,
    ),
  );
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
