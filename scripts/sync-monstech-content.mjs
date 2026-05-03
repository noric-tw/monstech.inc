import { access, mkdir, readFile, readdir, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.join(__dirname, "..");
const outputPath = path.join(projectRoot, "src", "data", "generated", "synced-content.json");
const editorialMappingPath = path.join(projectRoot, "src", "data", "editorial-mapping.json");
const appleMailExportPath = path.join(projectRoot, "imports", "apple-mail-export.json");
const gmailAppsScriptExportPath = path.join(projectRoot, "imports", "gmail-apps-script-export.json");

const SOURCES = {
  vocus: "https://vocus.cc/salon/monstech-inc",
  substack: "https://monstech.substack.com/feed",
  youtube: "https://www.youtube.com/feeds/videos.xml?channel_id=UC_BlzmotJ7GGPttEJUAx5oA",
};

const DEFAULT_EMAIL_SOURCE_RULES = [
  {
    id: "m-viewpoint",
    sourceLabel: "M觀點",
    author: "M觀點",
    tags: ["Email", "M觀點"],
    match: ["m觀點", "m 觀點", "m觀点", "m報", "《m報》"],
    includeTitlePatterns: ["《m報》", "m報", "m觀點"],
    excludeMatch: [" liked m觀點", "email from substack", "substack", "commented on", "restacked"],
  },
  {
    id: "man-report",
    sourceLabel: "曼報",
    author: "曼報",
    tags: ["Email", "曼報"],
    match: ["曼報", "man報", "man report"],
    excludeMatch: ["email from substack", "commented on", "restacked"],
  },
];

const USER_AGENT = "MonstechContentSync/1.0 (+https://monstech.inc)";

let TAXONOMY_OVERRIDES = [];

async function main() {
  await loadLocalEnv();
  TAXONOMY_OVERRIDES = await loadTaxonomyOverrides();

  const [vocusItems, substackItems, youtubeItems, emailResult] = await Promise.all([
    syncVocus(),
    syncSubstack(),
    syncYoutube(),
    syncEmailNewsletters(),
  ]);

  const classifiedItems = [...vocusItems, ...youtubeItems, ...substackItems, ...emailResult.items]
    .map((item) => classifyItem(item))
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));

  const items = linkRelatedItems(classifiedItems);

  const payload = {
    generatedAt: new Date().toISOString(),
    sources: {
      ...SOURCES,
      email: emailResult.paths,
    },
    items,
  };

  await mkdir(path.dirname(outputPath), { recursive: true });
  await writeFile(outputPath, `${JSON.stringify(payload, null, 2)}\n`, "utf8");

  console.log(`Synced ${items.length} items to ${outputPath}`);
  if (emailResult.paths.length > 0) {
    console.log(`Imported ${emailResult.items.length} email items from ${emailResult.paths.length} configured path(s).`);
  }
}

async function loadLocalEnv() {
  for (const fileName of [".env.local", ".env"]) {
    const envPath = path.join(projectRoot, fileName);

    try {
      const raw = await readFile(envPath, "utf8");
      for (const line of raw.split(/\r?\n/)) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith("#")) continue;
        const separatorIndex = trimmed.indexOf("=");
        if (separatorIndex === -1) continue;

        const key = trimmed.slice(0, separatorIndex).trim();
        let value = trimmed.slice(separatorIndex + 1).trim();

        if (
          (value.startsWith('"') && value.endsWith('"')) ||
          (value.startsWith("'") && value.endsWith("'"))
        ) {
          value = value.slice(1, -1);
        }

        if (!(key in process.env)) {
          process.env[key] = value;
        }
      }
    } catch (error) {
      if (error.code !== "ENOENT") {
        console.warn(`Failed to load ${fileName}: ${error.message}`);
      }
    }
  }
}

async function loadTaxonomyOverrides() {
  try {
    const raw = await readFile(editorialMappingPath, "utf8");
    const mapping = JSON.parse(raw);
    return mapping.taxonomyOverrides ?? [];
  } catch (error) {
    console.warn(`Failed to load editorial mapping: ${error.message}`);
    return [];
  }
}

