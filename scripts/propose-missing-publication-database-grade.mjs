import fs from "fs";
import { createRequire } from "module";

const require = createRequire(import.meta.url);
const booksComCrawler = require("books-com-tw-crawler");

const missingPath = "imports/knotes-publication-metadata-missing.json";
const proposalsPath = "imports/publication-db-grade-proposals.json";
const safePath = "imports/publication-db-grade-safe.json";
const unsafePath = "imports/publication-db-grade-unsafe.json";
const unresolvedPath = "imports/publication-db-grade-unresolved.json";
const groupsPath = "imports/publication-db-grade-groups.json";

const limit = Number(process.env.LIMIT || 500);
const delayMs = Number(process.env.DELAY_MS || 1000);

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function hasValue(value) {
  return value !== undefined && value !== null && String(value).trim() !== "";
}

function normalizeText(value = "") {
  return String(value)
    .toLowerCase()
    .replace(/電子書|套書|博客來|讀冊|二手書|改版|新版|全新增修版/g, "")
    .replace(/[：:－—–\-《》〈〉「」『』【】\[\]（）()，,。.!！?？\s]/g, "")
    .trim();
}

function normalizeIsbn(value = "") {
  return String(value).replace(/[^0-9Xx]/g, "").toUpperCase();
}

function toYearMonth(value) {
  if (!hasValue(value)) return "";
  const text = String(value).trim();

  const ym = text.match(/^(\d{4})[-/年.](\d{1,2})/);
  if (ym) return `${ym[1]}-${String(ym[2]).padStart(2, "0")}`;

  const y = text.match(/^(\d{4})$/);
  if (y) return y[1];

  const zh = text.match(/(\d{4})年\s*(\d{1,2})月/);
  if (zh) return `${zh[1]}-${String(zh[2]).padStart(2, "0")}`;

  return "";
}

function titleScore(targetTitle, candidateTitle) {
  const target = normalizeText(targetTitle);
  const candidate = normalizeText(candidateTitle);

  if (!target || !candidate) return 0;
  if (candidate === target) return 1;
  if (candidate.includes(target)) return 0.88;
  if (target.includes(candidate)) return 0.68;

  return 0;
}

function authorScore(targetAuthor, candidateAuthor) {
  const target = normalizeText(targetAuthor);
  const candidate = normalizeText(candidateAuthor);

  if (!target || !candidate) return 0;
  if (candidate === target) return 1;
  if (candidate.includes(target) || target.includes(candidate)) return 0.85;

  return 0;
}

function isShortOrGenericTitle(title) {
  const t = normalizeText(title);
  if (t.length <= 4) return true;
  const generic = ["定位", "卓越", "呼吸", "沉思錄", "原則", "重點", "勝算", "推力", "見識", "思辨"];
  return generic.includes(t);
}

function badCandidate(candidate) {
  const t = normalizeText(candidate.matchedTitle);
  const badWords = ["ipad", "iphone", "保護殼", "手機殼", "週邊", "文具", "玩具", "桌遊", "禮盒"];
  return badWords.some(w => t.includes(normalizeText(w)));
}

function classify(item) {
  if (hasValue(item.isbn)) return "A_has_isbn";
  if (hasValue(item.author) && !isShortOrGenericTitle(item.title)) return "B_title_author";
  if (hasValue(item.author) && isShortOrGenericTitle(item.title)) return "C_short_title_with_author";
  return "D_weak_no_author_or_generic";
}

async function queryGoogleBooks(item) {
  const out = [];

  try {
    const queries = [];

    if (hasValue(item.isbn)) {
      queries.push(`isbn:${normalizeIsbn(item.isbn)}`);
    }

    if (hasValue(item.title) && hasValue(item.author)) {
      queries.push(`intitle:${item.title}+inauthor:${item.author}`);
    }

    if (hasValue(item.title)) {
      queries.push(`intitle:${item.title}`);
    }

    for (const q of queries) {
      const url = `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(q)}&maxResults=5&printType=books`;
      const res = await fetch(url);
      if (!res.ok) continue;

      const json = await res.json();
      const items = json.items || [];

      for (const v of items) {
        const info = v.volumeInfo || {};
        const ids = info.industryIdentifiers || [];
        const isbn =
          ids.find(x => x.type === "ISBN_13")?.identifier ||
          ids.find(x => x.type === "ISBN_10")?.identifier ||
          "";

        out.push({
          source: "google-books",
          query: q,
          matchedTitle: info.title || "",
          matchedAuthor: Array.isArray(info.authors) ? info.authors.join(", ") : "",
          publisher: info.publisher || "",
          published: toYearMonth(info.publishedDate || ""),
          isbn,
          url: info.infoLink || ""
        });
      }

      await sleep(250);
    }
  } catch {}

  return out;
}

