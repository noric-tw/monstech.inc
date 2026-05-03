import fs from "fs";
import path from "path";

const dir = "imports/knotes-publication-metadata";

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

function hasValue(value) {
  return value !== undefined && value !== null && String(value).trim() !== "";
}

function getBestCandidate(item) {
  if (!item || !Array.isArray(item.candidates) || item.candidates.length === 0) return null;
  return [...item.candidates].sort((a, b) => Number(b.score || 0) - Number(a.score || 0))[0];
}

const acceptedPath = path.join(dir, "metadata.json");
const candidatesPath = path.join(dir, "candidates.json");
const aiReviewPath = path.join(dir, "ai-review.jsonl");

const acceptedRaw = fs.existsSync(acceptedPath) ? readJson(acceptedPath) : {};
const candidatesRaw = fs.existsSync(candidatesPath) ? readJson(candidatesPath) : [];

const accepted = Object.entries(acceptedRaw).map(([id, item]) => ({
  id,
  title: item.title || "",
  author: item.author || "",
  publisher: item.publisher || "",
  published: item.published || item.publishedDate || item.publicationDate || "",
  isbn: item.isbn || "",
  source: item.metadataSource || "",
  status: "accepted"
}));

const candidateRows = candidatesRaw.map(item => {
  const best = getBestCandidate(item);
  return {
    id: item.id || "",
    title: item.title || "",
    author: item.author || "",
    publisher: best?.publisher || "",
    published: best?.published || best?.publishedDate || best?.publicationDate || "",
    isbn: best?.isbn || "",
    source: best?.source || "",
    score: best?.score ?? null,
    status: best ? "candidate" : "no_candidate"
  };
});

let aiReviewRows = [];
if (fs.existsSync(aiReviewPath)) {
  aiReviewRows = fs.readFileSync(aiReviewPath, "utf8")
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
        published: best?.published || best?.publishedDate || best?.publicationDate || "",
        isbn: best?.isbn || "",
        source: best?.source || "",
        score: best?.score ?? null,
        status: "ai_review"
      };
    });
}

const allRows = [...accepted, ...candidateRows, ...aiReviewRows];

const deduped = [];
const seen = new Set();

for (const row of allRows) {
  const key = row.id || `${row.title}::${row.author}`;
  if (seen.has(key)) continue;
  seen.add(key);
  deduped.push(row);
}

const missing = deduped.filter(row => !hasValue(row.publisher) || !hasValue(row.published));

const summary = {
  accepted: accepted.length,
  candidates: candidateRows.length,
  aiReview: aiReviewRows.length,
  uniqueRecords: deduped.length,
  complete: deduped.length - missing.length,
  missingCount: missing.length,
  missingPublisherOnly: missing.filter(x => !hasValue(x.publisher) && hasValue(x.published)).length,
  missingPublishedOnly: missing.filter(x => hasValue(x.publisher) && !hasValue(x.published)).length,
  missingBoth: missing.filter(x => !hasValue(x.publisher) && !hasValue(x.published)).length,
  generatedAt: new Date().toISOString()
};

fs.writeFileSync("imports/knotes-publication-metadata-summary.json", JSON.stringify(summary, null, 2), "utf8");
fs.writeFileSync("imports/knotes-publication-metadata-missing.json", JSON.stringify(missing, null, 2), "utf8");
fs.writeFileSync("imports/knotes-publication-metadata-all-records.json", JSON.stringify(deduped, null, 2), "utf8");

console.log("=== Publication Metadata Summary ===");
console.table(summary);

console.log("");
console.log("前 30 筆缺漏：");
console.table(missing.slice(0, 30).map(x => ({
  title: x.title,
  author: x.author,
  publisher: x.publisher || "缺",
  published: x.published || "缺",
  isbn: x.isbn || "缺",
  status: x.status
})));
