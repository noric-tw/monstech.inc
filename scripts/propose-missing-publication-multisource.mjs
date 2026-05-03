import fs from "fs";
import { createRequire } from "module";

const require = createRequire(import.meta.url);
const booksComCrawler = require("books-com-tw-crawler");

const missingPath = "imports/knotes-publication-metadata-missing.json";
const outputPath = "imports/publication-multisource-proposals.json";
const safePath = "imports/publication-multisource-safe.json";
const unsafePath = "imports/publication-multisource-unsafe.json";

const limit = Number(process.env.LIMIT || 500);
const delayMs = Number(process.env.DELAY_MS || 1200);

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function hasValue(value) {
  return value !== undefined && value !== null && String(value).trim() !== "";
}

function normalizeText(value = "") {
  return String(value)
    .toLowerCase()
    .replace(/[：:－—–\-《》〈〉「」『』【】\[\]（）()，,。.!！?？\s]/g, "")
    .trim();
}

function toYearMonth(value) {
  if (!hasValue(value)) return "";
  const text = String(value).trim();

  const ym = text.match(/^(\d{4})[-/年.](\d{1,2})/);
  if (ym) return `${ym[1]}-${String(ym[2]).padStart(2, "0")}`;

  const y = text.match(/^(\d{4})$/);
  if (y) return y[1];

  return "";
}

function authorMatch(targetAuthor, candidateAuthor) {
  if (!targetAuthor || !candidateAuthor) return false;
  const a = normalizeText(targetAuthor);
  const b = normalizeText(candidateAuthor);
  return a && b && (a.includes(b) || b.includes(a));
}

function titleScore(targetTitle, candidateTitle) {
  const a = normalizeText(targetTitle);
  const b = normalizeText(candidateTitle);
  if (!a || !b) return 0;
  if (a === b) return 0.6;
  if (b.includes(a) || a.includes(b)) return 0.45;
  return 0;
}

function isGenericShortTitle(title) {
  const t = normalizeText(title);
  return t.length <= 4;
}

function scoreCandidate(item, c) {
  let score = 0;
  score += titleScore(item.title, c.matchedTitle);

  const aMatch = authorMatch(item.author, c.matchedAuthor);
  if (aMatch) score += 0.3;

  if (hasValue(c.publisher)) score += 0.05;
  if (hasValue(c.published)) score += 0.05;

  if (item.isbn && c.isbn && String(item.isbn) === String(c.isbn)) score += 0.25;

  return {
    ...c,
    localMatchScore: Number(score.toFixed(2)),
    authorMatched: aMatch
  };
}

async function queryBooksCom(item) {
  try {
    const results = await booksComCrawler(item.title);
    if (!Array.isArray(results)) return [];

    return results.slice(0, 5).map(r => ({
      source: "books-com-tw",
      matchedTitle: r.title || "",
      matchedAuthor: r.author || "",
      publisher: r.publisher || "",
      published: toYearMonth(r.publicationDate || r.published || ""),
      isbn: r.isbn || "",
      url: r.url || ""
    }));
  } catch {
    return [];
  }
}

async function queryGoogleBooks(item) {
  try {
    const q = [
      item.title ? `intitle:${item.title}` : "",
      item.author ? `inauthor:${item.author}` : "",
      item.isbn ? `isbn:${item.isbn}` : ""
    ].filter(Boolean).join("+");

    const url = `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(q)}&maxResults=5&printType=books`;
    const res = await fetch(url);
    if (!res.ok) return [];

    const json = await res.json();
    const items = json.items || [];

    return items.map(v => {
      const info = v.volumeInfo || {};
      const isbn =
        (info.industryIdentifiers || []).find(x => x.type === "ISBN_13")?.identifier ||
        (info.industryIdentifiers || []).find(x => x.type === "ISBN_10")?.identifier ||
        "";

      return {
        source: "google-books",
        matchedTitle: info.title || "",
        matchedAuthor: Array.isArray(info.authors) ? info.authors.join(", ") : "",
        publisher: info.publisher || "",
        published: toYearMonth(info.publishedDate || ""),
        isbn,
        url: info.infoLink || ""
      };
    });
  } catch {
    return [];
  }
}

