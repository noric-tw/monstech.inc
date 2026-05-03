import { createHash } from "node:crypto";
import { mkdir, readFile, readdir, rename, writeFile } from "node:fs/promises";
import path from "node:path";

const defaultInputDir = path.join(process.cwd(), "imports", "new-book-inbox");
const defaultLibraryDir = path.join(process.cwd(), "imports", "knotes2-complete-md-2026-04-28");
const defaultArchiveDir = path.join(process.cwd(), "imports", "new-book-inbox-archive");

const knownCategories = new Set(["科技商管", "人文思辨", "職涯成長"]);
const knownCompareTags = new Set([
  "AI",
  "半導體",
  "雲端",
  "區塊鏈",
  "平台權力",
  "產品策略",
  "商業模式",
  "企業戰略",
  "供應鏈",
  "數位轉型",
  "投資與資本",
  "地緣政治",
  "台灣",
  "中國",
  "美國",
  "人性",
  "制度設計",
  "科技史",
  "職涯",
]);

function parseArgs() {
  const args = process.argv.slice(2);
  const options = {
    inputDir: defaultInputDir,
    libraryDir: defaultLibraryDir,
    archiveDir: defaultArchiveDir,
    archiveImported: true,
    dryRun: false,
    replaceExisting: false,
  };

  for (let index = 0; index < args.length; index += 1) {
    if (args[index] === "--input-dir") {
      options.inputDir = path.resolve(args[index + 1]);
      index += 1;
    } else if (args[index] === "--library-dir") {
      options.libraryDir = path.resolve(args[index + 1]);
      index += 1;
    } else if (args[index] === "--archive-dir") {
      options.archiveDir = path.resolve(args[index + 1]);
      index += 1;
    } else if (args[index] === "--keep-inbox") {
      options.archiveImported = false;
    } else if (args[index] === "--dry-run") {
      options.dryRun = true;
    } else if (args[index] === "--replace-existing") {
      options.replaceExisting = true;
    }
  }

  return options;
}

function clean(value) {
  return String(value ?? "").replace(/\s+/g, " ").trim();
}

function mainTitle(value) {
  return clean(value).replace(/\s*[：:]\s*.+$/u, "").trim();
}

function normalize(value) {
  return clean(value)
    .toLocaleLowerCase("zh-Hant")
    .replace(/[^\p{L}\p{N}]+/gu, "");
}

