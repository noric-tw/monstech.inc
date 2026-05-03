import { mkdir, readFile, writeFile } from "node:fs/promises";
import https from "node:https";
import path from "node:path";

const defaultBooksPath = path.join(process.cwd(), "imports", "monster-knowledge-obsidian", "90-Data", "books.json");
const defaultOutputDir = path.join(process.cwd(), "imports", "knotes-publication-metadata");

function parseArgs() {
  const args = process.argv.slice(2);
  const options = {
    booksPath: defaultBooksPath,
    outputDir: defaultOutputDir,
    limit: Number(process.env.KNOTES_PUBLICATION_LIMIT || 0),
    offset: Number(process.env.KNOTES_PUBLICATION_OFFSET || 0),
    delayMs: Number(process.env.KNOTES_PUBLICATION_DELAY_MS || 800),
    timeoutMs: Number(process.env.KNOTES_PUBLICATION_TIMEOUT_MS || 12000),
    retryAttempted: false,
  };

  for (let index = 0; index < args.length; index += 1) {
    if (args[index] === "--books") {
      options.booksPath = path.resolve(args[index + 1]);
      index += 1;
    } else if (args[index] === "--output-dir") {
      options.outputDir = path.resolve(args[index + 1]);
      index += 1;
    } else if (args[index] === "--limit") {
      options.limit = Number(args[index + 1]);
      index += 1;
    } else if (args[index] === "--offset") {
      options.offset = Number(args[index + 1]);
      index += 1;
    } else if (args[index] === "--delay-ms") {
      options.delayMs = Number(args[index + 1]);
      index += 1;
    } else if (args[index] === "--retry-attempted") {
      options.retryAttempted = true;
    }
  }

  return options;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function clean(value) {
  return String(value ?? "").replace(/\s+/g, " ").trim();
}

function normalize(value) {
  return clean(value)
    .toLocaleLowerCase("zh-Hant")
    .replace(/[^\p{L}\p{N}]+/gu, "");
}

function normalizePublished(value) {
  const text = clean(value);
  const date = text.match(/(19|20)\d{2}[-/.年](\d{1,2})/u);
  if (date) return `${date[0].slice(0, 4)}-${String(Number(date[2])).padStart(2, "0")}`;
  return text.match(/\b(19|20)\d{2}\b/u)?.[0] ?? "";
}

const publisherAliases = [
  [/^common wealth magazine ltd$/iu, "天下雜誌"],
  [/^tian xia wen hua$/iu, "天下文化"],
  [/^tian xia za zhi$/iu, "天下雜誌"],
  [/^遠見天下文化出版股份有限公司$/u, "天下文化"],
  [/^da kuai wen hua(?:\/tsai fong books)?$/iu, "大塊文化"],
  [/^gao bao$/iu, "高寶"],
  [/^mu ma wen hua$/iu, "木馬文化"],
  [/^shi bao chu ban$/iu, "時報出版"],
  [/^時報文化出版$/u, "時報出版"],
  [/^xing lu$/iu, "行路"],
  [/^wang lu yu shu chu ban$/iu, "網路與書出版"],
  [/^zhe jiang da xue chu ban she$/iu, "浙江大學出版社"],
  [/^san cai$/iu, "三采文化"],
  [/^yuan liu(?:\/tsai fong books)?$/iu, "遠流出版"],
  [/^bao ding$/iu, "寶鼎"],
  [/^cai shi wen hua$/iu, "采實文化"],
  [/^cai xin chu ban$/iu, "財信出版"],
  [/^da chuan gu fen you xian gong si$/iu, "大椽股份有限公司"],
  [/^fang zhi$/iu, "方智"],
  [/^man you zhe wen hua$/iu, "漫遊者文化"],
  [/^qi guang chu ban$/iu, "啟光出版"],
  [/^qi zi tian xia chu ban$/iu, "親子天下"],
  [/^ru he$/iu, "如何"],
  [/^shang ye zhou kan$/iu, "商業周刊"],
  [/^shang zhou chu ban$/iu, "商周出版"],
  [/^shi bao chu ban(?:\/tsai fong books)?$/iu, "時報出版"],
  [/^tian xia za zhi(?:\/tsai fong books)?$/iu, "天下雜誌"],
  [/^tsai fong books$/iu, "采風"],
  [/^xian jue$/iu, "先覺"],
  [/^xiang shi wen hua$/iu, "橡實文化"],
  [/^yi qi lai chu ban$/iu, "一起來出版"],
  [/^yuan shen$/iu, "圓神"],
  [/^yuan zu wen hua shi ye gu fen you xian gong si fa xing$/iu, "遠足文化"],
  [/^zao an cai jing$/iu, "早安財經"],
  [/^zhi wen chu ban she(?:\/tsai fong books)?$/iu, "志文出版社"],
  [/^三采文化股份有限公司$/u, "三采文化"],
  [/^瑞昇文化事業股份有限公司$/u, "瑞昇文化"],
  [/^瑞昇文化事業$/u, "瑞昇文化"],
  [/^開企有限公司（UDN）$/u, "開企"],
  [/^今周刊出版$/u, "今周刊"],
  [/^樂金文化[（(].*?[）)]?$/u, "樂金文化"],
  [/^格致文化[（(].*?[）)]?$/u, "格致文化"],
  [/^讀書共和國[╱／/](.+)$/u, "$1"],
  [/^獨立作家[－-](.+)$/u, "$1"],
];

function normalizePublisher(value) {
  const text = clean(value)
    .replace(/\s+/g, " ")
    .replace(/\(([^)]+)\)/g, "（$1）")
    .trim();
  if (!text) return "";

  for (const [rule, replacement] of publisherAliases) {
    if (rule.test(text)) return text.replace(rule, replacement).trim();
  }

  return text
    .replace(/出版股份有限公司$/u, "")
    .replace(/股份有限公司$/u, "")
    .replace(/有限公司$/u, "")
    .trim();
}

