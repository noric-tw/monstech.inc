import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";

const inputDir = path.join(process.cwd(), "imports", "knotes2-complete-md-2026-04-28");
const outputDir = path.join(process.cwd(), "imports", "monster-knowledge-obsidian");
const publicationMetadataPath = path.join(process.cwd(), "imports", "knotes-publication-metadata", "metadata.json");

const mainCategories = ["科技商管", "人文思辨", "職涯成長"];
const compareTags = [
  "AI",
  "半導體",
  "雲端",
  "區塊鏈",
  "平台權力",
  "產品策略",
  "商業模式",
  "企業戰略",
  "供應鏈",
  "數位轉型",
  "投資與資本",
  "地緣政治",
  "台灣",
  "中國",
  "美國",
  "人性",
  "制度設計",
  "科技史",
  "職涯",
];

const tagRules = [
  ["AI", /\bAI\b|人工智慧|生成式|大模型|機器學習|演算法|ChatGPT|OpenAI/u],
  ["半導體", /半導體|晶片|晶圓|台積電|輝達|NVIDIA|Intel|英特爾|摩爾定律/u],
  ["雲端", /雲端|Cloud|SaaS|AWS|Azure|Google Cloud|資料中心/u],
  ["區塊鏈", /區塊鏈|Web3|WEB3|加密|比特幣|以太|NFT|DAO|Read Write Own/u],
  ["平台權力", /平台|壟斷|生態系|App Store|Google|Facebook|臉書|亞馬遜|Amazon|蘋果|Apple|微軟|Microsoft/u],
  ["產品策略", /產品|使用者|顧客|客戶|體驗|設計|創新|PM|MVP|需求|定位/u],
  ["商業模式", /商業模式|獲利|營收|市場|銷售|訂閱|定價|行銷|品牌|流量/u],
  ["企業戰略", /企業策略|商業策略|戰略|競爭|管理|組織|領導|CEO|執行長|企業|公司|轉型/u],
  ["供應鏈", /供應鏈|製造|工廠|物流|庫存|全球化|產業鏈|代工/u],
  ["數位轉型", /數位轉型|轉型|敏捷|資料|流程|自動化|數位|DX/u],
  ["投資與資本", /投資|資本市場|金融|股票|股市|股權|股東|財富|貨幣|基金|估值|資產配置|被動收入/u],
  ["地緣政治", /地緣|戰爭|國際|冷戰|國家|安全|政治|外交|軍事|制裁/u],
  ["台灣", /台灣|臺灣|矽島|台積電|Taiwan/u],
  ["中國", /中國|大陸|北京|上海|深圳|China/u],
  ["美國", /美國|矽谷|華爾街|USA|America|史丹佛|哈佛/u],
  ["人性", /人性|心理|行為|情緒|認知|偏誤|決策|幸福|自由|意義|哲學/u],
  ["制度設計", /制度|規則|治理|社會|民主|法律|政策|教育|組織設計/u],
  ["科技史", /科技史|歷史|大歷史|帝國|革命|發明|演化/u],
  ["職涯", /職涯|職場|工作|轉職|求職|面試|上班|生涯|斜槓|時間管理|成長/u],
];

const tagThresholds = {
  產品策略: 3,
  企業戰略: 3,
  商業模式: 3,
  人性: 3,
  制度設計: 3,
  科技史: 3,
  職涯: 3,
  投資與資本: 2,
  地緣政治: 2,
};

function parseArgs() {
  const args = process.argv.slice(2);
  const options = { inputDir, outputDir, publicationMetadataPath };
  for (let index = 0; index < args.length; index += 1) {
    if (args[index] === "--input-dir") {
      options.inputDir = path.resolve(args[index + 1]);
      index += 1;
    } else if (args[index] === "--output-dir") {
      options.outputDir = path.resolve(args[index + 1]);
      index += 1;
    } else if (args[index] === "--publication-metadata") {
      options.publicationMetadataPath = path.resolve(args[index + 1]);
      index += 1;
    }
  }
  return options;
}

function clean(value) {
  return String(value ?? "").replace(/\s+/g, " ").trim();
}

function yamlString(value) {
  return JSON.stringify(String(value ?? ""));
}

function yamlList(values) {
  if (!values.length) return "[]";
  return `\n${values.map((value) => `  - ${yamlString(value)}`).join("\n")}`;
}

function optionalYamlString(name, value) {
  const text = clean(value);
  return text ? `${name}: ${yamlString(text)}` : `${name}: ""`;
}