function fileSafe(value) {
  return clean(value)
    .replace(/[\\/:*?"<>|#^[\]]/g, "-")
    .replace(/\s+/g, " ")
    .replace(/-+/g, "-")
    .slice(0, 120)
    .trim() || "未命名";
}

function yamlScalar(value) {
  const text = clean(value);
  if (!text) return "";
  return text.replace(/^["']|["']$/g, "").trim();
}

function parseSimpleFrontmatter(markdown) {
  if (!markdown.startsWith("---\n")) return { metadata: {}, body: markdown };
  const endIndex = markdown.indexOf("\n---", 4);
  if (endIndex === -1) return { metadata: {}, body: markdown };

  const metadata = {};
  const lines = markdown.slice(4, endIndex).split("\n");
  let activeListKey = "";
  for (const line of lines) {
    const listItem = line.match(/^\s*-\s+(.+)$/u);
    if (listItem && activeListKey) {
      metadata[activeListKey] = [...(metadata[activeListKey] ?? []), yamlScalar(listItem[1])].filter(Boolean);
      continue;
    }

    const scalar = line.match(/^([A-Za-z_][\w-]*|[\p{Script=Han}_][\p{L}\p{N}_-]*):\s*(.*)$/u);
    if (!scalar) continue;
    activeListKey = "";
    const key = scalar[1].trim();
    const value = scalar[2].trim();
    if (!value) {
      metadata[key] = [];
      activeListKey = key;
    } else if (value.startsWith("[") && value.endsWith("]")) {
      metadata[key] = value
        .slice(1, -1)
        .split(",")
        .map(yamlScalar)
        .filter(Boolean);
    } else {
      metadata[key] = yamlScalar(value);
    }
  }

  return { metadata, body: markdown.slice(endIndex + 4).trimStart() };
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function fieldFromBody(body, labels) {
  for (const label of labels) {
    const match = body.match(new RegExp(`(?:^|\\n)\\s*(?:[-*]\\s*)?${label}\\s*[：:]\\s*(.+)`, "u"));
    if (match) return clean(match[1]);
  }
  return "";
}

function stripMetadataLines(body, title) {
  const firstHeading = clean(title) ? new RegExp(`^\\s*#\\s+${escapeRegExp(clean(title))}(?:\\s*[：:].*)?\\s*\\n+`, "u") : null;
  const withoutHeading = firstHeading ? body.replace(firstHeading, "") : body;
  return withoutHeading
    .split("\n")
    .filter((line) => !/^\s*(?:[-*]\s*)?(書名|title|作者|author|出版社|publisher|出版年月|出版日期|published|category|compare_tags|主分類|比較標籤)\s*[：:]/iu.test(line))
    .join("\n")
    .trim();
}

function excerptText(value) {
  return clean(value.replace(/^>\s?/gm, "").replace(/^[-*]\s+/gm, ""));
}

function normalizeExcerptBody(body) {
  const existingIndex = body.indexOf("## 書摘與筆記");
  if (existingIndex >= 0) {
    const existing = body.slice(existingIndex + "## 書摘與筆記".length).trim();
    const clippingCount = existing.match(/^###\s+\d+\.\s+書摘/gmu)?.length ?? 0;
    const noteCount = existing.match(/^####\s+筆記/gmu)?.length ?? 0;
    return {
      body: existing,
      clippingCount: clippingCount || (existing ? 1 : 0),
      noteCount,
    };
  }

  const paragraphs = body
    .split(/\n{2,}/u)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
  const entries = [];
  for (const paragraph of paragraphs) {
    const note = paragraph.match(/^(?:####\s*)?(?:筆記|note|notes)\s*[：:]?\s*([\s\S]*)$/iu);
    if (note && entries.length) {
      entries.at(-1).notes.push(excerptText(note[1]));
      continue;
    }

    entries.push({
      excerpt: excerptText(paragraph),
      notes: [],
    });
  }

  const usefulEntries = entries.filter((entry) => entry.excerpt);
  const markdown = usefulEntries
    .map((entry, index) => {
      const notes = entry.notes.filter(Boolean);
      return [
        `### ${index + 1}. 書摘`,
        "",
        entry.excerpt
          .split("\n")
          .map((line) => `> ${line}`)
          .join("\n"),
        "",
        "#### 筆記",
        "",
        notes.length ? notes.map((line) => `- ${line}`).join("\n") : "- 待整理",
      ].join("\n");
    })
    .join("\n\n");

  return {
    body: markdown,
    clippingCount: usefulEntries.length,
    noteCount: usefulEntries.reduce((sum, entry) => sum + entry.notes.filter(Boolean).length, 0),
  };
}

function frontmatterValue(metadata, ...keys) {
  for (const key of keys) {
    const value = metadata[key];
    if (Array.isArray(value)) return value;
    const text = clean(value);
    if (text) return text;
  }
  return "";
}

function parseBook(rawMarkdown, fallbackTitle) {
  const { metadata, body } = parseSimpleFrontmatter(rawMarkdown);
  const headingTitle = body.match(/^\s*#\s+(.+)$/mu)?.[1];
  const rawTitle = clean(frontmatterValue(metadata, "title", "書名") || fieldFromBody(body, ["書名", "title"]) || headingTitle || fallbackTitle);
  const title = mainTitle(rawTitle);
  const author = clean(frontmatterValue(metadata, "author", "作者") || fieldFromBody(body, ["作者", "author"]));
  const publisher = clean(frontmatterValue(metadata, "publisher", "出版社") || fieldFromBody(body, ["出版社", "publisher"]));
  const published = clean(frontmatterValue(metadata, "published", "出版年月", "出版日期") || fieldFromBody(body, ["出版年月", "出版日期", "published"]));
  const mainCategory = clean(frontmatterValue(metadata, "category", "mainCategory", "主分類") || fieldFromBody(body, ["主分類", "category"]));
  const compareTagsValue = frontmatterValue(metadata, "compare_tags", "compareTags", "比較標籤");
  const compareTags = (Array.isArray(compareTagsValue) ? compareTagsValue : clean(compareTagsValue).split(/[,\s，、]+/u))
    .map(clean)
    .filter((tag) => knownCompareTags.has(tag))
    .slice(0, 4);

  const contentBody = stripMetadataLines(body, title);
  const normalized = normalizeExcerptBody(contentBody);
  if (!title) throw new Error("missing title");
  if (!normalized.clippingCount) throw new Error(`missing excerpts for ${title}`);

  return {
    title,
    author,
    publisher,
    published,
    mainCategory: knownCategories.has(mainCategory) ? mainCategory : "",
    compareTags,
    ...normalized,
  };
}

function manualId(title, author) {
  return createHash("sha1").update(`${normalize(title)}::${normalize(author)}`).digest("hex").slice(0, 24);
}

function canonicalMarkdown(book, id) {
  const idLabel = String(id).startsWith("manual-") ? "Manual Book ID" : "Book ID";
  const lines = [
    `# ${book.title}`,
    "",
    `- 作者：${book.author || "未知作者"}`,
    `- ${idLabel}：${id}`,
  ];
  if (book.publisher) lines.push(`- 出版社：${book.publisher}`);
  if (book.published) lines.push(`- 出版年月：${book.published}`);
  if (book.mainCategory) lines.push(`- 主分類：${book.mainCategory}`);
  if (book.compareTags.length) lines.push(`- 比較標籤：${book.compareTags.join("、")}`);
  lines.push(`- 匯入時間：${new Date().toISOString()}`);
  lines.push(`- 書摘數：${book.clippingCount}`);
  lines.push(`- 筆記數：${book.noteCount}`);
  lines.push("");
  lines.push("## 書摘與筆記");
  lines.push("");
  lines.push(book.body);
  lines.push("");
  return lines.join("\n");
}

function withUniqueFileName(title, author, existingNames) {
  let stem = fileSafe(title);
  if (existingNames.has(`${stem}.md`) && author) stem = fileSafe(`${title} - ${author}`);
  let fileName = `${stem}.md`;
  let suffix = 2;
  while (existingNames.has(fileName)) {
    fileName = `${stem} ${suffix}.md`;
    suffix += 1;
  }
  return fileName;
}

function isEmptyPlaceholder(book) {
  return !book?.hasContent || !Number(book.clippingCount);
}

async function archivedInputPath(options, inputName) {
  const today = new Date().toISOString().slice(0, 10);
  const dir = path.join(options.archiveDir, today);
  await mkdir(dir, { recursive: true });

  const parsed = path.parse(inputName);
  let fileName = inputName;
  let suffix = 2;
  const existing = new Set(await readdir(dir));
  while (existing.has(fileName)) {
    fileName = `${parsed.name} ${suffix}${parsed.ext}`;
    suffix += 1;
  }
  return path.join(dir, fileName);
}

function recalculateCounts(summary) {
  const exported = summary.exported ?? [];
  const contentBooks = exported.filter((book) => book.hasContent);
  const noContentBooks = exported.filter((book) => !book.hasContent);
  const clippingCount = exported.reduce((sum, book) => sum + (Number(book.clippingCount) || 0), 0);
  const noteCount = exported.reduce((sum, book) => sum + (Number(book.noteCount) || 0), 0);
  summary.counts = {
    ...(summary.counts ?? {}),
    activeLogicalBooks: exported.length,
    booksWithContent: contentBooks.length,
    booksWithoutContent: noContentBooks.length,
    exportedMarkdown: exported.length,
    exportedWithContent: contentBooks.length,
    exportedWithoutContent: noContentBooks.length,
    activeClippings: clippingCount,
    activeNotes: noteCount,
  };
  summary.booksWithoutContent = noContentBooks;
}

function uniqueTitles(titles) {
  const seen = new Set();
  const result = [];
  for (const title of titles.map(clean).filter(Boolean)) {
    const key = normalize(title);
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(title);
  }
  return result;
}

async function main() {
  const options = parseArgs();
  const summaryPath = path.join(options.libraryDir, "SUMMARY.json");
  const summary = JSON.parse(await readFile(summaryPath, "utf8"));
  const exported = summary.exported ?? [];
  const existingNames = new Set(exported.map((book) => book.fileName));
  const existingKeys = new Set(exported.map((book) => `${normalize(book.title)}::${normalize(book.author)}`));
  const existingTitleOnly = new Set(exported.map((book) => normalize(book.title)));

  await mkdir(options.inputDir, { recursive: true });
  const inputNames = (await readdir(options.inputDir)).filter((name) => /\.(md|txt)$/iu.test(name)).toSorted((a, b) => a.localeCompare(b, "zh-Hant"));

  const imported = [];
  const skipped = [];
  for (const inputName of inputNames) {
    const inputPath = path.join(options.inputDir, inputName);
    const raw = await readFile(inputPath, "utf8");
    let book;
    try {
      book = parseBook(raw, path.basename(inputName, path.extname(inputName)));
    } catch (error) {
      skipped.push({ inputName, reason: error.message });
      continue;
    }

    const key = `${normalize(book.title)}::${normalize(book.author)}`;
    const titleKey = normalize(book.title);
    const existingIndex = exported.findIndex((candidate) => {
      if (`${normalize(candidate.title)}::${normalize(candidate.author)}` === key) return true;
      return !book.author && normalize(candidate.title) === titleKey;
    });
    const existingBook = existingIndex >= 0 ? exported[existingIndex] : null;
    const replacingPlaceholder = existingBook && (isEmptyPlaceholder(existingBook) || options.replaceExisting);
    if (existingBook && !replacingPlaceholder) {
      skipped.push({ inputName, title: book.title, author: book.author, reason: "duplicate title+author already exists" });
      continue;
    }

    const id = existingBook?.id || `manual-${manualId(book.title, book.author)}`;
    const fileName = existingBook?.fileName || withUniqueFileName(book.title, book.author, existingNames);
    const record = {
      ...(existingBook ?? {}),
      id,
      ids: Array.from(new Set([...(existingBook?.ids ?? []), id])),
      title: book.title,
      author: book.author,
      fileName,
      clippingCount: book.clippingCount,
      noteCount: book.noteCount,
      hasContent: true,
      updateAt: new Date().toISOString(),
      updateSequence: Date.now(),
      source: "Manual",
      publisher: book.publisher,
      published: book.published,
      mainCategory: book.mainCategory,
      compareTags: book.compareTags,
      importAction: replacingPlaceholder ? "replaced-empty-placeholder" : "added-new-book",
    };

    imported.push(record);
    existingNames.add(fileName);
    existingKeys.add(key);
    existingTitleOnly.add(titleKey);

    if (!options.dryRun) {
      await writeFile(path.join(options.libraryDir, fileName), canonicalMarkdown(book, id), "utf8");
      if (options.archiveImported) {
        const archivePath = await archivedInputPath(options, inputName);
        await rename(inputPath, archivePath);
        record.archivedInputPath = archivePath;
      }
      if (replacingPlaceholder) {
        exported[existingIndex] = record;
      } else {
        exported.push(record);
      }
    }
  }

  if (!options.dryRun && imported.length) {
    summary.exported = exported;
    summary.latestImportedTitles = uniqueTitles([...imported.map((book) => book.title), ...(summary.latestImportedTitles ?? [])]).slice(0, 20);
    recalculateCounts(summary);
    await writeFile(summaryPath, `${JSON.stringify(summary, null, 2)}\n`, "utf8");
  }

  console.log(JSON.stringify({ inputDir: options.inputDir, libraryDir: options.libraryDir, archiveDir: options.archiveDir, imported: imported.length, skipped, dryRun: options.dryRun }, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
