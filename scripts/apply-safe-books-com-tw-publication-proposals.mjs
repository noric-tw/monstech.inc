import fs from "fs";
import path from "path";

const dir = "imports/knotes-publication-metadata";
const proposalsPath = "imports/books-com-tw-publication-safe.json";
const metadataPath = path.join(dir, "metadata.json");

function hasValue(value) {
  return value !== undefined && value !== null && String(value).trim() !== "";
}

function toYearMonth(value) {
  if (!hasValue(value)) return "";

  const text = String(value).trim();

  // 2024-04-01 -> 2024-04
  const ym = text.match(/^(\d{4})[-/年.](\d{1,2})/);
  if (ym) {
    return `${ym[1]}-${String(ym[2]).padStart(2, "0")}`;
  }

  // 2024 -> 2024
  const y = text.match(/^(\d{4})$/);
  if (y) return y[1];

  return text;
}

if (!fs.existsSync(proposalsPath)) {
  console.error(`找不到安全候選：${proposalsPath}`);
  process.exit(1);
}

if (!fs.existsSync(metadataPath)) {
  console.error(`找不到 metadata：${metadataPath}`);
  process.exit(1);
}

const safe = JSON.parse(fs.readFileSync(proposalsPath, "utf8"));
const metadata = JSON.parse(fs.readFileSync(metadataPath, "utf8"));
const metadataEntries = Object.entries(metadata);

let updated = 0;
let skipped = 0;
let notFound = 0;

for (const proposal of safe) {
  let key = proposal.id && metadata[proposal.id] ? proposal.id : null;

  if (!key) {
    const found = metadataEntries.find(([_, item]) => {
      return item.title === proposal.title && (!proposal.author || item.author === proposal.author);
    });
    if (found) key = found[0];
  }

  if (!key) {
    notFound++;
    continue;
  }

  const item = metadata[key];
  let changed = false;

  if (!hasValue(item.publisher) && hasValue(proposal.proposedPublisher)) {
    item.publisher = proposal.proposedPublisher;
    changed = true;
  }

  if (!hasValue(item.published) && hasValue(proposal.proposedPublished)) {
    item.published = toYearMonth(proposal.proposedPublished);
    changed = true;
  }

  if (changed) {
    item.metadataSource = item.metadataSource || "books-com-tw-crawler";
    item.metadataUrl = item.metadataUrl || proposal.url || "";
    item.metadataConfidence = Math.max(
      Number(item.metadataConfidence || 0),
      Number(proposal.localMatchScore || 0)
    );
    item.metadataUpdatedAt = new Date().toISOString();
    updated++;
  } else {
    skipped++;
  }
}

fs.writeFileSync(metadataPath, JSON.stringify(metadata, null, 2), "utf8");

console.log("=== apply safe proposals ===");
console.table({
  safe: safe.length,
  updated,
  skipped,
  notFound
});