async function syncVocus() {
  const html = await fetchText(SOURCES.vocus);
  const urls = [...new Set([...html.matchAll(/"url":"(https:\/\/vocus\.cc\/(?:article|post)\/[^"]+)"/g)].map((match) => match[1]))].slice(0, 12);

  const pages = await Promise.all(
    urls.map(async (url) => {
      try {
        const articleHtml = await fetchText(url);
        const title = decodeHtml(extractMeta(articleHtml, "og:title") ?? extractMeta(articleHtml, "title") ?? "Untitled");
        const summary = decodeHtml(
          extractMeta(articleHtml, "description") ?? extractMeta(articleHtml, "og:description") ?? "Vocus article",
        );
        const thumbnail = decodeHtml(extractMeta(articleHtml, "og:image") ?? "");
        const publishedAt =
          extractMeta(articleHtml, "article:published_time") ?? extractMeta(articleHtml, "pubdate") ?? new Date().toISOString();
        const keywords = decodeHtml(extractMeta(articleHtml, "keywords") ?? "")
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean)
          .slice(0, 5);

        return {
          id: `vocus-${Buffer.from(url).toString("base64").slice(0, 12)}`,
          platform: "vocus",
          title: cleanTitle(title),
          summary: summary.slice(0, 180),
          url,
          publishedAt,
          author: "王政皓｜怪獸科技公司",
          thumbnail: thumbnail || undefined,
          tags: keywords,
          contentType: url.includes("/post/") ? "post" : "article",
          sourceLabel: "Vocus",
        };
      } catch (error) {
        console.warn(`Failed to sync Vocus url: ${url}`, error.message);
        return null;
      }
    }),
  );

  return pages.filter(Boolean);
}

async function syncSubstack() {
  const xml = await fetchText(SOURCES.substack);
  const items = extractBlocks(xml, "item").slice(0, 12);

  return items.map((block, index) => {
    const title = decodeHtml(extractTag(block, "title") ?? "Untitled");
    const summary = stripHtml(decodeHtml(extractTag(block, "description") ?? extractTag(block, "content:encoded") ?? ""));
    const url = decodeHtml(extractTag(block, "link") ?? "");
    const publishedAt = new Date(extractTag(block, "pubDate") ?? Date.now()).toISOString();
    const enclosure = extractSelfClosingAttr(block, "enclosure", "url");
    const contentType = enclosure?.endsWith(".mp3") ? "podcast" : "newsletter";

    return {
      id: `substack-${index}-${Buffer.from(url).toString("base64").slice(0, 10)}`,
      platform: "substack",
      title: cleanTitle(title),
      summary: summary.slice(0, 180),
      url,
      publishedAt,
      author: "王政皓｜怪獸科技公司",
      thumbnail: contentType === "newsletter" ? enclosure : undefined,
      tags: ["Substack", "Newsletter"],
      contentType,
      sourceLabel: "Substack",
    };
  });
}

async function syncYoutube() {
  const xml = await fetchText(SOURCES.youtube);
  const entries = extractBlocks(xml, "entry").slice(0, 15);

  return entries.map((block, index) => {
    const title = decodeHtml(extractTag(block, "title") ?? "Untitled");
    const url = extractSelfClosingAttr(block, "link", "href") ?? "";
    const publishedAt = extractTag(block, "published") ?? new Date().toISOString();
    const summary = decodeHtml(extractTag(block, "media:description") ?? "").replace(/\s+/g, " ").trim();
    const thumbnail = extractSelfClosingAttr(block, "media:thumbnail", "url");

    return {
      id: `youtube-${index}-${extractTag(block, "yt:videoId") ?? index}`,
      platform: "youtube",
      title: cleanTitle(title),
      summary: summary.slice(0, 180),
      url,
      publishedAt,
      author: "怪獸科技公司🤖",
      thumbnail,
      tags: ["YouTube", url.includes("/shorts/") ? "Shorts" : "Video"],
      contentType: "video",
      sourceLabel: "YouTube",
    };
  });
}

async function syncEmailNewsletters() {
  const configuredPaths = dedupe([
    ...parseEnvList(process.env.EMAIL_EXPORT_PATHS),
    ...parseEnvList(process.env.APPLE_MAIL_PATHS),
    ...await detectDefaultEmailSources(),
  ]);
  const configuredUrls = dedupe(parseEnvList(process.env.EMAIL_EXPORT_URLS));
  if (configuredPaths.length === 0 && configuredUrls.length === 0) {
    return {
      items: [],
      paths: [],
    };
  }

  const sourceRules = await loadEmailSourceRules();
  const discoveredFiles = await collectEmailFiles(configuredPaths);
  const rawMessages = [];

  for (const url of configuredUrls) {
    try {
      const remoteMessages = await fetchEmailExportUrl(url);
      rawMessages.push(...remoteMessages);
    } catch (error) {
      console.warn(`Failed to fetch email export url: ${url}`, error.message);
    }
  }

  for (const filePath of discoveredFiles) {
    try {
      const fileMessages = await parseEmailFile(filePath);
      rawMessages.push(...fileMessages);
    } catch (error) {
      console.warn(`Failed to parse email export: ${filePath}`, error.message);
    }
  }

  const items = rawMessages
    .map((message, index) => createEmailContentItem(message, index, sourceRules))
    .filter(Boolean)
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));

  return {
    items,
    paths: [...configuredPaths.map((value) => resolveProjectPath(value)), ...configuredUrls],
  };
}