function authorParts(value) {
  return clean(value)
    .split(/[,，、/]| and |&/iu)
    .map(normalize)
    .filter(Boolean);
}

function similarity(left, right) {
  const a = normalize(left);
  const b = normalize(right);
  if (!a || !b) return 0;
  if (a === b) return 1;
  if (a.includes(b) || b.includes(a)) return Math.min(a.length, b.length) / Math.max(a.length, b.length);

  const grams = (text) => new Set([...text].map((_, index) => text.slice(index, index + 2)).filter((part) => part.length === 2));
  const leftGrams = grams(a);
  const rightGrams = grams(b);
  const intersection = [...leftGrams].filter((part) => rightGrams.has(part)).length;
  const union = new Set([...leftGrams, ...rightGrams]).size;
  return union ? intersection / union : 0;
}

function authorOverlap(left, right) {
  const a = authorParts(left);
  const b = authorParts(right);
  if (!a.length || !b.length) return 0;
  const hits = a.filter((part) => b.some((candidate) => candidate.includes(part) || part.includes(candidate))).length;
  return hits / Math.max(a.length, b.length);
}

function requestJson(url, timeoutMs) {
  return new Promise((resolve, reject) => {
    const request = https.get(url, { timeout: timeoutMs, headers: { "user-agent": "monster-knowledge-metadata/0.1" } }, (response) => {
      let body = "";
      response.setEncoding("utf8");
      response.on("data", (chunk) => {
        body += chunk;
      });
      response.on("end", () => {
        if ((response.statusCode ?? 0) >= 400) {
          reject(new Error(`HTTP ${response.statusCode} ${url}`));
          return;
        }
        try {
          resolve(JSON.parse(body));
        } catch (error) {
          reject(error);
        }
      });
    });
    request.on("error", reject);
    request.on("timeout", () => request.destroy(new Error(`timeout ${url}`)));
  });
}

function requestText(url, timeoutMs) {
  return new Promise((resolve, reject) => {
    const request = https.get(url, { timeout: timeoutMs, headers: { "user-agent": "monster-knowledge-metadata/0.1" } }, (response) => {
      let body = "";
      response.setEncoding("utf8");
      response.on("data", (chunk) => {
        body += chunk;
      });
      response.on("end", () => {
        if ((response.statusCode ?? 0) >= 400) {
          reject(new Error(`HTTP ${response.statusCode} ${url}`));
          return;
        }
        resolve(body);
      });
    });
    request.on("error", reject);
    request.on("timeout", () => request.destroy(new Error(`timeout ${url}`)));
  });
}

function candidateScore(book, candidate) {
  const titleScore = similarity(book.title, candidate.title);
  const authorScore = authorOverlap(book.author, candidate.author);
  const hasPublication = candidate.publisher && candidate.published ? 0.1 : 0;
  return Number((titleScore * 0.68 + authorScore * 0.22 + hasPublication).toFixed(3));
}

