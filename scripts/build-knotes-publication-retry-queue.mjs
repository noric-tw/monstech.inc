import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const defaultBooksPath = path.join(process.cwd(), "imports", "monster-knowledge-obsidian", "90-Data", "books.json");
const defaultMetadataPath = path.join(process.cwd(), "imports", "knotes-publication-metadata", "metadata.json");
const defaultAttemptedPath = path.join(process.cwd(), "imports", "knotes-publication-metadata", "attempted.json");
const defaultOutputDir = path.join(process.cwd(), "imports", "knotes-publication-retry");

function parseArgs() {
  const args = process.argv.slice(2);
  const options = {
    booksPath: defaultBooksPath,
    metadataPath: defaultMetadataPath,
    attemptedPath: defaultAttemptedPath,
    outputDir: defaultOutputDir,
  };

  for (let index = 0; index < args.length; index += 1) {
    if (args[index] === "--books") {
      options.booksPath = path.resolve(args[index + 1]);
      index += 1;
    } else if (args[index] === "--metadata") {
      options.metadataPath = path.resolve(args[index + 1]);
      index += 1;
    } else if (args[index] === "--attempted") {
      options.attemptedPath = path.resolve(args[index + 1]);
      index += 1;
    } else if (args[index] === "--output-dir") {
      options.outputDir = path.resolve(args[index + 1]);
      index += 1;
    }
  }

  return options;
}

function clean(value) {
  return String(value ?? "").replace(/\s+/g, " ").trim();
}

async function readJson(filePath, fallback) {
  try {
    return JSON.parse(await readFile(filePath, "utf8"));
  } catch {
    return fallback;
  }
}

function metadataFor(book, metadata) {
  return metadata[book.id] ?? book.ids?.map((id) => metadata[id]).find(Boolean) ?? null;
}

function hasPublication(book, metadata) {
  const external = metadataFor(book, metadata);
  const publisher = clean(external?.publisher || book.publisher);
  const published = clean(external?.published || book.published);
  return Boolean(publisher && published);
}

function wasAttempted(book, attempted) {
  return Boolean(attempted[book.id] || book.ids?.some((id) => attempted[id]));
}

function priorityScore(book, attempted) {
  let score = 0;
  score += Math.min(30, Number(book.clippingCount || 0));
  score += Math.min(20, Number(book.noteCount || 0));
  if (book.source === "Manual") score += 25;
  if (!wasAttempted(book, attempted)) score += 20;
  if (book.compareTags?.some((tag) => ["AI", "半導體", "平台權力", "企業戰略", "產品策略", "投資與資本"].includes(tag))) score += 10;
  if (book.mainCategory === "科技商管") score += 8;
  return score;
}

function compactBook(book, attempted, metadata) {
  const existing = metadataFor(book, metadata);
  return {
    id: book.id,
    ids: book.ids ?? [book.id],
    title: book.title,
    author: book.author,
    fileName: book.fileName,
    mainCategory: book.mainCategory,
    compareTags: book.compareTags ?? [],
    clippingCount: book.clippingCount,
    noteCount: book.noteCount,
    attempted: wasAttempted(book, attempted),
    existingPublisher: clean(existing?.publisher || book.publisher),
    existingPublished: clean(existing?.published || book.published),
    priorityScore: priorityScore(book, attempted),
  };
}

async function main() {
  const options = parseArgs();
  const books = await readJson(options.booksPath, []);
  const metadata = await readJson(options.metadataPath, {});
  const attempted = await readJson(options.attemptedPath, {});

  const missing = books
    .filter((book) => !hasPublication(book, metadata))
    .map((book) => compactBook(book, attempted, metadata))
    .toSorted((a, b) => b.priorityScore - a.priorityScore || a.title.localeCompare(b.title, "zh-Hant"));

  const neverAttempted = missing.filter((book) => !book.attempted);
  const retryAttempted = missing.filter((book) => book.attempted);
  const highPriority = missing.filter((book) => book.priorityScore >= 45);
  const techBusiness = missing.filter((book) => book.mainCategory === "科技商管");

  await mkdir(options.outputDir, { recursive: true });
  await writeFile(path.join(options.outputDir, "missing-all.json"), `${JSON.stringify(missing, null, 2)}\n`, "utf8");
  await writeFile(path.join(options.outputDir, "never-attempted.json"), `${JSON.stringify(neverAttempted, null, 2)}\n`, "utf8");
  await writeFile(path.join(options.outputDir, "retry-attempted.json"), `${JSON.stringify(retryAttempted, null, 2)}\n`, "utf8");
  await writeFile(path.join(options.outputDir, "high-priority.json"), `${JSON.stringify(highPriority, null, 2)}\n`, "utf8");
  await writeFile(path.join(options.outputDir, "tech-business.json"), `${JSON.stringify(techBusiness, null, 2)}\n`, "utf8");

  const summary = {
    generatedAt: new Date().toISOString(),
    books: books.length,
    metadataEntries: Object.keys(metadata).length,
    attemptedEntries: Object.keys(attempted).length,
    missing: missing.length,
    neverAttempted: neverAttempted.length,
    retryAttempted: retryAttempted.length,
    highPriority: highPriority.length,
    techBusiness: techBusiness.length,
    outputDir: options.outputDir,
  };
  await writeFile(path.join(options.outputDir, "SUMMARY.json"), `${JSON.stringify(summary, null, 2)}\n`, "utf8");
  await writeFile(
    path.join(options.outputDir, "README.md"),
    `# Knotes Publication Retry Queue\n\nThis queue is generated from the whole Obsidian vault, not only from accepted metadata records.\n\nRecommended order:\n\n1. \`never-attempted.json\`: new books that have never touched public metadata lookup.\n2. \`high-priority.json\`: high-value books, sorted by clipping/note volume and Monster-relevant tags.\n3. \`tech-business.json\`: useful if publication year matters most for technology/business trend freshness.\n4. \`retry-attempted.json\`: already tried by generic sources; use stronger sources such as Books.com.tw or manual web verification.\n\nCurrent summary:\n\n\`\`\`json\n${JSON.stringify(summary, null, 2)}\n\`\`\`\n`,
    "utf8",
  );

  console.log(JSON.stringify(summary, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