async function detectDefaultEmailSources() {
  const detected = [];

  try {
    await access(appleMailExportPath);
    detected.push(appleMailExportPath);
  } catch {
    // No auto-export file yet.
  }

  try {
    await access(gmailAppsScriptExportPath);
    detected.push(gmailAppsScriptExportPath);
  } catch {
    // No Gmail Apps Script export file yet.
  }

  return detected;
}

async function fetchEmailExportUrl(url) {
  const response = await fetch(url, {
    headers: {
      accept: "application/json,text/plain;q=0.9,*/*;q=0.8",
      "user-agent": USER_AGENT,
    },
  });

  if (!response.ok) {
    throw new Error(`${response.status} ${response.statusText}`);
  }

  const contentType = response.headers.get("content-type") ?? "";
  const raw = await response.text();

  if (contentType.includes("application/json") || raw.trim().startsWith("{") || raw.trim().startsWith("[")) {
    return parseEmailJson(raw);
  }

  throw new Error("Remote export did not return JSON");
}

async function loadEmailSourceRules() {
  const rulesPath = process.env.EMAIL_SOURCE_RULES_PATH;
  if (!rulesPath) return DEFAULT_EMAIL_SOURCE_RULES;

  try {
    const raw = await readFile(resolveProjectPath(rulesPath), "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_EMAIL_SOURCE_RULES;
  } catch (error) {
    console.warn(`Failed to load email source rules: ${error.message}`);
    return DEFAULT_EMAIL_SOURCE_RULES;
  }
}

async function collectEmailFiles(entries) {
  const discovered = [];

  for (const entry of entries) {
    const resolved = resolveProjectPath(entry);
    await walkEmailPath(resolved, discovered);
  }

  return [...new Set(discovered)];
}

async function walkEmailPath(targetPath, discovered) {
  try {
    await access(targetPath);
    const stats = await stat(targetPath);

    if (stats.isDirectory()) {
      if (/\.mbox$/i.test(targetPath)) {
        discovered.push(targetPath);
        return;
      }

      const children = await readdir(targetPath, { withFileTypes: true });
      for (const child of children) {
        await walkEmailPath(path.join(targetPath, child.name), discovered);
      }
      return;
    }

    if (/\.(mbox|emlx|json)$/i.test(targetPath)) {
      discovered.push(targetPath);
    }
  } catch (error) {
    console.warn(`Skipping missing email path: ${targetPath}`, error.message);
  }
}

async function parseEmailFile(filePath) {
  if (filePath.endsWith(".emlx")) {
    return parseEmlxFile(filePath);
  }

  if (filePath.endsWith(".mbox")) {
    const stats = await stat(filePath);
    if (stats.isDirectory()) {
      return parseAppleMailboxBundle(filePath);
    }
  }

  const raw = await readFile(filePath, "utf8");

  if (filePath.endsWith(".json")) {
    return parseEmailJson(raw);
  }

  if (filePath.endsWith(".mbox")) {
    return parseMbox(raw);
  }

  return [];
}

async function parseAppleMailboxBundle(mailboxPath) {
  const messagesDir = path.join(mailboxPath, "Messages");
  const emlxFiles = [];

  await walkAppleMessages(messagesDir, emlxFiles);

  const results = [];
  for (const filePath of emlxFiles) {
    try {
      const parsed = await parseEmlxFile(filePath);
      results.push(...parsed);
    } catch (error) {
      console.warn(`Failed to parse Apple Mail message: ${filePath}`, error.message);
    }
  }

  return results;
}

async function walkAppleMessages(targetPath, results) {
  try {
    const stats = await stat(targetPath);
    if (stats.isDirectory()) {
      const entries = await readdir(targetPath, { withFileTypes: true });
      for (const entry of entries) {
        await walkAppleMessages(path.join(targetPath, entry.name), results);
      }
      return;
    }

    if (targetPath.endsWith(".emlx")) {
      results.push(targetPath);
    }
  } catch (error) {
    if (error.code !== "ENOENT") {
      console.warn(`Failed to walk Apple Mail messages: ${targetPath}`, error.message);
    }
  }
}

async function parseEmlxFile(filePath) {
  const raw = await readFile(filePath, "utf8");
  const firstLineBreak = raw.indexOf("\n");
  if (firstLineBreak === -1) return [];

  const byteLength = Number.parseInt(raw.slice(0, firstLineBreak).trim(), 10);
  if (!Number.isFinite(byteLength) || byteLength <= 0) return [];

  const payload = raw.slice(firstLineBreak + 1, firstLineBreak + 1 + byteLength);
  if (!payload.trim()) return [];

  const parsed = parseMboxMessage(payload);
  return parsed ? [parsed] : [];
}

function parseEmailJson(raw) {
  const parsed = JSON.parse(raw);
  const messages = Array.isArray(parsed)
    ? parsed
    : Array.isArray(parsed.messages)
      ? parsed.messages
      : Array.isArray(parsed.items)
        ? parsed.items
        : [];

  return messages
    .map((item) => normalizeJsonMessage(item))
    .filter(Boolean);
}

function normalizeJsonMessage(item) {
  if (!item || typeof item !== "object") return null;

  const subject = firstString(item.subject, item.title);
  const from = firstString(item.from, item.sender, item.author);
  const publishedAt = normalizeDate(firstString(item.date, item.sentAt, item.publishedAt, item.createdAt));
  const html = firstString(item.html, item.bodyHtml, item.contentHtml);
  const text = firstString(item.text, item.bodyText, item.body, item.snippet, item.summary);
  const url = firstString(item.url, item.webViewLink, item.permalink);

  if (!subject || !from || !publishedAt) return null;

  return {
    subject,
    from,
    publishedAt,
    summary: summarizeEmailBody(html ? stripHtml(html) : text ?? ""),
    url,
  };
}

function parseMbox(raw) {
  const messages = raw
    .split(/\n(?=From )/g)
    .map((chunk) => chunk.trim())
    .filter(Boolean);

  return messages
    .map((chunk) => parseMboxMessage(chunk))
    .filter(Boolean);
}

function parseMboxMessage(chunk) {
  const normalized = chunk.startsWith("From ") ? chunk.replace(/^From .*\n/, "") : chunk;
  const splitIndex = normalized.search(/\r?\n\r?\n/);
  if (splitIndex === -1) return null;

  const rawHeaders = normalized.slice(0, splitIndex);
  const rawBody = normalized.slice(splitIndex).replace(/^\r?\n\r?\n/, "");
  const headers = parseEmailHeaders(rawHeaders);

  const subject = decodeMimeHeader(headers.subject ?? "");
  const from = decodeMimeHeader(headers.from ?? headers.sender ?? "");
  const publishedAt = normalizeDate(headers.date);
  if (!subject || !from || !publishedAt) return null;

  const body = extractEmailBody(rawBody, headers["content-type"], headers["content-transfer-encoding"]);
  const bodyText = summarizeEmailBody(body);

  return {
    subject,
    from,
    publishedAt,
    summary: bodyText,
    url: extractFirstUrl(body),
  };
}

function parseEmailHeaders(rawHeaders) {
  const lines = rawHeaders.split(/\r?\n/);
  const headers = {};
  let currentKey = null;

  for (const line of lines) {
    if (/^\s/.test(line) && currentKey) {
      headers[currentKey] += ` ${line.trim()}`;
      continue;
    }

    const separatorIndex = line.indexOf(":");
    if (separatorIndex === -1) continue;

    currentKey = line.slice(0, separatorIndex).trim().toLowerCase();
    headers[currentKey] = line.slice(separatorIndex + 1).trim();
  }

  return headers;
}

function extractEmailBody(rawBody, contentTypeHeader = "", transferEncodingHeader = "") {
  const contentType = contentTypeHeader.toLowerCase();
  const transferEncoding = transferEncodingHeader.toLowerCase();

  if (contentType.includes("multipart/")) {
    const boundaryMatch = contentTypeHeader.match(/boundary="?([^";]+)"?/i);
    if (boundaryMatch) {
      const boundary = boundaryMatch[1];
      const parts = rawBody.split(new RegExp(`--${escapeRegExp(boundary)}(?:--)?\\r?\\n`, "g")).filter(Boolean);

      for (const part of parts) {
        const splitIndex = part.search(/\r?\n\r?\n/);
        if (splitIndex === -1) continue;

        const partHeaders = parseEmailHeaders(part.slice(0, splitIndex));
        const partBody = part.slice(splitIndex).replace(/^\r?\n\r?\n/, "");
        const nestedBody = extractEmailBody(
          partBody,
          partHeaders["content-type"] ?? "",
          partHeaders["content-transfer-encoding"] ?? "",
        );

        if (nestedBody) {
          const preferredType = (partHeaders["content-type"] ?? "").toLowerCase();
          if (preferredType.includes("text/plain") || preferredType.includes("text/html")) {
            return nestedBody;
          }
        }
      }
    }
  }

  const decoded = decodeTransferEncodedBody(rawBody, transferEncoding);
  return contentType.includes("text/html") ? stripHtml(decoded) : decoded;
}

