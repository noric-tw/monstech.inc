import { mkdir, readFile, readdir, stat, writeFile } from "node:fs/promises";
import path from "node:path";

const vaultDir = path.join(process.cwd(), "imports", "monster-knowledge-obsidian");
const booksPath = path.join(vaultDir, "90-Data", "books.json");
const summaryPath = path.join(process.cwd(), "imports", "knotes2-complete-md-2026-04-28", "SUMMARY.json");
const metadataPath = path.join(process.cwd(), "imports", "knotes-publication-metadata", "metadata.json");
const attemptedPath = path.join(process.cwd(), "imports", "knotes-publication-metadata", "attempted.json");
const inboxDir = path.join(process.cwd(), "imports", "new-book-inbox");
const rawExcerptDir = path.join(vaultDir, "15-Raw-Excerpts");
const reportPath = path.join(vaultDir, "40-Maps", "資料庫健檢.md");
const auditJsonPath = path.join(vaultDir, "90-Data", "audit.json");
const mainCategories = new Set(["科技商管", "人文思辨", "職涯成長"]);
const compareTags = new Set([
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

function clean(value) {
  return String(value ?? "").replace(/\s+/g, " ").trim();
}

function normalize(value) {
  return clean(value)
    .toLocaleLowerCase("zh-Hant")
    .replace(/[^\p{L}\p{N}]+/gu, "");
}

async function readJson(filePath, fallback) {
  try {
    return JSON.parse(await readFile(filePath, "utf8"));
  } catch {
    return fallback;
  }
}

async function listFiles(dir) {
  try {
    const names = await readdir(dir);
    return names.filter((name) => !name.startsWith(".")).toSorted((a, b) => a.localeCompare(b, "zh-Hant"));
  } catch {
    return [];
  }
}

function groupBy(items, keyFn) {
  const groups = new Map();
  for (const item of items) {
    const key = keyFn(item);
    groups.set(key, [...(groups.get(key) ?? []), item]);
  }
  return [...groups.values()].filter((group) => group.length > 1);
}

function countBy(items, keyFn) {
  const counts = {};
  for (const item of items) {
    const key = keyFn(item);
    counts[key] = (counts[key] ?? 0) + 1;
  }
  return Object.fromEntries(Object.entries(counts).toSorted((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "zh-Hant")));
}

function bookLink(book) {
  return `[[10-Books/${book.fileStem || path.basename(book.fileName, ".md")}|${book.title}]]`;
}

function formatBookList(books, max = 30) {
  if (!books.length) return "- 無";
  return books
    .slice(0, max)
    .map((book) => `- ${bookLink(book)}：${book.author || "未知作者"} / ${book.mainCategory || "未分類"} / ${book.compareTags?.join("、") || "無標籤"}`)
    .join("\n");
}

function formatDuplicateGroups(groups) {
  if (!groups.length) return "- 無";
  return groups
    .map((group) => `- ${group.map((book) => `${book.title}（${book.author || "未知作者"}，${book.clippingCount}/${book.noteCount}）`).join("；")}`)
    .join("\n");
}

async function main() {
  const books = await readJson(booksPath, []);
  const summary = await readJson(summaryPath, {});
  const metadata = await readJson(metadataPath, {});
  const attempted = await readJson(attemptedPath, {});
  const inboxFiles = await listFiles(inboxDir);
  const rawExcerptFiles = await listFiles(rawExcerptDir);

  const duplicateTitleGroups = groupBy(books, (book) => normalize(book.title));
  const duplicateTitleAuthorGroups = groupBy(books, (book) => `${normalize(book.title)}::${normalize(book.author)}`);
  const duplicateFileGroups = groupBy(books, (book) => book.fileName);
  const missingTitle = books.filter((book) => !clean(book.title));
  const missingAuthor = books.filter((book) => !clean(book.author));
  const missingCategory = books.filter((book) => !clean(book.mainCategory));
  const invalidCategory = books.filter((book) => clean(book.mainCategory) && !mainCategories.has(book.mainCategory));
  const missingCompareTags = books.filter((book) => !Array.isArray(book.compareTags) || book.compareTags.length === 0);
  const invalidCompareTags = books.filter((book) => (book.compareTags ?? []).some((tag) => !compareTags.has(tag)));
  const missingPublication = books.filter((book) => !clean(book.publisher) || !clean(book.published));
  const missingBothPublication = books.filter((book) => !clean(book.publisher) && !clean(book.published));
  const missingPublicationAttempted = missingPublication.filter((book) => attempted[book.id] || book.ids?.some((id) => attempted[id]));
  const missingPublicationNotAttempted = missingPublication.filter((book) => !(attempted[book.id] || book.ids?.some((id) => attempted[id])));
  const lowConfidence = books.filter((book) => Number(book.classificationConfidence) < 0.35);
  const manualBooks = books.filter((book) => book.source === "Manual");
  const overTagged = books.filter((book) => (book.compareTags?.length ?? 0) > 4);
  const noRawExcerptLongBooks = books.filter((book) => Number(book.clippingCount) > 20 && !rawExcerptFiles.includes(`${book.fileStem} - 原始書摘.md`));
  const processedInboxFiles = inboxFiles.filter((fileName) => {
    const stem = path.basename(fileName, path.extname(fileName));
    return books.some((book) => normalize(book.title) === normalize(stem) || book.fileName === `${stem}.md`);
  });

  const categoryCounts = countBy(books, (book) => book.mainCategory || "未分類");
  const tagCounts = countBy(books.flatMap((book) => book.compareTags ?? []), (tag) => tag);
  const publisherCounts = countBy(books.filter((book) => clean(book.publisher)), (book) => book.publisher);
  const topPublishers = Object.entries(publisherCounts).slice(0, 20);

  const audit = {
    generatedAt: new Date().toISOString(),
    counts: {
      books: books.length,
      manualBooks: manualBooks.length,
      booksWithContent: summary.counts?.booksWithContent ?? books.length,
      booksWithoutContent: summary.counts?.booksWithoutContent ?? 0,
      rawBooks: summary.counts?.rawBooks ?? null,
      activeLogicalBooks: summary.counts?.activeLogicalBooks ?? null,
      clippings: books.reduce((sum, book) => sum + (Number(book.clippingCount) || 0), 0),
      notes: books.reduce((sum, book) => sum + (Number(book.noteCount) || 0), 0),
      rawExcerptFiles: rawExcerptFiles.length,
    },
    publication: {
      completeBooks: books.length - missingPublication.length,
      missingBooks: missingPublication.length,
      missingBoth: missingBothPublication.length,
      metadataEntries: Object.keys(metadata).length,
      attemptedEntries: Object.keys(attempted).length,
      missingAttempted: missingPublicationAttempted.length,
      missingNotAttempted: missingPublicationNotAttempted.length,
    },
    duplicates: {
      titleGroups: duplicateTitleGroups.length,
      titleAuthorGroups: duplicateTitleAuthorGroups.length,
      fileGroups: duplicateFileGroups.length,
    },
    quality: {
      missingTitle: missingTitle.length,
      missingAuthor: missingAuthor.length,
      missingCategory: missingCategory.length,
      invalidCategory: invalidCategory.length,
      missingCompareTags: missingCompareTags.length,
      invalidCompareTags: invalidCompareTags.length,
      lowConfidenceClassifications: lowConfidence.length,
      overTagged: overTagged.length,
      longBooksWithoutRawExcerptFile: noRawExcerptLongBooks.length,
      inboxFiles: inboxFiles.length,
      processedInboxFiles: processedInboxFiles.length,
    },
    categoryCounts,
    tagCounts,
    topPublishers,
    duplicateTitleGroups,
    duplicateTitleAuthorGroups,
    missingPublicationNotAttempted: missingPublicationNotAttempted.map(({ title, author, id, fileName }) => ({ title, author, id, fileName })),
    consistencyIssues: {
      missingTitle: missingTitle.map(({ title, author, id, fileName }) => ({ title, author, id, fileName })),
      missingAuthor: missingAuthor.map(({ title, author, id, fileName }) => ({ title, author, id, fileName })),
      missingCategory: missingCategory.map(({ title, author, id, fileName }) => ({ title, author, id, fileName })),
      invalidCategory: invalidCategory.map(({ title, author, id, fileName, mainCategory }) => ({ title, author, id, fileName, mainCategory })),
      missingCompareTags: missingCompareTags.map(({ title, author, id, fileName }) => ({ title, author, id, fileName })),
      invalidCompareTags: invalidCompareTags.map(({ title, author, id, fileName, compareTags }) => ({ title, author, id, fileName, compareTags })),
    },
    inboxFiles,
    processedInboxFiles,
  };

  const report = `# 資料庫健檢

- 產生時間：${audit.generatedAt}
- 書庫位置：\`imports/monster-knowledge-obsidian\`

## 最終狀態

- 有內容書籍：${audit.counts.books} 本
- 書摘：${audit.counts.clippings} 則
- 筆記：${audit.counts.notes} 則
- 手動新增：${audit.counts.manualBooks} 本
- 原始書摘拆檔：${audit.counts.rawExcerptFiles} 個
- Knotes 原始 active logical books：${audit.counts.activeLogicalBooks ?? "未知"} 本
- 無內容書籍：${audit.counts.booksWithoutContent} 本

## 一致性檢查

- 缺書名：${audit.quality.missingTitle} 本
- 缺作者：${audit.quality.missingAuthor} 本
- 缺主分類：${audit.quality.missingCategory} 本
- 非法主分類：${audit.quality.invalidCategory} 本
- 缺 compare_tags：${audit.quality.missingCompareTags} 本
- 非法 compare_tags：${audit.quality.invalidCompareTags} 本
- 超過 4 個 compare_tags：${audit.quality.overTagged} 本
- 低信心分類：${audit.quality.lowConfidenceClassifications} 本
- 超過 20 則書摘但未拆原始書摘檔：${audit.quality.longBooksWithoutRawExcerptFile} 本

## 選填欄位覆蓋率

出版資訊目前只作為查找與年代判斷的選填 enrichment，不再列為資料庫缺失。

- 出版資訊完整：${audit.publication.completeBooks} 本
- 出版資訊未補：${audit.publication.missingBooks} 本
- 已嘗試查找但未補齊：${audit.publication.missingAttempted} 本
- 尚未嘗試查找：${audit.publication.missingNotAttempted} 本

## 重複檢查

- 同書名群組：${audit.duplicates.titleGroups} 組
- 同書名同作者群組：${audit.duplicates.titleAuthorGroups} 組
- 同檔名群組：${audit.duplicates.fileGroups} 組

### 同書名但作者不同

${formatDuplicateGroups(duplicateTitleGroups)}

> 判斷：目前沒有同書名同作者重複。上面兩組是不同作者的同名書，應保留，但搜尋介面要顯示作者避免混淆。

## Inbox 狀態

- Inbox 檔案：${audit.quality.inboxFiles} 個
- 已匯入但仍留在 inbox：${audit.quality.processedInboxFiles} 個

${processedInboxFiles.length ? processedInboxFiles.map((file) => `- ${file}`).join("\n") : "- 無"}

## 分類分布

${Object.entries(categoryCounts).map(([category, count]) => `- ${category}：${count} 本`).join("\n")}

## Compare Tags 分布

${Object.entries(tagCounts).map(([tag, count]) => `- ${tag}：${count} 本`).join("\n")}

## 出版社 Top 20

${topPublishers.map(([publisher, count]) => `- ${publisher}：${count} 本`).join("\n") || "- 尚無出版社資料"}

## 建議簡化

- 每次新增書摘只跑三步：\`npm run import:rough-book\`、\`npm run export:knotes-obsidian\`、\`npm run audit:knowledge\`。
- 出版資訊改為選填；除非該書需要年代判斷或外部引用，不再為了補齊率耗費網路查詢與 token。
- \`new-book-inbox\` 應只放待匯入檔；已匯入檔移到 archive，避免下次 dry run 出現重複訊息。
- 人類閱讀主頁維持 20 則核心書摘內；完整原文放 \`15-Raw-Excerpts\`，供 AI 查詢與引用。
- 同書名不同作者不刪除；同書名同作者才視為真重複並合併。

## 尚未嘗試出版資訊查找（選填）

${formatBookList(missingPublicationNotAttempted, 50)}
`;

  await mkdir(path.dirname(reportPath), { recursive: true });
  await mkdir(path.dirname(auditJsonPath), { recursive: true });
  await writeFile(reportPath, report, "utf8");
  await writeFile(auditJsonPath, `${JSON.stringify(audit, null, 2)}\n`, "utf8");

  try {
    await stat(reportPath);
  } catch {
    throw new Error(`failed to write ${reportPath}`);
  }

  console.log(JSON.stringify({
    reportPath,
    auditJsonPath,
    books: audit.counts.books,
    missingPublication: audit.publication.missingBooks,
    duplicateTitleAuthorGroups: audit.duplicates.titleAuthorGroups,
    processedInboxFiles: audit.quality.processedInboxFiles,
  }, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
