import fs from "fs";
import path from "path";
import { createRequire } from "module";

const require = createRequire(import.meta.url);
const crawler = require("books-com-tw-crawler");

const metadataDir = "imports/knotes-publication-metadata";
const missingPath = "imports/knotes-publication-metadata-missing.json";

const delayMs = Number(process.env.DELAY_MS || 1800);
const limit = Number(process.env.LIMIT || 9999);
const dryRun = process.env.DRY_RUN === "1";

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function normalizeText(value = "") {
  return String(value)
    .toLowerCase()
    .replace(/[：:－—–\-《》〈〉「」『』【】\[\]（）()，,。.!！?？\s]/g, "")
    .trim();
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

function pickBestMatch(title, results) {
  if (!Array.isArray(results) || results.length === 0) return null;

  const target = normalizeText(title);

  const exact = results.find(item => normalizeText(item.title) === target);
  if (exact) return exact;

  const contains = results.find(item => {
    const candidate = normalizeText(item.title);
    return candidate.includes(target) || target.includes(candidate);
  });
  if (contains) return contains;

  return results[0];
}

if (!fs.existsSync(missingPath)) {
  console.error(`找不到缺漏清單：${missingPath}`);
  console.error("請先執行 node scripts/report-knotes-publication-progress.mjs");
  process.exit(1);
}

const missing = readJson(missingPath);
const unresolved = [];
let checked = 0;
let updated = 0;

for (const item of missing) {
  if (checked >= limit) break;

  const filePath = path.join(metadataDir, item.file);
  if (!fs.existsSync(filePath)) {
    unresolved.push({ ...item, reason: "metadata_file_not_found" });
    continue;
  }

  const data = readJson(filePath);
  const title = item.title;
  checked++;

  console.log(`[${checked}/${Math.min(limit, missing.length)}] 查詢：${title}`);

  try {
    const results = await crawler(title);
    const best = pickBestMatch(title, results);

    if (!best) {
      console.log("  - 找不到博客來結果");
      unresolved.push({ ...item, reason: "no_result" });
      await sleep(delayMs);
      continue;
    }

    let changed = false;

    if (item.missingPublisher && best.publisher) {
      data.publisher = best.publisher;
      changed = true;
    }

    if (item.missingPublicationDate && best.publicationDate) {
      data.publicationDate = best.publicationDate;
      changed = true;
    }

    data.publicationMetadataSource = {
      source: "books-com-tw-crawler",
      matchedTitle: best.title || null,
      url: best.url || null,
      updatedAt: new Date().toISOString()
    };

    if (changed) {
      updated++;
      console.log(`  - 補到：${best.publisher || "出版社缺"} / ${best.publicationDate || "出版日缺"}`);

      if (!dryRun) {
        fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf8");
      }
    } else {
      console.log("  - 有結果，但沒有出版社或出版日期");
      unresolved.push({ ...item, reason: "result_without_publication_info", matchedTitle: best.title || null, url: best.url || null });
    }
  } catch (error) {
    console.log(`  - 錯誤：${error.message}`);
    unresolved.push({ ...item, reason: error.message });
  }

  await sleep(delayMs);
}

fs.writeFileSync(
  "imports/books-com-tw-unresolved.json",
  JSON.stringify(unresolved, null, 2),
  "utf8"
);

console.log("");
console.log("=== Books.com.tw 補洞結果 ===");
console.table({
  checked,
  updated,
  unresolved: unresolved.length,
  dryRun
});
console.log("未補到清單：imports/books-com-tw-unresolved.json");