function decodeTransferEncodedBody(rawBody, transferEncoding) {
  const trimmed = rawBody.trim();
  if (!trimmed) return "";

  if (transferEncoding.includes("base64")) {
    try {
      return Buffer.from(trimmed.replace(/\s+/g, ""), "base64").toString("utf8");
    } catch {
      return trimmed;
    }
  }

  if (transferEncoding.includes("quoted-printable")) {
    return decodeQuotedPrintable(trimmed);
  }

  return trimmed;
}

function createEmailContentItem(message, index, sourceRules) {
  const haystack = `${message.subject} ${message.from} ${message.summary}`.toLowerCase();
  const matchedRule = sourceRules.find((rule) =>
    (rule.match ?? []).some((keyword) => haystack.includes(String(keyword).toLowerCase())),
  );

  if (!matchedRule) return null;
  if (!matchesEmailRule(message, matchedRule)) return null;

  const sourceId = matchedRule.id ?? slugify(matchedRule.sourceLabel ?? matchedRule.author ?? "email");
  const safeUrl = message.url && /^https?:\/\//.test(message.url) ? message.url : undefined;

  return {
    id: `email-${sourceId}-${index}-${Buffer.from(`${message.subject}-${message.publishedAt}`).toString("base64").slice(0, 10)}`,
    platform: "email",
    title: cleanTitle(message.subject),
    summary: message.summary.slice(0, 180),
    url: safeUrl ?? `mailto:${extractMailboxAddress(message.from) || "newsletter@example.com"}`,
    publishedAt: message.publishedAt,
    author: matchedRule.author ?? cleanMailboxLabel(message.from),
    tags: dedupe([...(matchedRule.tags ?? []), "Inbox Archive"]),
    contentType: "email",
    sourceLabel: matchedRule.sourceLabel ?? cleanMailboxLabel(message.from),
  };
}

