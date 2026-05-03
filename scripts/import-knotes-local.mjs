import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, "..");

const defaultKnotesDir = path.join(
  process.env.HOME ?? "",
  "Library",
  "Application Support",
  "Knotes2",
);
const defaultIndexedDbDir = path.join(defaultKnotesDir, "IndexedDB", "file__0.indexeddb.leveldb");
const defaultOutputDir = path.join(projectRoot, "imports", "knotes2-local");

function parseArgs() {
  const args = process.argv.slice(2);
  const options = {
    indexedDbDir: process.env.KNOTES_INDEXEDDB_DIR || defaultIndexedDbDir,
    outputDir: process.env.KNOTES_OUTPUT_DIR || defaultOutputDir,
  };

  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (arg === "--indexeddb-dir") {
      options.indexedDbDir = args[index + 1];
      index += 1;
    } else if (arg === "--output-dir") {
      options.outputDir = args[index + 1];
      index += 1;
    } else if (arg === "--help") {
      printHelp();
      process.exit(0);
    }
  }

  return options;
}

function printHelp() {
  console.log(`Usage: node scripts/import-knotes-local.mjs [options]

Options:
  --indexeddb-dir <path>  Knotes2 LevelDB directory
  --output-dir <path>    Output directory for manifest files

Environment:
  KNOTES_INDEXEDDB_DIR   Alternative Knotes2 LevelDB directory
  KNOTES_OUTPUT_DIR      Alternative output directory
`);
}

function decodeUrlPart(value) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function normalizeTitle(value) {
  return value
    .replace(/\s+/g, " ")
    .replace(/[｜|].*$/, "")
    .trim();
}

function parseOneNoteTarget(url) {
  const decoded = decodeUrlPart(url);
  const match = decoded.match(/target\(Books\.one\|([^/|]+)\/([^|]+)\|([^/)]+)/);
  if (!match) {
    return {
      sectionId: "",
      title: "",
      pageId: "",
      decodedUrl: decoded,
    };
  }

  return {
    sectionId: match[1],
    title: normalizeTitle(match[2]),
    pageId: match[3],
    decodedUrl: decoded,
  };
}

function findNearestEvernoteId(cleanedText, index) {
  const window = cleanedText.slice(Math.max(0, index - 4000), Math.min(cleanedText.length, index + 4000));
  const matches = [...window.matchAll(/EvernoteId"?\$?([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/gi)];
  return matches.at(-1)?.[1] ?? "";
}

function findNearestKnotesId(cleanedText, index) {
  const window = cleanedText.slice(Math.max(0, index - 1200), index);
  const matches = [...window.matchAll(/([0-9a-f]{24})"?\s*titleRaw/gi)];
  return matches.at(-1)?.[1] ?? "";
}

function collectRecordsFromText(cleanedText, sourceFile) {
  const records = [];
  const urlRegex = /https:\/\/mail3nccu-my\.sharepoint\.com\/personal\/109507010_mail3_nccu_tw\/Documents\/Notebooks\/Knotes2\?wd=target%28Books\.one%7C[^\s"\u0000<>]+/g;

  for (const match of cleanedText.matchAll(urlRegex)) {
    const oneNoteWebUrl = match[0];
    const target = parseOneNoteTarget(oneNoteWebUrl);
    if (!target.title || !target.pageId) {
      continue;
    }

    records.push({
      title: target.title,
      pageId: target.pageId,
      sectionId: target.sectionId,
      evernoteId: findNearestEvernoteId(cleanedText, match.index ?? 0),
      knotesId: findNearestKnotesId(cleanedText, match.index ?? 0),
      oneNoteWebUrl,
      decodedOneNoteWebUrl: target.decodedUrl,
      sourceFile,
    });
  }

  return records;
}

function dedupeRecords(records) {
  const byKey = new Map();

  for (const record of records) {
    const key = record.pageId || `${record.title}:${record.oneNoteWebUrl}`;
    const existing = byKey.get(key);
    if (!existing) {
      byKey.set(key, {
        ...record,
        seenInFiles: [record.sourceFile],
      });
      continue;
    }

    if (!existing.evernoteId && record.evernoteId) {
      existing.evernoteId = record.evernoteId;
    }
    if (!existing.knotesId && record.knotesId) {
      existing.knotesId = record.knotesId;
    }
    if (!existing.seenInFiles.includes(record.sourceFile)) {
      existing.seenInFiles.push(record.sourceFile);
    }
  }

  return [...byKey.values()].sort((a, b) => a.title.localeCompare(b.title, "zh-Hant"));
}

function toCsvValue(value) {
  const text = Array.isArray(value) ? value.join(";") : String(value ?? "");
  return `"${text.replaceAll('"', '""')}"`;
}

async function main() {
  const options = parseArgs();
  const fileNames = await readdir(options.indexedDbDir);
  const levelFiles = fileNames
    .filter((fileName) => fileName.endsWith(".ldb") || fileName.endsWith(".log"))
    .sort();

  const rawRecords = [];
  for (const fileName of levelFiles) {
    const filePath = path.join(options.indexedDbDir, fileName);
    const buffer = await readFile(filePath);
    const cleanedText = buffer.toString("utf8").replaceAll("\u0000", "");
    rawRecords.push(...collectRecordsFromText(cleanedText, filePath));
  }

  const records = dedupeRecords(rawRecords);
  const generatedAt = new Date().toISOString();
  const payload = {
    generatedAt,
    source: {
      kind: "knotes2-local-indexeddb",
      indexedDbDir: options.indexedDbDir,
      filesScanned: levelFiles.length,
    },
    counts: {
      rawMatches: rawRecords.length,
      uniqueRecords: records.length,
      withEvernoteId: records.filter((record) => record.evernoteId).length,
      withKnotesId: records.filter((record) => record.knotesId).length,
    },
    records,
  };

  await mkdir(options.outputDir, { recursive: true });
  const jsonPath = path.join(options.outputDir, "manifest.json");
  const csvPath = path.join(options.outputDir, "manifest.csv");
  const reportPath = path.join(options.outputDir, "REPORT.md");

  await writeFile(jsonPath, `${JSON.stringify(payload, null, 2)}\n`, "utf8");

  const headers = [
    "title",
    "pageId",
    "sectionId",
    "evernoteId",
    "knotesId",
    "oneNoteWebUrl",
    "sourceFile",
    "seenInFiles",
  ];
  const csvLines = [
    headers.join(","),
    ...records.map((record) => headers.map((header) => toCsvValue(record[header])).join(",")),
  ];
  await writeFile(csvPath, `${csvLines.join("\n")}\n`, "utf8");

  const reportLines = [
    "# Knotes2 Local Import Report",
    "",
    `- Generated at: ${generatedAt}`,
    `- IndexedDB dir: ${options.indexedDbDir}`,
    `- Files scanned: ${levelFiles.length}`,
    `- Raw matches: ${rawRecords.length}`,
    `- Unique records: ${records.length}`,
    `- With Evernote ID: ${payload.counts.withEvernoteId}`,
    `- With Knotes ID: ${payload.counts.withKnotesId}`,
    "",
    "## First 30 Titles",
    ...records.slice(0, 30).map((record) => `- ${record.title}`),
    "",
  ];
  await writeFile(reportPath, `${reportLines.join("\n")}`, "utf8");

  console.log(`Imported ${records.length} Knotes2 local records to ${jsonPath}`);
  console.log(`CSV: ${csvPath}`);
  console.log(`Report: ${reportPath}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