async function queryOpenLibrary(item) {
  const out = [];

  try {
    if (hasValue(item.isbn)) {
      const isbn = normalizeIsbn(item.isbn);
      const url = `https://openlibrary.org/isbn/${isbn}.json`;
      const res = await fetch(url);

      if (res.ok) {
        const json = await res.json();
        out.push({
          source: "open-library-isbn",
          query: isbn,
          matchedTitle: json.title || "",
          matchedAuthor: "",
          publisher: Array.isArray(json.publishers) ? json.publishers[0] || "" : "",
          published: toYearMonth(json.publish_date || ""),
          isbn,
          url: `https://openlibrary.org/isbn/${isbn}`
        });
      }
    }

    const params = new URLSearchParams();
    if (hasValue(item.title)) params.set("title", item.title);
    if (hasValue(item.author)) params.set("author", item.author);
    params.set("limit", "5");
    params.set("fields", "title,author_name,publisher,first_publish_year,publish_date,isbn,key");

    const url = `https://openlibrary.org/search.json?${params.toString()}`;
    const res = await fetch(url);

    if (res.ok) {
      const json = await res.json();
      const docs = json.docs || [];

      for (const d of docs) {
        const published =
          Array.isArray(d.publish_date) && d.publish_date.length
            ? toYearMonth(d.publish_date[0])
            : d.first_publish_year
              ? String(d.first_publish_year)
              : "";

        out.push({
          source: "open-library-search",
          query: params.toString(),
          matchedTitle: d.title || "",
          matchedAuthor: Array.isArray(d.author_name) ? d.author_name.join(", ") : "",
          publisher: Array.isArray(d.publisher) ? d.publisher[0] || "" : "",
          published,
          isbn: Array.isArray(d.isbn) ? d.isbn[0] || "" : "",
          url: d.key ? `https://openlibrary.org${d.key}` : ""
        });
      }
    }
  } catch {}

  return out;
}

async function queryBooksCom(item) {
  const out = [];

  try {
    const queries = [];

    if (hasValue(item.title) && hasValue(item.author)) {
      queries.push(`${item.title} ${item.author}`);
    }

    if (hasValue(item.isbn)) {
      queries.push(normalizeIsbn(item.isbn));
    }

    if (hasValue(item.title)) {
      queries.push(item.title);
    }

    for (const q of queries) {
      const results = await booksComCrawler(q);

      if (Array.isArray(results)) {
        for (const r of results.slice(0, 6)) {
          out.push({
            source: "books-com-tw",
            query: q,
            matchedTitle: r.title || "",
            matchedAuthor: r.author || "",
            publisher: r.publisher || "",
            published: toYearMonth(r.publicationDate || r.published || ""),
            isbn: r.isbn || "",
            url: r.url || ""
          });
        }
      }

      await sleep(250);
    }
  } catch {}

  return out;
}

function scoreCandidate(item, c) {
  const targetIsbn = normalizeIsbn(item.isbn);
  const candidateIsbn = normalizeIsbn(c.isbn);

  const isbnExact = Boolean(targetIsbn && candidateIsbn && targetIsbn === candidateIsbn);
  const tScore = titleScore(item.title, c.matchedTitle);
  const aScore = authorScore(item.author, c.matchedAuthor);
  const hasPub = hasValue(c.publisher);
  const hasDate = hasValue(c.published);

  let score = 0;

  if (isbnExact) score += 0.65;
  score += tScore * 0.45;
  score += aScore * 0.25;
  if (hasPub) score += 0.05;
  if (hasDate) score += 0.05;

  if (isShortOrGenericTitle(item.title) && !isbnExact && aScore < 0.85) score -= 0.25;
  if (badCandidate(c)) score -= 0.5;

  score = Math.max(0, Math.min(1, score));

  return {
    ...c,
    titleMatchScore: Number(tScore.toFixed(2)),
    authorMatchScore: Number(aScore.toFixed(2)),
    isbnExact,
    localMatchScore: Number(score.toFixed(2))
  };
}