function matchesEmailRule(message, rule) {
  const haystack = `${message.subject} ${message.from} ${message.summary}`.toLowerCase();
  const normalizedTitle = String(message.subject ?? "").toLowerCase();

  if ((rule.excludeMatch ?? []).some((keyword) => haystack.includes(String(keyword).toLowerCase()))) {
    return false;
  }

  if (Array.isArray(rule.includeTitlePatterns) && rule.includeTitlePatterns.length > 0) {
    const hasIncludedTitle = rule.includeTitlePatterns.some((keyword) =>
      normalizedTitle.includes(String(keyword).toLowerCase()),
    );

    if (!hasIncludedTitle) {
      return false;
    }
  }

  return true;
}

function extractMailboxAddress(value) {
  const match = value.match(/<([^>]+)>/);
  return match?.[1] ?? null;
}

function cleanMailboxLabel(value) {
  return value.replace(/<[^>]+>/g, "").replace(/"/g, "").trim();
}

function normalizeDate(value) {
  if (!value) return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toISOString();
}

function summarizeEmailBody(value) {
  return stripHtml(decodeMimeHeader(value))
    .replace(/\s+/g, " ")
    .replace(/https?:\/\/\S+/g, "")
    .trim()
    .slice(0, 220);
}

function extractFirstUrl(value) {
  const match = value.match(/https?:\/\/[^\s<>"')]+/i);
  return match?.[0] ?? null;
}

function decodeQuotedPrintable(value) {
  return value
    .replace(/=\r?\n/g, "")
    .replace(/=([A-F0-9]{2})/gi, (_, hex) => String.fromCharCode(Number.parseInt(hex, 16)));
}

function decodeMimeHeader(value) {
  return decodeHtml(
    value.replace(/=\?([^?]+)\?([BQ])\?([^?]+)\?=/gi, (_, charset, encoding, encodedText) => {
      const normalizedCharset = String(charset).toLowerCase();
      const safeText = String(encodedText);

      try {
        if (String(encoding).toUpperCase() === "B") {
          return Buffer.from(safeText, "base64").toString(normalizedCharset.includes("utf") ? "utf8" : "latin1");
        }

        const qp = safeText.replace(/_/g, " ");
        return decodeQuotedPrintable(qp);
      } catch {
        return safeText;
      }
    }),
  );
}

function parseEnvList(value) {
  return String(value ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function resolveProjectPath(inputPath) {
  return path.isAbsolute(inputPath) ? inputPath : path.join(projectRoot, inputPath);
}

function firstString(...values) {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) {
      return value.trim();
    }
  }

  return null;
}

const TOPIC_RULES = [
  {
    topic: "Semiconductors, Supply Chains & National Competition",
    seriesHint: "Supply Chain Signal",
    keywords: ["半導體", "晶片", "cowos", "封裝", "台積電", "tsmc", "gpu", "hbm", "cpo", "矽光子", "asml", "arm", "eda", "供應鏈", "資料中心", "量產"],
  },
  {
    topic: "AI & Model Wars",
    seriesHint: "AI Power Index",
    keywords: ["anthropic", "claude", "openai", "karpathy", "gemini", "模型", "ai", "人工智慧", "rag", "llm", "notebooklm"],
  },
  {
    topic: "Big Tech & Platform Power",
    seriesHint: "Empire of Platforms",
    keywords: ["google", "蘋果", "apple", "平台", "演算法", "社群", "入口", "搜尋", "app store", "廣告"],
  },
  {
    topic: "Business Models & Company Strategy",
    seriesHint: "Empire of Platforms",
    keywords: ["商業", "策略", "基金", "資本", "投資", "護城河", "公司", "vision fund", "願景基金", "軟銀"],
  },
  {
    topic: "Career, Management & Rules of Work",
    seriesHint: "Work Operating System",
    keywords: ["職涯", "工作", "管理", "判斷", "知識工作者", "學習", "能力"],
  },
  {
    topic: "Books, Culture & Cross-Disciplinary Analysis",
    seriesHint: "Pattern Library",
    keywords: ["書", "迷因", "咒術迴戰", "芙莉蓮", "文化", "人文", "閱讀", "故事"],
  },
];

const ENTITY_RULES = {
  companies: [
    ["OpenAI", ["openai"]],
    ["Anthropic", ["anthropic", "claude"]],
    ["Google", ["google", "gemini"]],
    ["NVIDIA", ["輝達", "nvidia"]],
    ["Broadcom", ["博通", "broadcom"]],
    ["TSMC", ["台積電", "tsmc"]],
    ["ARM", ["arm"]],
    ["ASML", ["asml"]],
    ["Apple", ["蘋果", "apple"]],
    ["SoftBank", ["軟銀", "softbank"]],
    ["Samsung", ["三星", "samsung"]],
  ],
  people: [
    ["孫正義", ["孫正義"]],
    ["Andrej Karpathy", ["karpathy"]],
    ["簡立峰", ["簡立峰"]],
    ["Sam Altman", ["sam altman"]],
    ["Jensen Huang", ["黃仁勳", "jensen"]],
  ],
  countries: [
    ["Taiwan", ["台灣", "taiwan"]],
    ["United States", ["美國", "united states"]],
    ["China", ["中國", "china"]],
    ["United Arab Emirates", ["阿聯", "阿拉伯聯合大公國", "uae"]],
    ["South Korea", ["韓國", "korea"]],
    ["Israel", ["以色列", "israel"]],
    ["Singapore", ["新加坡", "singapore"]],
    ["Estonia", ["愛沙尼亞", "estonia"]],
    ["Qatar", ["卡達", "qatar"]],
  ],
  concepts: [
    ["Advanced Packaging", ["封裝", "先進封裝", "cowos", "chiplet"]],
    ["Compute Infrastructure", ["資料中心", "算力", "gpu", "電力"]],
    ["Platform Algorithm", ["演算法", "社群", "推薦", "入口"]],
    ["Geopolitics", ["地緣政治", "國家戰略", "矽盾"]],
    ["Knowledge Systems", ["知識庫", "rag", "notebooklm", "gemini notebook"]],
  ],
};

function classifyItem(item) {
  const haystack = `${item.title} ${item.summary} ${(item.tags ?? []).join(" ")}`.toLowerCase();
  const matchedTopic = TOPIC_RULES
    .map((rule) => ({
      ...rule,
      score: rule.keywords.reduce((sum, keyword) => sum + (haystack.includes(keyword.toLowerCase()) ? 1 : 0), 0),
    }))
    .sort((a, b) => b.score - a.score)[0];

  const primaryTopic = matchedTopic?.score ? matchedTopic.topic : "Business Models & Company Strategy";
  const seriesHint = matchedTopic?.score ? matchedTopic.seriesHint : "Monstech Dispatch";
  const secondaryTopics = TOPIC_RULES.filter(
    (rule) => rule.topic !== primaryTopic && rule.keywords.some((keyword) => haystack.includes(keyword.toLowerCase())),
  )
    .map((rule) => rule.topic)
    .slice(0, 2);

  const companies = classifyEntities(haystack, ENTITY_RULES.companies);
  const people = classifyEntities(haystack, ENTITY_RULES.people);
  const countries = classifyEntities(haystack, ENTITY_RULES.countries);
  const concepts = classifyEntities(haystack, ENTITY_RULES.concepts);

  const overridden = applyTaxonomyOverrides({
    primaryTopic,
    seriesHint,
    secondaryTopics,
    companies,
    people,
    countries,
    concepts,
  }, haystack);

  return {
    ...item,
    canonicalSlug: slugify(item.title),
    seriesHint: overridden.seriesHint,
    relatedIds: [],
    taxonomy: {
      primaryTopic: overridden.primaryTopic,
      secondaryTopics: overridden.secondaryTopics,
      companies: overridden.companies,
      people: overridden.people,
      countries: overridden.countries,
      concepts: overridden.concepts,
    },
  };
}

function classifyEntities(haystack, pairs) {
  return pairs
    .filter(([, keywords]) => keywords.some((keyword) => haystack.includes(keyword.toLowerCase())))
    .map(([label]) => label)
    .slice(0, 6);
}

function applyTaxonomyOverrides(base, haystack) {
  const override = TAXONOMY_OVERRIDES.find((rule) => rule.match.some((keyword) => haystack.includes(keyword.toLowerCase())));
  if (!override) {
    return {
      ...base,
      countries: base.countries.filter((country) => country !== "Taiwan" || haystack.includes("台灣") || haystack.includes("taiwan")),
    };
  }

  return {
    primaryTopic: override.primaryTopic ?? base.primaryTopic,
    seriesHint: override.seriesHint ?? base.seriesHint,
    secondaryTopics: override.secondaryTopics ?? base.secondaryTopics,
    companies: dedupe([...base.companies, ...(override.companies ?? [])]),
    people: dedupe([...base.people, ...(override.people ?? [])]),
    countries: dedupe([...base.countries.filter((country) => country !== "Taiwan"), ...(override.countries ?? [])]),
    concepts: dedupe([...base.concepts, ...(override.concepts ?? [])]),
  };
}

function linkRelatedItems(items) {
  return items.map((item) => {
    const relatedIds = items
      .filter((candidate) => candidate.id !== item.id)
      .map((candidate) => ({
        id: candidate.id,
        score: relationScore(item, candidate),
      }))
      .filter((candidate) => candidate.score >= 2)
      .sort((a, b) => b.score - a.score)
      .slice(0, 6)
      .map((candidate) => candidate.id);

    return {
      ...item,
      relatedIds,
    };
  });
}

function relationScore(a, b) {
  let score = 0;
  if (a.canonicalSlug === b.canonicalSlug) score += 6;
  if (a.taxonomy.primaryTopic === b.taxonomy.primaryTopic) score += 3;
  score += intersectCount(a.taxonomy.secondaryTopics, b.taxonomy.secondaryTopics) * 2;
  score += intersectCount(a.taxonomy.companies, b.taxonomy.companies) * 2;
  score += intersectCount(a.taxonomy.people, b.taxonomy.people) * 2;
  score += intersectCount(a.taxonomy.countries, b.taxonomy.countries);
  score += intersectCount(a.taxonomy.concepts, b.taxonomy.concepts);
  if (a.seriesHint === b.seriesHint) score += 1;
  return score;
}

function intersectCount(a, b) {
  return a.filter((item) => b.includes(item)).length;
}

function dedupe(items) {
  return [...new Set(items)].slice(0, 6);
}

async function fetchText(url) {
  const response = await fetch(url, {
    headers: {
      "user-agent": USER_AGENT,
      accept: "text/html,application/xml,text/xml;q=0.9,*/*;q=0.8",
    },
  });

  if (!response.ok) {
    throw new Error(`${response.status} ${response.statusText}`);
  }

  return await response.text();
}

function extractMeta(html, property) {
  const propertyPattern = new RegExp(`<meta[^>]+(?:property|name)=["']${escapeRegExp(property)}["'][^>]+content=["']([^"']+)["'][^>]*>`, "i");
  const match = html.match(propertyPattern);
  return match?.[1] ?? null;
}

function extractTag(input, tagName) {
  const match = input.match(new RegExp(`<${escapeRegExp(tagName)}[^>]*>([\\s\\S]*?)<\\/${escapeRegExp(tagName)}>`, "i"));
  return match?.[1].replace(/^<!\[CDATA\[/, "").replace(/\]\]>$/, "").trim() ?? null;
}

function extractBlocks(input, tagName) {
  return [...input.matchAll(new RegExp(`<${escapeRegExp(tagName)}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${escapeRegExp(tagName)}>`, "gi"))].map(
    (match) => match[1],
  );
}

function extractSelfClosingAttr(input, tagName, attr) {
  const match = input.match(new RegExp(`<${escapeRegExp(tagName)}[^>]*${escapeRegExp(attr)}="([^"]+)"[^>]*/?>`, "i"));
  return match?.[1] ?? null;
}

function stripHtml(value) {
  return String(value ?? "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

function cleanTitle(value) {
  return value.replace(/｜怪獸科技公司.*$/, "").replace(/\s+/g, " ").trim();
}

function slugify(value) {
  return value
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

function decodeHtml(value) {
  return String(value ?? "")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, code) => String.fromCodePoint(Number.parseInt(code, 16)));
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