async function queryOpenLibrary(item) {
  try {
    const params = new URLSearchParams();
    if (item.title) params.set("title", item.title);
    if (item.author) params.set("author", item.author);
    params.set("limit", "5");
    params.set("fields", "title,author_name,publisher,first_publish_year,publish_date,isbn,key");

    const url = `https://openlibrary.org/search.json?${params.toString()}`;
    const res = await fetch(url);
    if (!res.ok) return [];

    const json = await res.json();
    const docs = json.docs || [];

    return docs.map(d => {
      const published =
        Array.isArray(d.publish_date) && d.publish_date.length
          ? toYearMonth(d.publish_date[0])
          : d.first_publish_year
            ? String(d.first_publish_year)
            : "";

      return {
        source: "open-library",
        matchedTitle: d.title || "",
        matchedAuthor: Array.isArray(d.author_name) ? d.author_name.join(", ") : "",
        publisher: Array.isArray(d.publisher) ? d.publisher[0] || "" : "",
        published,
        isbn: Array.isArray(d.isbn) ? d.isbn[0] || "" : "",
        url: d.key ? `https://openlibrary.org${d.key}` : ""
      };
    });
  } catch {
    return [];
  }
}

function pickBest(item, candidates) {
  const scored = candidates
    .map(c => scoreCandidate(item, c))
    .filter(c => hasValue(c.publisher) || hasValue(c.published))
    .sort((a, b) => b.localMatchScore - a.localMatchScore);

  const best = scored[0];
  if (!best) return null;

  const strictSafe =
    best.localMatchScore >= 0.9 &&
    hasValue(best.publisher) &&
    hasValue(best.published) &&
    (!isGenericShortTitle(item.title) || best.authorMatched);

  const mediumSafe =
    best.localMatchScore >= 0.85 &&
    hasValue(best.publisher) &&
    hasValue(best.published) &&
    best.authorMatched;

  return {
    id: item.id || "",
    title: item.title || "",
    author: item.author || "",
    originalPublisher: item.publisher || "",
    originalPublished: item.published || "",
    proposedPublisher: best.publisher || "",
    proposedPublished: best.published || "",
    proposedIsbn: best.isbn || "",
    source: best.source,
    matchedTitle: best.matchedTitle,
    matchedAuthor: best.matchedAuthor,
    url: best.url,
    localMatchScore: best.localMatchScore,
    authorMatched: best.authorMatched,
    safeToAutoApply: strictSafe || mediumSafe,
    allCandidates: scored.slice(0, 5)
  };
}

const missing = JSON.parse(fs.readFileSync(missingPath, "utf8"));
const proposals = [];
const unresolved = [];

for (let i = 0; i < Math.min(limit, missing.length); i++) {
  const item = missing[i];

  console.log(`[${i + 1}/${Math.min(limit, missing.length)}] ${item.title}`);

  const all = [
    ...(await queryBooksCom(item)),
    ...(await queryGoogleBooks(item)),
    ...(await queryOpenLibrary(item))
  ];

  const best = pickBest(item, all);

  if (best) {
    proposals.push(best);
    console.log(`  -> ${best.safeToAutoApply ? "SAFE" : "UNSAFE"} | ${best.proposedPublisher} / ${best.proposedPublished} | ${best.source} | score=${best.localMatchScore}`);
  } else {
    unresolved.push(item);
    console.log("  -> unresolved");
  }

  await sleep(delayMs);
}

const safe = proposals.filter(x => x.safeToAutoApply);
const unsafe = proposals.filter(x => !x.safeToAutoApply);

fs.writeFileSync(outputPath, JSON.stringify(proposals, null, 2), "utf8");
fs.writeFileSync(safePath, JSON.stringify(safe, null, 2), "utf8");
fs.writeFileSync(unsafePath, JSON.stringify(unsafe, null, 2), "utf8");

console.log("");
console.log("=== multisource proposals ===");
console.table({
  checked: Math.min(limit, missing.length),
  proposals: proposals.length,
  safe: safe.length,
  unsafe: unsafe.length,
  unresolved: unresolved.length
});

console.log(`輸出：${outputPath}`);
console.log(`安全：${safePath}`);
console.log(`不安全：${unsafePath}`);
