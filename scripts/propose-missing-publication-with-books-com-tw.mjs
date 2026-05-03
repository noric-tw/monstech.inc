import fs from "fs";
import { createRequire } from "module";

const require = createRequire(import.meta.url);
const crawler = require("books-com-tw-crawler");

const missingPath = "imports/knotes-publication-metadata-missing.json";
const outputPath = "imports/books-com-tw-publication-proposals.json";
const safePath = "imports/books-com-tw-publication-safe.json";
const unsafePath = "imports/books-com-tw-publication-unsafe.json";
const unresolvedPath = "imports/books-com-tw-publication-unresolved.json";

const limit = Number(process.env.LIMIT || 500);
const delayMs = Number(process.env.DELAY_MS || 1800);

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

function titleScore(targetTitle, candidateTitle) {
  const target = normalizeText(targetTitle);
  const candidate = normalizeText(candidateTitle);

  if (!target || !candidate) return 0;
  if (candidate === target) return 1;
  if (candidate.includes(target)) return 0.85;
  if (target.includes(candidate)) return 0.65;

  return 0;
}

function authorScore(targetAuthor, candidateAuthor) {
  const target = normalizeText(targetAuthor);
  const candidate = normalizeText(candidateAuthor);

  if (!target || !candidate) return 0;
  if (candidate === target) return 1;
  if (candidate.includes(target) || target.includes(candidate)) return 0.8;

  return 0;
}

function isGenericShortTitle(title) {
  return normalizeText(title).length <= 4;
}

async function searchWithFallback(item) {
  const queries = [];

  if (hasValue(item.title) && hasValue(item.author)) {
    queries.push(`${item.title} ${item.author}`);
  }

  if (hasValue(item.title)) {
    queries.push(item.title);
  }

  const all = [];

  for (const query of queries) {
    try {
      const results = await crawler(query);

      if (Array.isArray(results)) {
        for (const r of results.slice(0, 8)) {
          all.push({
            query,
            title: r.title || "",
            author: r.author || "",
            publisher: r.publisher || "",
            published: toYearMonth(r.publicationDate || r.published || ""),
            url: r.url || ""
          });
        }
      }
    } catch {}

    await sleep(300);
  }

  return all;
}

function pickBestMatch(item, results) {
  if (!Array.isArray(results) || results.length === 0) return null;

  const scored = results.map(r => {
    const tScore = titleScore(item.title, r.title);
    const aScore = authorScore(item.author, r.author);

    const score =
      tScore * 0.75 +
      aScore * 0.2 +
      (hasValue(r.publisher) ? 0.025 : 0) +
      (hasValue(r.published) ? 0.025 : 0);

    return {
      ...r,
      titleMatchScore: Number(tScore.toFixed(2)),
      authorMatchScore: Number(aScore.toFixed(2)),
      localMatchScore: Number(score.toFixed(2))
    };
  }).sort((a, b) => b.localMatchScore - a.localMatchScore);

  const best = scored[0];
  if (!best) return null;

  const titleStrong = best.titleMatchScore >= 0.85;
  const authorStrong = best.authorMatchScore >= 0.8;
  const hasPublicationInfo = hasValue(best.publisher) && hasValue(best.published);

  const safeToAutoApply =
    hasPublicationInfo &&
    titleStrong &&
    (
      authorStrong ||
      (!isGenericShortTitle(item.title) && best.titleMatchScore === 1)
    );

  return {
    id: item.id,
    title: item.title,
    author: item.author,
    status: item.status,
    originalPublisher: item.publisher || null,
    originalPublished: item.published || null,
    proposedPublisher: best.publisher || null,
    proposedPublished: best.published || null,
    matchedTitle: best.title || null,
    matchedAuthor: best.author || null,
    queryUsed: best.query || null,
    url: best.url || null,
    titleMatchScore: best.titleMatchScore,
    authorMatchScore: best.authorMatchScore,
    localMatchScore: best.localMatchScore,
    safeToAutoApply,
    topCandidates: scored.slice(0, 5)
  };
}

if (!fs.existsSync(missingPath)) {
  console.error(`找不到缺漏清單：${missingPath}`);
  process.exit(1);
}

const missing = JSON.parse(fs.readFileSync(missingPath, "utf8"));

const proposals = [];
const unresolved = [];

for (let i = 0; i < Math.min(limit, missing.length); i++) {
  const item = missing[i];

  console.log(`[${i + 1}/${Math.min(limit, missing.length)}] 查詢：${item.title} / ${item.author || "作者缺"}`);

  const results = await searchWithFallback(item);
  const best = pickBestMatch(item, results);

  if (!best) {
    console.log("  - 找不到結果");
    unresolved.push({ ...item, reason: "no_result" });
    await sleep(delayMs);
    continue;
  }

  proposals.push(best);

  console.log(
    `  - ${best.safeToAutoApply ? "SAFE" : "UNSAFE"}：${best.proposedPublisher || "出版社缺"} / ${best.proposedPublished || "年月缺"} / title=${best.titleMatchScore} author=${best.authorMatchScore} / ${best.matchedTitle}`
  );

  await sleep(delayMs);
}

const safe = proposals.filter(x => x.safeToAutoApply);
const unsafe = proposals.filter(x => !x.safeToAutoApply);

fs.writeFileSync(outputPath, JSON.stringify(proposals, null, 2), "utf8");
fs.writeFileSync(safePath, JSON.stringify(safe, null, 2), "utf8");
fs.writeFileSync(unsafePath, JSON.stringify(unsafe, null, 2), "utf8");
fs.writeFileSync(unresolvedPath, JSON.stringify(unresolved, null, 2), "utf8");

console.log("");
console.log("=== 補洞候選結果 ===");
console.table({
  checked: Math.min(limit, missing.length),
  proposals: proposals.length,
  safeToAutoApply: safe.length,
  unsafe: unsafe.length,
  unresolved: unresolved.length
});

console.log("");
console.log("安全候選前 50 筆：");
console.table(safe.slice(0, 50).map(x => ({
  title: x.title,
  author: x.author,
  proposedPublisher: x.proposedPublisher,
  proposedPublished: x.proposedPublished,
  matchedTitle: x.matchedTitle,
  matchedAuthor: x.matchedAuthor,
  titleScore: x.titleMatchScore,
  authorScore: x.authorMatchScore
})));

console.log("");
console.log("不安全候選前 30 筆：");
console.table(unsafe.slice(0, 30).map(x => ({
  title: x.title,
  author: x.author,
  proposedPublisher: x.proposedPublisher,
  proposedPublished: x.proposedPublished,
  matchedTitle: x.matchedTitle,
  matchedAuthor: x.matchedAuthor,
  titleScore: x.titleMatchScore,
  authorScore: x.authorMatchScore
})));

console.log("");
console.log(`候選輸出：${outputPath}`);
console.log(`安全輸出：${safePath}`);
console.log(`不安全輸出：${unsafePath}`);
console.log(`未解決輸出：${unresolvedPath}`);