function pickBest(item, candidates) {
  const scored = candidates
    .filter(c => hasValue(c.publisher) || hasValue(c.published))
    .map(c => scoreCandidate(item, c))
    .sort((a, b) => b.localMatchScore - a.localMatchScore);

  const best = scored[0];
  if (!best) return null;

  const hasPublicationInfo = hasValue(best.publisher) && hasValue(best.published);

  const safeByIsbn =
    best.isbnExact &&
    hasPublicationInfo;

  const safeByTitleAuthor =
    best.titleMatchScore >= 0.88 &&
    best.authorMatchScore >= 0.85 &&
    hasPublicationInfo;

  const safeByExactTitleNonGeneric =
    !isShortOrGenericTitle(item.title) &&
    best.titleMatchScore === 1 &&
    best.authorMatchScore >= 0.85 &&
    hasPublicationInfo;

  const safeToAutoApply =
    !badCandidate(best) &&
    (safeByIsbn || safeByTitleAuthor || safeByExactTitleNonGeneric) &&
    best.localMatchScore >= 0.85;

  return {
    id: item.id || "",
    title: item.title || "",
    author: item.author || "",
    group: classify(item),
    originalPublisher: item.publisher || "",
    originalPublished: item.published || "",
    originalIsbn: item.isbn || "",
    proposedPublisher: best.publisher || "",
    proposedPublished: best.published || "",
    proposedIsbn: best.isbn || "",
    source: best.source,
    queryUsed: best.query,
    matchedTitle: best.matchedTitle,
    matchedAuthor: best.matchedAuthor,
    url: best.url,
    titleMatchScore: best.titleMatchScore,
    authorMatchScore: best.authorMatchScore,
    isbnExact: best.isbnExact,
    localMatchScore: best.localMatchScore,
    safeToAutoApply,
    allCandidates: scored.slice(0, 8)
  };
}

const missing = JSON.parse(fs.readFileSync(missingPath, "utf8"));

const groups = {
  A_has_isbn: [],
  B_title_author: [],
  C_short_title_with_author: [],
  D_weak_no_author_or_generic: []
};

for (const item of missing) {
  groups[classify(item)].push(item);
}

fs.writeFileSync(groupsPath, JSON.stringify(groups, null, 2), "utf8");

console.log("=== missing groups ===");
console.table(Object.fromEntries(Object.entries(groups).map(([k, v]) => [k, v.length])));

const proposals = [];
const unresolved = [];

for (let i = 0; i < Math.min(limit, missing.length); i++) {
  const item = missing[i];

  console.log(`[${i + 1}/${Math.min(limit, missing.length)}] ${item.title} / ${item.author || "作者缺"} / ${classify(item)}`);

  const candidates = [
    ...(await queryGoogleBooks(item)),
    ...(await queryOpenLibrary(item)),
    ...(await queryBooksCom(item))
  ];

  const best = pickBest(item, candidates);

  if (!best) {
    unresolved.push({ ...item, reason: "no_candidate" });
    console.log("  -> unresolved");
  } else {
    proposals.push(best);
    console.log(`  -> ${best.safeToAutoApply ? "SAFE" : "UNSAFE"} | ${best.proposedPublisher || "出版社缺"} / ${best.proposedPublished || "年月缺"} | ${best.source} | score=${best.localMatchScore} | title=${best.titleMatchScore} author=${best.authorMatchScore} isbn=${best.isbnExact}`);
  }

  await sleep(delayMs);
}

const safe = proposals.filter(x => x.safeToAutoApply);
const unsafe = proposals.filter(x => !x.safeToAutoApply);

fs.writeFileSync(proposalsPath, JSON.stringify(proposals, null, 2), "utf8");
fs.writeFileSync(safePath, JSON.stringify(safe, null, 2), "utf8");
fs.writeFileSync(unsafePath, JSON.stringify(unsafe, null, 2), "utf8");
fs.writeFileSync(unresolvedPath, JSON.stringify(unresolved, null, 2), "utf8");

console.log("");
console.log("=== database-grade proposals ===");
console.table({
  checked: Math.min(limit, missing.length),
  proposals: proposals.length,
  safe: safe.length,
  unsafe: unsafe.length,
  unresolved: unresolved.length
});

console.log("");
console.log("safe 前 50 筆");
console.table(safe.slice(0, 50).map(x => ({
  title: x.title,
  author: x.author,
  proposedPublisher: x.proposedPublisher,
  proposedPublished: x.proposedPublished,
  source: x.source,
  titleScore: x.titleMatchScore,
  authorScore: x.authorMatchScore,
  isbnExact: x.isbnExact,
  score: x.localMatchScore
})));

console.log("");
console.log("unsafe 前 30 筆");
console.table(unsafe.slice(0, 30).map(x => ({
  title: x.title,
  author: x.author,
  proposedPublisher: x.proposedPublisher,
  proposedPublished: x.proposedPublished,
  matchedTitle: x.matchedTitle,
  matchedAuthor: x.matchedAuthor,
  source: x.source,
  score: x.localMatchScore
})));

console.log("");
console.log(`分組：${groupsPath}`);
console.log(`全部候選：${proposalsPath}`);
console.log(`安全候選：${safePath}`);
console.log(`不安全候選：${unsafePath}`);
console.log(`未解決：${unresolvedPath}`);