function normalizeCandidate(candidate) {
  return {
    ...candidate,
    publisher: normalizePublisher(candidate.publisher),
    published: normalizePublished(candidate.published),
  };
}

async function queryGoogleBooks(book, timeoutMs) {
  const q = encodeURIComponent(`intitle:${book.title} inauthor:${book.author || ""}`);
  const url = `https://www.googleapis.com/books/v1/volumes?q=${q}&maxResults=5&printType=books&langRestrict=zh-TW`;
  const payload = await requestJson(url, timeoutMs);
  return (payload.items ?? []).map((item) => {
    const info = item.volumeInfo ?? {};
    return normalizeCandidate({
      source: "google-books",
      sourceId: item.id,
      title: clean(info.title),
      author: (info.authors ?? []).join(", "),
      publisher: clean(info.publisher),
      published: normalizePublished(info.publishedDate),
      isbn: (info.industryIdentifiers ?? []).map((id) => id.identifier).find(Boolean) ?? "",
      url: info.infoLink ?? "",
    });
  });
}

async function queryOpenLibrary(book, timeoutMs) {
  const q = encodeURIComponent(`${book.title} ${book.author || ""}`);
  const url = `https://openlibrary.org/search.json?q=${q}&limit=5&fields=key,title,author_name,publisher,first_publish_year,isbn`;
  const payload = await requestJson(url, timeoutMs);
  return (payload.docs ?? []).map((item) => normalizeCandidate({
    source: "open-library",
    sourceId: item.key,
    title: clean(item.title),
    author: (item.author_name ?? []).join(", "),
    publisher: clean(item.publisher?.[0]),
    published: item.first_publish_year ? String(item.first_publish_year) : "",
    isbn: item.isbn?.[0] ?? "",
    url: item.key ? `https://openlibrary.org${item.key}` : "",
  }));
}

function stripHtml(value) {
  return clean(String(value ?? "").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " "));
}

async function queryFindBook(book, timeoutMs) {
  const q = encodeURIComponent(book.title);
  const html = await requestText(`https://findbook.com.tw/search?q=${q}`, timeoutMs);
  const blocks = html.split(/看圖書介紹|來源網頁/u).slice(0, 8);
  return blocks
    .map((block) => {
      const title = stripHtml(block.match(/<a[^>]*>([^<]{2,160})<\/a>/u)?.[1]);
      const author = stripHtml(block.match(/作者：([\s\S]{0,180}?)(?:出版社：|出版日期：|語言：|$)/u)?.[1]);
      const publisher = stripHtml(block.match(/出版社：([\s\S]{0,120}?)(?:出版日期：|語言：|$)/u)?.[1]);
      const published = normalizePublished(stripHtml(block.match(/出版日期：([\d/-]+)/u)?.[1]));
      return normalizeCandidate({
        source: "findbook",
        sourceId: "",
        title,
        author,
        publisher,
        published,
        isbn: "",
        url: `https://findbook.com.tw/search?q=${q}`,
      });
    })
    .filter((item) => item.title);
}

async function queryCandidates(book, options) {
  const cacheKey = `${normalize(book.title)}::${normalize(book.author)}`;
  if (options.cache[cacheKey]) return options.cache[cacheKey];

  const results = await Promise.allSettled([
    queryGoogleBooks(book, options.timeoutMs),
    queryOpenLibrary(book, options.timeoutMs),
    queryFindBook(book, options.timeoutMs),
  ]);
  const fulfilledCount = results.filter((result) => result.status === "fulfilled").length;
  if (fulfilledCount === 0) {
    const errors = results.map((result) => result.reason?.message).filter(Boolean).join("; ");
    throw new Error(`all metadata sources failed for ${book.title}: ${errors}`);
  }
  const candidates = results
    .flatMap((result) => (result.status === "fulfilled" ? result.value : []))
    .map((candidate) => ({
      ...candidate,
      score: candidateScore(book, candidate),
    }))
    .filter((candidate) => candidate.title && candidate.score >= 0.55)
    .toSorted((a, b) => b.score - a.score)
    .slice(0, 5);

  if (candidates.length) options.cache[cacheKey] = candidates;
  return candidates;
}