function fileSafe(value) {
  return clean(value)
    .replace(/[\\/:*?"<>|#^[\]]/g, "-")
    .replace(/\s+/g, " ")
    .replace(/-+/g, "-")
    .slice(0, 120)
    .trim() || "未命名";
}

function wiki(target, label = target) {
  return `[[${target}|${label}]]`;
}

function keywordText(book, markdown) {
  return `${book.title}\n${book.author}\n${markdown.slice(0, 12000)}`;
}

function tagTextParts(book, markdown) {
  return {
    title: `${book.title}\n${book.author}`,
    lead: markdown.slice(0, 2500),
    body: markdown.slice(2500, 12000),
  };
}

function countMatches(text, patterns) {
  return patterns.reduce((sum, pattern) => {
    const matches = text.match(new RegExp(pattern.source, pattern.flags.includes("g") ? pattern.flags : `${pattern.flags}g`));
    return sum + (matches?.length ?? 0);
  }, 0);
}

function scoreTags(book, markdown) {
  const parts = tagTextParts(book, markdown);
  return tagRules
    .map(([tag, rule], index) => {
      const score =
        countMatches(parts.title, [rule]) * 6 +
        countMatches(parts.lead, [rule]) * 2 +
        Math.min(countMatches(parts.body, [rule]), 4);
      return { tag, score, index };
    })
    .filter(({ tag, score }) => score >= (tagThresholds[tag] ?? 1))
    .toSorted((a, b) => b.score - a.score || a.index - b.index)
    .map(({ tag }) => tag);
}

function classify(book, markdown) {
  const text = keywordText(book, markdown);
  const tags = scoreTags(book, markdown);

  const categoryScores = {
    科技商管:
      countMatches(text, [
        /科技|技術|數位|資料|平台|生態系|產品|市場|商業模式|企業|公司|管理|策略|競爭|創新|轉型/u,
        /半導體|晶片|供應鏈|製造|雲端|區塊鏈|Web3|AI|人工智慧|投資|資本|金融|經濟|地緣|國際局勢/u,
      ]) * 1.5,
    職涯成長:
      countMatches(text, [
        /職涯|轉職|求職|面試|履歷|工作|上班|主管|同事|職場|溝通|談判|簡報|領導|團隊/u,
        /習慣|時間管理|效率|自我|成長|成功|目標|選擇|人生|熱情|強項|天賦|幸福|情緒|壓力|學習/u,
      ]) * 2,
    人文思辨:
      countMatches(text, [
        /哲學|倫理|正義|自由|意義|文明|歷史|人類|社會|政治|制度|民主|文化|文學|藝術/u,
        /心理|認知|行為|人性|科學|物理|宇宙|生物|演化|基因|疾病|宗教|死亡/u,
      ]) * 1.7,
  };

  if (/文案|行銷|銷售|顧客|品牌|創業|獲利|公司|經營/u.test(text)) categoryScores.科技商管 += 8;
  if (/職涯|轉職|求職|面試|履歷|工作|上班|時間管理|習慣|自我|人生|幸福|情緒|壓力|學習/u.test(text)) {
    categoryScores.職涯成長 += 10;
  }
  if (/哲學|人文|歷史|文明|社會|政治|制度|自由|正義|科學|物理|宇宙|演化|心理學/u.test(text)) {
    categoryScores.人文思辨 += 9;
  }
  if (/半導體|晶片|AI|人工智慧|雲端|區塊鏈|平台|供應鏈|地緣政治|科技公司|數位轉型/u.test(text)) {
    categoryScores.科技商管 += 12;
  }

  if (categoryScores.職涯成長 > 0 && /公司|企業|策略|產品/u.test(text) && /職涯|工作|自我|人生|習慣|學習/u.test(text)) {
    categoryScores.科技商管 *= 0.75;
  }
  if (categoryScores.人文思辨 > 0 && /哲學|歷史|科學|心理|社會|文明/u.test(text)) {
    categoryScores.科技商管 *= 0.8;
  }

  const rankedCategories = Object.entries(categoryScores).toSorted((a, b) => b[1] - a[1]);
  const mainCategory = rankedCategories[0]?.[0] ?? "科技商管";
  const confidence = Math.max(0, Math.min(1, ((rankedCategories[0]?.[1] ?? 0) - (rankedCategories[1]?.[1] ?? 0)) / 8));
  const normalizedTags = [...new Set(tags)].filter((tag) => compareTags.includes(tag));
  if (normalizedTags.length === 0) {
    normalizedTags.push(mainCategory === "職涯成長" ? "職涯" : mainCategory === "人文思辨" ? "人性" : "企業戰略");
  }

  return {
    mainCategory,
    compareTags: normalizedTags.slice(0, 4),
    classificationStatus: "auto-v1-excerpt",
    classificationConfidence: Number(confidence.toFixed(2)),
  };
}

const calibrationRules = [
  {
    category: "科技商管",
    tag: "投資與資本",
    confidence: 0.72,
    rule: /巴菲特|股東的信|投資|買房|財富|富腦袋|被動收入|金融|小島經濟學|貨幣|資本市場|月入\d*K/u,
  },
  {
    category: "科技商管",
    tag: "商業模式",
    confidence: 0.66,
    rule: /創業|文案|行銷|銷售|顧客|品牌|YouTuber|網路創業|量化行銷|小數據|企業參謀|解析數據|商業行動|策略思考|上游思維|解局思考|AI啟蒙時代/u,
  },
  {
    category: "人文思辨",
    tag: "科技史",
    confidence: 0.68,
    rule: /歷史|文明|臺灣史|台灣史|萬物簡史|人文學科|反智|群眾瘋狂|科學|宇宙|演化|疾病|大流行病|統計操控|混沌理論|蝴蝶效應/u,
  },
  {
    category: "人文思辨",
    tag: "人性",
    confidence: 0.68,
    rule: /心理|同理心|焦慮|睡覺|原生家庭|酒精|沉思錄|美麗新世界|哲學|思辨|小說|文學|柳林風聲|莫斯科紳士|陰翳禮讚|始於極限|顛倒思考題|歡樂邏輯/u,
  },
  {
    category: "職涯成長",
    tag: "職涯",
    confidence: 0.7,
    rule: /職涯|履歷|轉職|工作|上班|團隊|說故事|溝通|人際|時間管理|高效|成長|勇敢|快樂|人生|讀書|學習|記憶|簡報|邏輯思維|忠言|好心|好欺負|體貼|充實|頂尖人士|聯盟世代|搞定|大腦習性|多巴胺|前額葉/u,
  },
];

function calibrateLowConfidence(book, markdown, classification) {
  if (classification.classificationConfidence >= 0.35) return classification;

  const text = keywordText(book, markdown);
  const matchedRule = calibrationRules.find((item) => item.rule.test(text));
  if (!matchedRule) return classification;

  const compareTags = [
    matchedRule.tag,
    ...classification.compareTags.filter((tag) => tag !== matchedRule.tag),
  ].slice(0, 4);

  return {
    ...classification,
    mainCategory: matchedRule.category,
    compareTags,
    classificationStatus: "auto-v1-excerpt+ai-calibrated",
    classificationConfidence: Math.max(classification.classificationConfidence, matchedRule.confidence),
  };
}

function relationScore(left, right) {
  if (left.title === right.title) return 0;
  const tagOverlap = left.compareTags.filter((tag) => right.compareTags.includes(tag)).length;
  const categoryScore = left.mainCategory === right.mainCategory ? 1 : 0;
  return tagOverlap * 3 + categoryScore;
}

function stripFirstHeading(markdown, title) {
  const lines = markdown.split("\n");
  if (lines[0]?.trim() === `# ${title}`) return lines.slice(1).join("\n").trimStart();
  return markdown.trimStart();
}

function excerptAndNotesOnly(markdown) {
  const marker = "## 書摘與筆記";
  const markerIndex = markdown.indexOf(marker);
  if (markerIndex === -1) return stripFirstHeading(markdown, "").trimStart();
  return markdown.slice(markerIndex + marker.length).trimStart();
}

function parseExcerptEntries(body) {
  const matches = [...body.matchAll(/^###\s+(\d+)\.\s+書摘\s*$/gmu)];
  if (!matches.length) return { intro: "", entries: [] };

  const intro = body.slice(0, matches[0].index).trim();
  const entries = matches.map((match, index) => {
    const start = match.index ?? 0;
    const end = matches[index + 1]?.index ?? body.length;
    const raw = body.slice(start, end).trim();
    return {
      originalNumber: Number(match[1]),
      raw,
      text: raw.replace(/^#+\s+.+$/gmu, " "),
      index,
    };
  });

  return { intro, entries };
}

const coreExcerptLimit = 20;
const coreTopicRules = [
  /AI|人工智慧|模型|語音|影像|代理人|聊天機器人|機器人|演算法/u,
  /平台|平臺|Meta|Google|Amazon|Facebook|臉書|Apple|Alphabet|推特|Twitter|社群/u,
  /治理|制度|法律|法院|隱私|人格權|財產|繼承|同意|權利|監管|民主/u,
  /資本|商業|利潤|市場|商品|廣告|消費|付費|賺錢|破產/u,
  /歷史|記憶|檔案|公共|過去|未來世代|祖先|文明|紀錄|審查/u,
  /死亡|死者|亡者|哀悼|遺物|遺產|身後|後死亡/u,
  /能源|資料中心|伺服器|電力|環境|永續|保存成本/u,
];

function entryTopics(entry) {
  return coreTopicRules
    .map((rule, index) => (rule.test(entry.text) ? index : -1))
    .filter((index) => index >= 0);
}

function coreEntryScore(entry) {
  const textLength = clean(entry.text).length;
  const topicScore = entryTopics(entry).length * 12;
  const noteScore = (entry.raw.match(/^-\s+/gmu)?.length ?? 0) * 2;
  const earlyContextScore = entry.index < 8 ? 5 - Math.floor(entry.index / 2) : 0;
  const lengthScore = textLength > 160 && textLength < 900 ? 4 : textLength >= 900 ? 2 : 0;
  return topicScore + noteScore + earlyContextScore + lengthScore;
}

function selectCoreEntries(entries) {
  if (entries.length <= coreExcerptLimit) return entries;

  const selected = [];
  const selectedIndexes = new Set();
  const coveredTopics = new Set();
  const ranked = entries
    .map((entry) => ({ ...entry, score: coreEntryScore(entry), topics: entryTopics(entry) }))
    .toSorted((a, b) => b.score - a.score || a.index - b.index);

  for (const entry of ranked) {
    if (selected.length >= coreExcerptLimit) break;
    const hasNewTopic = entry.topics.some((topic) => !coveredTopics.has(topic));
    if (!hasNewTopic && selected.length >= Math.ceil(coreExcerptLimit * 0.55)) continue;
    selected.push(entry);
    selectedIndexes.add(entry.index);
    for (const topic of entry.topics) coveredTopics.add(topic);
  }

  for (const entry of ranked) {
    if (selected.length >= coreExcerptLimit) break;
    if (selectedIndexes.has(entry.index)) continue;
    selected.push(entry);
    selectedIndexes.add(entry.index);
  }

  return selected.toSorted((a, b) => a.index - b.index);
}

function renumberCoreEntry(entry, index) {
  return entry.raw.replace(/^###\s+\d+\.\s+書摘\s*$/mu, `### ${index + 1}. 核心書摘（原第 ${entry.originalNumber} 則）`);
}

function readingBody(book, markdown) {
  const fullBody = excerptAndNotesOnly(markdown);
  const { intro, entries } = parseExcerptEntries(fullBody);
  if (entries.length <= coreExcerptLimit) {
    return {
      body: fullBody,
      fullBody,
      hasRawExcerptFile: false,
    };
  }

  const rawTarget = `15-Raw-Excerpts/${book.fileStem} - 原始書摘`;
  const coreEntries = selectCoreEntries(entries);
  const introBlock = intro ? `${intro}\n\n` : "";
  return {
    body: `${introBlock}> [!note] 閱讀方式\n> 主頁保留 ${coreEntries.length} 則核心書摘，完整 ${entries.length} 則原始書摘請看 ${wiki(rawTarget, "完整原始書摘")}。\n\n${coreEntries.map(renumberCoreEntry).join("\n\n")}`,
    fullBody,
    hasRawExcerptFile: true,
    rawTarget,
    rawCount: entries.length,
    coreCount: coreEntries.length,
  };
}

function firstClean(...values) {
  for (const value of values) {
    const text = clean(value);
    if (text) return text;
  }
  return "";
}

function normalizePublished(value) {
  const text = clean(value);
  if (!text) return "";

  const iso = text.match(/(\d{4})[-/.年](\d{1,2})/u);
  if (iso) return `${iso[1]}-${String(Number(iso[2])).padStart(2, "0")}`;

  const year = text.match(/\b(19|20)\d{2}\b/u);
  return year?.[0] ?? "";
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

function bookMetadata(book) {
  const publication = book.publicationMetadata ?? {};
  return {
    publisher: normalizePublisher(firstClean(publication.publisher, book.publisher, book.press, book.bookPublisher, book.publication?.publisher)),
    published: normalizePublished(firstClean(publication.published, book.published, book.publishedAt, book.publishDate, book.publicationDate, book.pubDate, book.publication?.date)),
    isbn: firstClean(publication.isbn, book.isbn),
    metadataSource: firstClean(publication.metadataSource),
    metadataConfidence: publication.metadataConfidence ?? "",
  };
}

function classificationForBook(sourceBook, markdown) {
  const autoClassification = calibrateLowConfidence(sourceBook, markdown, classify(sourceBook, markdown));
  const manualCategory = mainCategories.includes(sourceBook.mainCategory) ? sourceBook.mainCategory : "";
  const manualTags = Array.isArray(sourceBook.compareTags)
    ? sourceBook.compareTags.filter((tag) => compareTags.includes(tag)).slice(0, 4)
    : [];

  if (!manualCategory && !manualTags.length) return autoClassification;

  return {
    ...autoClassification,
    mainCategory: manualCategory || autoClassification.mainCategory,
    compareTags: manualTags.length ? manualTags : autoClassification.compareTags,
    classificationStatus: "manual-input",
    classificationConfidence: 1,
  };
}

function frontmatter(book) {
  return [
    "---",
    `title: ${yamlString(book.title)}`,
    `author: ${yamlString(book.author)}`,
    `category: ${yamlString(book.mainCategory)}`,
    `compare_tags:${yamlList(book.compareTags)}`,
    "---",
    "",
  ].join("\n");
}

function bookNote(book, markdown, related) {
  const categoryTarget = `20-Categories/${book.mainCategory}`;
  const tagLinks = book.compareTags.map((tag) => wiki(`30-Tags/${tag}`, tag)).join(" · ");
  const relatedLinks = related.length
    ? related.map((item) => `- ${wiki(`10-Books/${item.fileStem}`, item.title)}：${item.relationType} / ${item.reason}`).join("\n")
    : "- 尚無自動關聯";
  const reading = readingBody(book, markdown);

  return `${frontmatter(book)}# ${book.title}

> [!info] 怪獸知識庫定位
> 主分類：${wiki(categoryTarget, book.mainCategory)}
> 比較標籤：${tagLinks}
> 作者：${book.author || "未知"}

## 關聯書籍

${relatedLinks}

## 核心書摘與筆記

${reading.body}
`;
}

function rawExcerptNote(book, markdown) {
  const reading = readingBody(book, markdown);
  return `# ${book.title} - 原始書摘\n\n- 主書頁：${wiki(`10-Books/${book.fileStem}`, book.title)}\n- 原始書摘數：${reading.rawCount ?? book.clippingCount}\n- 用途：保留完整原文素材，供查詢、AI 摘要與跨書比較引用。\n\n## 原始書摘\n\n${reading.fullBody}\n`;
}

function categoryNote(category, books) {
  return `# ${category}

這是怪獸科技公司知識庫的主分類 MOC。

## 書籍

${books.map((book) => `- ${wiki(`10-Books/${book.fileStem}`, book.title)}：${book.compareTags.join("、")}`).join("\n")}
`;
}

function tagNote(tag, books) {
  return `# ${tag}

## 相關主分類

${[...new Set(books.map((book) => book.mainCategory))].map((category) => `- ${wiki(`20-Categories/${category}`, category)}`).join("\n")}

## 書籍

${books.map((book) => `- ${wiki(`10-Books/${book.fileStem}`, book.title)}：${book.mainCategory}`).join("\n")}
`;
}

function authorNote(author, books) {
  return `# ${author || "未知作者"}

## 書籍

${books.map((book) => `- ${wiki(`10-Books/${book.fileStem}`, book.title)}：${book.mainCategory} / ${book.compareTags.join("、")}`).join("\n")}
`;
}

function publisherNote(publisher, books) {
  return `# ${publisher}

## 書籍

${books.map((book) => `- ${wiki(`10-Books/${book.fileStem}`, book.title)}：${book.published || "出版年月未補"} / ${book.mainCategory}`).join("\n")}
`;
}

function relationType(left, right, sharedTags) {
  if (left.author && right.author && left.author === right.author) return "同作者";
  if (left.publisher && right.publisher && left.publisher === right.publisher) return "同出版社";
  if (sharedTags.length >= 3) return "強主題相近";
  if (left.mainCategory === right.mainCategory) return "同分類延伸";
  return "跨域比較";
}

function relationReason(left, right, sharedTags) {
  const pieces = [];
  if (sharedTags.length) pieces.push(`共同標籤：${sharedTags.join("、")}`);
  if (left.mainCategory === right.mainCategory) pieces.push(`同屬${left.mainCategory}`);
  if (left.author && left.author === right.author) pieces.push(`同作者：${left.author}`);
  if (left.publisher && left.publisher === right.publisher) pieces.push(`同出版社：${left.publisher}`);
  return pieces.join("；") || "主題相近";
}

const topicMaps = [
  {
    title: "AI 商業化與平台權力",
    description: "看 AI 如何進入產品、平台、企業戰略與資本市場。",
    tags: ["AI", "平台權力", "產品策略", "企業戰略", "數位轉型"],
  },
  {
    title: "半導體與供應鏈",
    description: "從晶片、製造、供應鏈到台灣科技產業定位。",
    tags: ["半導體", "供應鏈", "台灣", "企業戰略", "地緣政治"],
  },
  {
    title: "平台、商業模式與產品策略",
    description: "整理產品、平台、生態系、訂閱、定價與成長策略。",
    tags: ["平台權力", "產品策略", "商業模式", "數位轉型", "企業戰略"],
  },
  {
    title: "職涯、學習與個人成長",
    description: "把工作方法、人生選擇、學習與職涯轉型放在一起比較。",
    tags: ["職涯", "人性", "產品策略", "企業戰略"],
    categories: ["職涯成長"],
  },
  {
    title: "投資、資本與商業判斷",
    description: "整理投資、資本配置、風險判斷與企業價值創造。",
    tags: ["投資與資本", "商業模式", "企業戰略", "人性"],
  },
  {
    title: "制度、人性與社會思辨",
    description: "比較制度設計、人性、歷史與社會變遷。",
    tags: ["制度設計", "人性", "科技史", "地緣政治"],
    categories: ["人文思辨"],
  },
];

function topicScore(book, topic) {
  const tagScore = topic.tags.reduce((sum, tag) => sum + (book.compareTags.includes(tag) ? 3 : 0), 0);
  const categoryScore = topic.categories?.includes(book.mainCategory) ? 2 : 0;
  const contentScore = Math.min(2, Math.floor((book.clippingCount + book.noteCount) / 12));
  return tagScore + categoryScore + contentScore;
}

function topicMapNote(topic, books, relationsByTitle) {
  const topicBooks = books
    .map((book) => ({ ...book, topicScore: topicScore(book, topic) }))
    .filter((book) => book.topicScore >= 5)
    .toSorted((a, b) => b.topicScore - a.topicScore || b.clippingCount + b.noteCount - (a.clippingCount + a.noteCount))
    .slice(0, 30);

  const clusters = topic.tags
    .map((tag) => {
      const taggedBooks = topicBooks.filter((book) => book.compareTags.includes(tag)).slice(0, 12);
      if (!taggedBooks.length) return "";
      return `### ${tag}\n\n${taggedBooks.map((book) => `- ${wiki(`10-Books/${book.fileStem}`, book.title)}：${book.compareTags.join("、")}`).join("\n")}`;
    })
    .filter(Boolean)
    .join("\n\n");

  const comparisons = topicBooks
    .slice(0, 10)
    .map((book) => {
      const related = (relationsByTitle.get(book.title) ?? [])
        .filter((item) => topicBooks.some((candidate) => candidate.title === item.title))
        .slice(0, 3);
      return `- ${wiki(`10-Books/${book.fileStem}`, book.title)} -> ${related.map((item) => `${wiki(`10-Books/${item.fileStem}`, item.title)}（${item.sharedTags.join("、")}）`).join("、") || "待延伸"}`;
    })
    .join("\n");

  return `# ${topic.title}\n\n${topic.description}\n\n## 核心書籍\n\n${topicBooks
    .slice(0, 20)
    .map((book) => `- ${wiki(`10-Books/${book.fileStem}`, book.title)}：${book.mainCategory} / ${book.compareTags.join("、")}`)
    .join("\n")}\n\n## 子題群\n\n${clusters || "- 尚無足夠資料"}\n\n## 推薦比較路徑\n\n${comparisons || "- 尚無足夠資料"}\n`;
}

async function main() {
  const options = parseArgs();
  const summary = JSON.parse(await readFile(path.join(options.inputDir, "SUMMARY.json"), "utf8"));
  const sourceBooks = summary.exported.filter((book) => book.hasContent);
  let publicationMetadata = {};
  try {
    publicationMetadata = JSON.parse(await readFile(options.publicationMetadataPath, "utf8"));
  } catch {
    publicationMetadata = {};
  }

  await rm(options.outputDir, { recursive: true, force: true });
  for (const dir of ["00-入口", "10-Books", "15-Raw-Excerpts", "20-Categories", "30-Tags", "35-Authors", "36-Publishers", "40-Maps", "40-Maps/主題地圖", "90-Data"]) {
    await mkdir(path.join(options.outputDir, dir), { recursive: true });
  }

  const usedStems = new Set();
  const books = [];
  for (const sourceBook of sourceBooks) {
    const markdown = await readFile(path.join(options.inputDir, sourceBook.fileName), "utf8");
    let fileStem = fileSafe(sourceBook.title);
    let suffix = 2;
    while (usedStems.has(fileStem)) {
      fileStem = `${fileSafe(sourceBook.title)} ${suffix}`;
      suffix += 1;
    }
    usedStems.add(fileStem);

    const sourceWithMetadata = {
      ...sourceBook,
      publicationMetadata: publicationMetadata[sourceBook.id] ?? sourceBook.ids?.map((id) => publicationMetadata[id]).find(Boolean),
    };
    const classification = classificationForBook(sourceBook, markdown);
    const metadata = bookMetadata(sourceWithMetadata);
    books.push({
      ...sourceBook,
      ...metadata,
      ...classification,
      fileStem,
      sourcePath: path.resolve(options.inputDir, sourceBook.fileName),
      markdown,
    });
  }

  const graph = { nodes: [], edges: [] };
  const relations = [];
  const relationsByTitle = new Map();
  for (const book of books) {
    const related = books
      .map((candidate) => {
        const sharedTags = book.compareTags.filter((tag) => candidate.compareTags.includes(tag));
        const score = relationScore(book, candidate);
        return {
          ...candidate,
          score,
          sharedTags,
          relationType: relationType(book, candidate, sharedTags),
          reason: relationReason(book, candidate, sharedTags),
        };
      })
      .filter((candidate) => candidate.score > 0)
      .toSorted((a, b) => b.score - a.score || a.title.localeCompare(b.title, "zh-Hant"))
      .slice(0, 8);
    relationsByTitle.set(book.title, related);

    graph.nodes.push({
      id: book.title,
      file: `10-Books/${book.fileStem}.md`,
      mainCategory: book.mainCategory,
      compareTags: book.compareTags,
      clippingCount: book.clippingCount,
      noteCount: book.noteCount,
    });
    for (const item of related.slice(0, 5)) {
      const relation = {
        source: book.title,
        sourceFile: `10-Books/${book.fileStem}.md`,
        target: item.title,
        targetFile: `10-Books/${item.fileStem}.md`,
        weight: item.score,
        relationType: item.relationType,
        reason: item.reason,
        sharedTags: item.sharedTags,
      };
      graph.edges.push({
        source: relation.source,
        target: relation.target,
        weight: relation.weight,
        sharedTags: relation.sharedTags,
      });
      relations.push(relation);
    }
  }

  for (const book of books) {
    const reading = readingBody(book, book.markdown);
    await writeFile(
      path.join(options.outputDir, "10-Books", `${book.fileStem}.md`),
      bookNote(book, book.markdown, relationsByTitle.get(book.title) ?? []),
      "utf8",
    );
    if (reading.hasRawExcerptFile) {
      await writeFile(
        path.join(options.outputDir, "15-Raw-Excerpts", `${book.fileStem} - 原始書摘.md`),
        rawExcerptNote(book, book.markdown),
        "utf8",
      );
    }
  }

  for (const category of mainCategories) {
    const categoryBooks = books.filter((book) => book.mainCategory === category).toSorted((a, b) => a.title.localeCompare(b.title, "zh-Hant"));
    await writeFile(path.join(options.outputDir, "20-Categories", `${category}.md`), categoryNote(category, categoryBooks), "utf8");
  }

  for (const tag of compareTags) {
    const tagBooks = books.filter((book) => book.compareTags.includes(tag)).toSorted((a, b) => a.title.localeCompare(b.title, "zh-Hant"));
    await writeFile(path.join(options.outputDir, "30-Tags", `${tag}.md`), tagNote(tag, tagBooks), "utf8");
  }

  const authorNames = [...new Set(books.map((book) => book.author || "未知作者"))].toSorted((a, b) => a.localeCompare(b, "zh-Hant"));
  for (const author of authorNames) {
    const authorBooks = books.filter((book) => (book.author || "未知作者") === author).toSorted((a, b) => a.title.localeCompare(b.title, "zh-Hant"));
    await writeFile(path.join(options.outputDir, "35-Authors", `${fileSafe(author)}.md`), authorNote(author, authorBooks), "utf8");
  }

  const publisherNames = [...new Set(books.map((book) => book.publisher).filter(Boolean))].toSorted((a, b) => a.localeCompare(b, "zh-Hant"));
  for (const publisher of publisherNames) {
    const publisherBooks = books.filter((book) => book.publisher === publisher).toSorted((a, b) => a.title.localeCompare(b.title, "zh-Hant"));
    await writeFile(path.join(options.outputDir, "36-Publishers", `${fileSafe(publisher)}.md`), publisherNote(publisher, publisherBooks), "utf8");
  }

  const categoryCounts = Object.fromEntries(mainCategories.map((category) => [category, books.filter((book) => book.mainCategory === category).length]));
  const tagCounts = Object.fromEntries(compareTags.map((tag) => [tag, books.filter((book) => book.compareTags.includes(tag)).length]));
  const authorCounts = Object.fromEntries(authorNames.map((author) => [author, books.filter((book) => (book.author || "未知作者") === author).length]));
  const publisherCounts = Object.fromEntries(publisherNames.map((publisher) => [publisher, books.filter((book) => book.publisher === publisher).length]));
  const latestImportedBooks = [...new Set(summary.latestImportedTitles ?? [])]
    .map((title) => books.find((book) => book.title === title))
    .filter(Boolean)
    .slice(0, 20);
  const missingPublicationBooks = books.filter((book) => !book.publisher || !book.published);
  const completePublicationBooks = books.filter((book) => book.publisher && book.published);
  const dashboard = `# 怪獸知識庫總覽

> 這份 vault 以 Knotes 為原始資料源，適合用 Obsidian 管理，也可作為未來網頁 app 的內容來源。

## 入口

- ${wiki("00-入口/分類總覽", "分類總覽")}
- ${wiki("00-入口/標籤總覽", "比較標籤總覽")}
- ${wiki("00-入口/作者總覽", "作者總覽")}
- ${wiki("00-入口/出版社總覽", "出版社總覽")}
- ${wiki("00-入口/最近匯入", "最近匯入")}
- ${wiki("00-入口/關聯圖", "關聯與主題地圖")}
- ${wiki("40-Maps/怪獸科技公司需求", "怪獸科技公司需求")}
- ${wiki("40-Maps/compare_tags 標籤治理", "compare_tags 標籤治理")}
- ${wiki("40-Maps/出版資訊待補", "出版資訊覆蓋率")}
- ${wiki("40-Maps/資料庫健檢", "資料庫健檢")}

## 統計

- 書籍：${books.length}
- 書摘：${books.reduce((sum, book) => sum + book.clippingCount, 0)}
- 筆記：${books.reduce((sum, book) => sum + book.noteCount, 0)}
- 作者：${authorNames.length}
- 出版社：${publisherNames.length}
- 出版資訊已補：${completePublicationBooks.length} 本（選填）

## 主分類

${mainCategories.map((category) => `- ${wiki(`20-Categories/${category}`, category)}：${categoryCounts[category]} 本`).join("\n")}
`;

  await writeFile(path.join(options.outputDir, "00-入口", "怪獸知識庫總覽.md"), dashboard, "utf8");
  await writeFile(
    path.join(options.outputDir, "00-入口", "分類總覽.md"),
    `# 分類總覽\n\n${mainCategories.map((category) => `- ${wiki(`20-Categories/${category}`, category)}：${categoryCounts[category]} 本`).join("\n")}\n`,
    "utf8",
  );
  await writeFile(
    path.join(options.outputDir, "00-入口", "標籤總覽.md"),
    `# 比較標籤總覽\n\n${compareTags.map((tag) => `- ${wiki(`30-Tags/${tag}`, tag)}：${tagCounts[tag]} 本`).join("\n")}\n`,
    "utf8",
  );
  await writeFile(
    path.join(options.outputDir, "00-入口", "作者總覽.md"),
    `# 作者總覽\n\n${authorNames.map((author) => `- ${wiki(`35-Authors/${fileSafe(author)}`, author)}：${authorCounts[author]} 本`).join("\n")}\n`,
    "utf8",
  );
  await writeFile(
    path.join(options.outputDir, "00-入口", "出版社總覽.md"),
    `# 出版社總覽\n\n${publisherNames.length ? publisherNames.map((publisher) => `- ${wiki(`36-Publishers/${fileSafe(publisher)}`, publisher)}：${publisherCounts[publisher]} 本`).join("\n") : "- 尚未補入出版社資料"}\n`,
    "utf8",
  );
  await writeFile(
    path.join(options.outputDir, "00-入口", "最近匯入.md"),
    `# 最近匯入\n\n這裡列出最近透過匯入流程新增或補齊內容的書。若某本原本是 Knotes 空書目，補上書摘後也會列在這裡，避免被誤判為沒有匯入。\n\n${latestImportedBooks.length ? latestImportedBooks.map((book) => `- ${wiki(`10-Books/${book.fileStem}`, book.title)}：${book.author || "未知作者"} / ${book.mainCategory} / ${book.compareTags.join("、")} / ${book.clippingCount} 則書摘`).join("\n") : "- 尚無最近匯入紀錄"}\n`,
    "utf8",
  );
  await writeFile(
    path.join(options.outputDir, "00-入口", "關聯圖.md"),
    `# 關聯與主題地圖\n\n不要直接打開全域 Graph View；1159 本會變成毛線球。建議從主題地圖或單書頁的「關聯書籍」進入。\n\n## 主題地圖\n\n${topicMaps.map((topic) => `- ${wiki(`40-Maps/主題地圖/${topic.title}`, topic.title)}：${topic.description}`).join("\n")}\n\n## App 資料來源\n\n- \`90-Data/books.json\`\n- \`90-Data/relations.json\`\n- \`90-Data/graph.json\`\n\n## 使用方式\n\n1. 想找題目：先進主題地圖。\n2. 想比較一本書：從單書頁看 5-8 本關聯書。\n3. 想做網頁 app：讀 relations.json，顯示 relationType 與 reason，不要只畫線。\n`,
    "utf8",
  );
  for (const topic of topicMaps) {
    await writeFile(
      path.join(options.outputDir, "40-Maps", "主題地圖", `${fileSafe(topic.title)}.md`),
      topicMapNote(topic, books, relationsByTitle),
      "utf8",
    );
  }
  await writeFile(
    path.join(options.outputDir, "40-Maps", "怪獸科技公司需求.md"),
    `# 怪獸科技公司需求\n\n## 內容策略\n\n- 用 Knotes 原始書摘保留一手素材。\n- 用主分類建立知識庫骨架：科技商管、人文思辨、職涯成長。\n- 用比較標籤建立跨書連結，支援 podcast、文章、簡報、顧問提案的快速取材。\n\n## 後續工作流\n\n1. 校正 auto-v1-excerpt 低信心分類。\n2. 為高價值書籍補「怪獸觀點」與「可輸出題目」。\n3. 從 \`90-Data/books.json\` 與 \`90-Data/graph.json\` 建網頁 app。\n`,
    "utf8",
  );
  await writeFile(
    path.join(options.outputDir, "40-Maps", "compare_tags 標籤治理.md"),
    `# compare_tags 標籤治理\n\ncompare_tags 的目的不是描述一本書的所有內容，而是回答：這本書未來應該和哪些書放在一起比較？\n\n## 產品原則\n\n- 每本書保留 1 到 4 個 compare_tags。\n- 命中標籤必須有書名、作者、前段書摘或多處書摘證據。\n- 泛詞不能單獨成立，例如「策略」「風險」「報酬」「智慧」不應直接貼上企業戰略、投資與資本或 AI。\n- 主分類負責收納，compare_tags 負責跨書比較。\n- 沒把握時寧可少貼，不要多貼。\n\n## 建議下一版標籤層級\n\n- 領域：AI、半導體、區塊鏈、雲端、地緣政治、投資與資本。\n- 商業能力：產品策略、商業模式、企業戰略、供應鏈、數位轉型。\n- 人與組織：職涯、人性、制度設計。\n- 區域：台灣、中國、美國。\n- 歷史脈絡：科技史。\n\n## 新書進件流程\n\n1. 先讀書名、作者、書摘前 10 則。\n2. 先決定主分類，只選一個。\n3. 再選 compare_tags，最多 4 個，每個標籤都要能說出比較理由。\n4. 如果標籤只是書摘中偶然出現，不列入 compare_tags。\n5. 若需要新增標籤，先寫進本頁，再批次重建索引。\n`,
    "utf8",
  );
  const reviewBooks = books
    .filter((book) => book.classificationConfidence < 0.35)
    .toSorted((a, b) => a.classificationConfidence - b.classificationConfidence || a.title.localeCompare(b.title, "zh-Hant"))
    .slice(0, 250);
  await writeFile(
    path.join(options.outputDir, "40-Maps", "分類待校正.md"),
    `# 分類待校正\n\n這些書已用書摘語意做 auto-v1-excerpt 校正；仍列在這裡的是信心偏低，下一輪應優先人工/AI 複核的項目。\n\n${reviewBooks
      .map(
        (book) =>
          `- ${wiki(`10-Books/${book.fileStem}`, book.title)}：${book.mainCategory} / ${book.compareTags.join("、")} / confidence ${book.classificationConfidence}`,
      )
      .join("\n")}\n`,
    "utf8",
  );
  await writeFile(
    path.join(options.outputDir, "40-Maps", "出版資訊待補.md"),
    `# 出版資訊覆蓋率\n\n出版資訊是選填 enrichment，用於判斷觀點年代與外部引用，不是知識庫一致性的必要欄位。為了降低網路查詢與 token 成本，除非是高價值書或新書，不需要追求全量補齊。\n\n## 統計\n\n- 已補出版資訊：${completePublicationBooks.length} 本\n- 未補出版資訊：${missingPublicationBooks.length} 本\n\n## 未補清單\n\n${missingPublicationBooks
      .map((book) => `- ${wiki(`10-Books/${book.fileStem}`, book.title)}：${book.author || "未知作者"}`)
      .join("\n")}\n`,
    "utf8",
  );

  await writeFile(
    path.join(options.outputDir, "90-Data", "books.json"),
    `${JSON.stringify(
      books.map(({ markdown, ...book }) => book),
      null,
      2,
    )}\n`,
    "utf8",
  );
  await writeFile(path.join(options.outputDir, "90-Data", "graph.json"), `${JSON.stringify(graph, null, 2)}\n`, "utf8");
  await writeFile(path.join(options.outputDir, "90-Data", "relations.json"), `${JSON.stringify(relations, null, 2)}\n`, "utf8");

  console.log(
    JSON.stringify(
      {
        outputDir: options.outputDir,
        books: books.length,
        categoryCounts,
        tagCounts,
      },
      null,
      2,
    ),
  );
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
