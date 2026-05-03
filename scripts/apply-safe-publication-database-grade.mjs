import fs from "fs";
import path from "path";

const dir = "imports/knotes-publication-metadata";
const metadataPath = path.join(dir, "metadata.json");
const safePath = "imports/publication-db-grade-safe.json";

function hasValue(value) {
  return value !== undefined && value !== null && String(value).trim() !== "";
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

if (!fs.existsSync(metadataPath)) {
  console.error(`找不到 ${metadataPath}`);
  process.exit(1);
}

if (!fs.existsSync(safePath)) {
  console.error(`找不到 ${safePath}`);
  process.exit(1);
}

const metadata = JSON.parse(fs.readFileSync(metadataPath, "utf8"));
const safe = JSON.parse(fs.readFileSync(safePath, "utf8"));

let created = 0;
let updated = 0;
let skipped = 0;

for (const p of safe) {
  if (!hasValue(p.id)) {
    skipped++;
    continue;
  }

  if (!metadata[p.id]) {
    metadata[p.id] = {
      title: p.title || "",
      author: p.author || "",
      publisher: "",
      published: "",
      isbn: "",
      metadataSource: "",
      metadataConfidence: 0,
      metadataUrl: ""
    };
    created++;
  }

  const item = metadata[p.id];
  let changed = false;

  if (!hasValue(item.publisher) && hasValue(p.proposedPublisher)) {
    item.publisher = p.proposedPublisher;
    changed = true;
  }

  if (!hasValue(item.published) && hasValue(p.proposedPublished)) {
    item.published = toYearMonth(p.proposedPublished);
    changed = true;
  }

  if (!hasValue(item.isbn) && hasValue(p.proposedIsbn)) {
    item.isbn = p.proposedIsbn;
    changed = true;
  }

  if (changed) {
    item.metadataSource = `database-grade:${p.source}`;
    item.metadataConfidence = p.localMatchScore;
    item.metadataUrl = p.url || "";
    item.metadataUpdatedAt = new Date().toISOString();
    updated++;
  } else {
    skipped++;
  }
}

fs.writeFileSync(metadataPath, JSON.stringify(metadata, null, 2), "utf8");

console.log("=== apply safe database-grade metadata ===");
console.table({
  safe: safe.length,
  created,
  updated,
  skipped
});