async function main() {
  const options = parseArgs();
  const books = JSON.parse(await readFile(options.booksPath, "utf8"));

  await mkdir(options.outputDir, { recursive: true });
  const metadataPath = path.join(options.outputDir, "metadata.json");
  let metadata = {};
  try {
    metadata = JSON.parse(await readFile(metadataPath, "utf8"));
  } catch {
    metadata = {};
  }
  for (const item of Object.values(metadata)) {
    if (item?.publisher) item.publisher = normalizePublisher(item.publisher);
    if (item?.published) item.published = normalizePublished(item.published);
  }

  const attemptedPath = path.join(options.outputDir, "attempted.json");
  let attempted = {};
  try {
    attempted = JSON.parse(await readFile(attemptedPath, "utf8"));
  } catch {
    attempted = {};
  }

  const targetBooks = books
    .slice(Math.max(0, options.offset))
    .filter((book) => {
      const existing = metadata[book.id] ?? book.ids?.map((id) => metadata[id]).find(Boolean);
      return !existing?.publisher || !existing?.published;
    })
    .filter((book) => !book.publisher || !book.published)
    .filter((book) => options.retryAttempted || !attempted[book.id])
    .slice(0, options.limit > 0 ? options.limit : undefined);

  const cachePath = path.join(options.outputDir, "query-cache.json");
  try {
    options.cache = JSON.parse(await readFile(cachePath, "utf8"));
  } catch {
    options.cache = {};
  }

  const candidates = [];
  const aiReview = [];

  for (let index = 0; index < targetBooks.length; index += 1) {
    const book = targetBooks[index];
    console.error(`[${index + 1}/${targetBooks.length}] ${book.title}`);
    let found = [];
    try {
      found = await queryCandidates(book, options);
    } catch (error) {
      console.error(`[metadata-source-error] ${error.message}`);
      continue;
    }
    attempted[book.id] = {
      title: book.title,
      author: book.author,
      attemptedAt: new Date().toISOString(),
      candidates: found.length,
    };
    if (options.delayMs > 0) await sleep(options.delayMs);
    const best = found[0];
    candidates.push({
      id: book.id,
      title: book.title,
      author: book.author,
      candidates: found,
    });

    if (best?.score >= 0.88 && best.publisher && best.published) {
      metadata[book.id] = {
        title: book.title,
        author: book.author,
        publisher: best.publisher,
        published: best.published,
        isbn: best.isbn,
        metadataSource: best.source,
        metadataConfidence: best.score,
        metadataUrl: best.url,
      };
    } else if (found.length) {
      aiReview.push({
        id: book.id,
        title: book.title,
        author: book.author,
        candidates: found.slice(0, 3).map(({ source, title, author, publisher, published, isbn, score, url }) => ({
          source,
          title,
          author,
          publisher,
          published,
          isbn,
          score,
          url,
        })),
      });
    }
  }

  await writeFile(path.join(options.outputDir, "candidates.json"), `${JSON.stringify(candidates, null, 2)}\n`, "utf8");
  await writeFile(metadataPath, `${JSON.stringify(metadata, null, 2)}\n`, "utf8");
  await writeFile(path.join(options.outputDir, "ai-review.jsonl"), `${aiReview.map((item) => JSON.stringify(item)).join("\n")}\n`, "utf8");
  await writeFile(cachePath, `${JSON.stringify(options.cache, null, 2)}\n`, "utf8");
  await writeFile(attemptedPath, `${JSON.stringify(attempted, null, 2)}\n`, "utf8");
  await writeFile(
    path.join(options.outputDir, "README.md"),
    `# Knotes Publication Metadata\n\nThis folder is intentionally metadata-only. It lowers token usage by querying public bibliographic sources with title and author, caching query results, then only sending ambiguous candidate JSON to AI review.\n\n- \`metadata.json\`: high-confidence accepted metadata, keyed by Knotes book id.\n- \`candidates.json\`: all local candidates and scores from the latest run.\n- \`ai-review.jsonl\`: compact low-confidence cases from the latest run for later AI/manual review.\n- \`query-cache.json\`: reusable query cache to avoid repeated network calls.\n- \`attempted.json\`: attempted book ids, so normal runs skip books already tried.\n\nUseful flags:\n\n- \`--offset 200 --limit 200\`: start from the 201st book in the vault order.\n- \`--retry-attempted\`: intentionally revisit books already attempted.\n`,
    "utf8",
  );

  console.log(JSON.stringify({ targetBooks: targetBooks.length, totalAccepted: Object.keys(metadata).length, acceptedThisRun: candidates.filter((item) => metadata[item.id]?.metadataSource).length, aiReview: aiReview.length, outputDir: options.outputDir }, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
