import fs from "fs";
import path from "path";

const dir = "imports/knotes-publication-metadata";

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

function hasValue(value) {
  return value !== undefined && value !== null && String(value).trim() !== "";
}

function hasYear(value) {
  return hasValue(value) && /\d{4}/.test(String(value));
}

function normalizePublished(value) {
  if (!hasValue(value)) return "";

  const text = String(value).trim();

  const ym = text.match(/^(\d{4})[-/年.](\d{1,2})/);
  if (ym) return `${ym[1]}-${String(ym[2]).padStart(2, "0")}`;

  const y = text.match(/(\d{4})/);
  if (y) return y[1];

  return "";
}

function getBestCandidate(item) {
  if (!item || !Array.isArray(item.candidates) || item.candidates.length === 0) return null;

  return [...item.candidates]
    .sort((a, b) => {
      const aHasDate = hasYear(a.published || a.publishedDate || a.publicationDate) ? 1 : 0;
      const bHasDate = hasYear(b.published || b.publishedDate || b.publicationDate) ? 1 : 0;
      return bHasDate - aHasDate || Number(b.score || 0) - Number(a.score || 0);
    })[0];
}

function classify(item) {
  const title = String(item.title || "").replace(/[：:－—–\-《》〈〉「」『』【】\[\]（）()，,。.!！?？\s]/g, "");
  if (hasValue(item.isbn)) return "A_has_isbn";
  if (hasValue(item.author) && title.length > 4) return "B_title_author";
  if (hasValue(item.author) && title.length <= 4) return "C_short_title_with_author";
  return "D_weak_no_author_or_generic";
}

const acceptedPath = path.join(dir, "metadata.json");
const candidatesPath = path.join(dir, "candidates.json");
const aiReviewPath = path.join(dir, "ai-review.jsonl");

const acceptedRaw = fs.existsSync(acceptedPath) ? readJson(acceptedPath) : {};
const candidatesRaw = fs.existsSync(candidatesPath) ? readJson(candidatesPath) : [];

const rows = [];

for (const [id, item] of Object.entries(acceptedRaw)) {
  rows.push({
    id,
    title: item.title || "",
    author: item.author || "",
    publisher: item.publisher || "",
    published: normalizePublished(item.published || item.publishedDate || item.publicationDate || ""),
    isbn: item.isbn || "",
    source: item.metadataSource || "",
    status: "accepted"
  });
}

for (const item of candidatesRaw) {
  const best = getBestCandidate(item);
  rows.push({
    id: item.id || "",
    title: item.title || "",
    author: item.author || "",
    publisher: best?.publisher || "",
    published: normalizePublished(best?.published || best?.publishedDate || best?.publicationDate || ""),
    isbn: best?.isbn || "",
    source: best?.source || "",
    score: best?.score ?? null,
    status: best ? "candidate" : "no_candidate"
  });
}

if (fs.existsSync(aiReviewPath)) {
  const aiRows = fs.readFileSync(aiReviewPath, "utf8")
    .split("\n")
    .filter(Boolean)
    .map(line => {
      const item = JSON.parse(line);
      const best = getBestCandidate(item);

      return {
        id: item.id || "",
        title: item.title || "",
        author: item.author || "",
        publisher: best?.publisher || "",
        published: normalizePublished(best?.published || best?.publishedDate || best?.publicationDate || ""),
        isbn: best?.isbn || "",
        source: best?.source || "",
        score: best?.score ?? null,
        status: "ai_review"
      };
    });

  rows.push(...aiRows);
}

const byId = new Map();

for (const row of rows) {
  const key = row.id || `${row.title}::${row.author}`;

  if (!byId.has(key)) {
    byId.set(key, row);
    continue;
  }

  const existing = byId.get(key);

  if (!hasValue(existing.publisher) && hasValue(row.publisher)) existing.publisher = row.publisher;
  if (!hasYear(existing.published) && hasYear(row.published)) existing.published = row.published;
  if (!hasValue(existing.isbn) && hasValue(row.isbn)) existing.isbn = row.isbn;
  if (existing.status !== "accepted" && row.status === "accepted") existing.status = "accepted";
}

const deduped = [...byId.values()];

const missingPublished = deduped.filter(row => !hasYear(row.published));
const publisherOnlyMissing = deduped.filter(row => hasYear(row.published) && !hasValue(row.publisher));

const groups = {
  A_has_isbn: [],
  B_title_author: [],
  C_short_title_with_author: [],
  D_weak_no_author_or_generic: []
};

for (const item of missingPublished) {
  groups[classify(item)].push(item);
}

const summary = {
  uniqueRecords: deduped.length,
  hasPublished: deduped.length - missingPublished.length,
  missingPublished: missingPublished.length,
  publisherMissingButHasPublished: publisherOnlyMissing.length,
  A_has_isbn: groups.A_has_isbn.length,
  B_title_author: groups.B_title_author.length,
  C_short_title_with_author: groups.C_short_title_with_author.length,
  D_weak_no_author_or_generic: groups.D_weak_no_author_or_generic.length,
  generatedAt: new Date().toISOString()
};

fs.writeFileSync("imports/knotes-published-priority-summary.json", JSON.stringify(summary, null, 2), "utf8");
fs.writeFileSync("imports/knotes-published-missing.json", JSON.stringify(missingPublished, null, 2), "utf8");
fs.writeFileSync("imports/knotes-published-missing-groups.json", JSON.stringify(groups, null, 2), "utf8");
fs.writeFileSync("imports/knotes-published-all-records.json", JSON.stringify(deduped, null, 2), "utf8");

console.log("=== Published Priority Summary ===");
console.table(summary);

console.log("");
console.log("前 50 筆缺出版年／年月：");
console.table(missingPublished.slice(0, 50).map(x => ({
  title: x.title,
  author: x.author,
  published: x.published || "缺",
  publisher: x.publisher || "可缺",
  isbn: x.isbn || "缺",
  group: classify(x),
  status: x.status
})));

console.log("");
console.log("輸出：imports/knotes-published-missing.json");
console.log("輸出：imports/knotes-published-missing-groups.json");
