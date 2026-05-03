import fs from "node:fs";
import path from "node:path";

export type KnowledgeBook = {
  id: string;
  title: string;
  author: string;
  publisher: string;
  published: string;
  year: number | null;
  mainCategory: string;
  compareTags: string[];
  clippingCount: number;
  noteCount: number;
  contentScore: number;
  freshness: "新觀點" | "成熟觀點" | "經典觀點" | "年代待補";
  fileStem: string;
};

export type KnowledgeRelation = {
  source: string;
  target: string;
  weight: number;
  relationType: string;
  reason: string;
  sharedTags: string[];
};

export type KnowledgeTheme = {
  id: string;
  title: string;
  description: string;
  tags: string[];
  count: number;
};

export type KnowledgeDemoData = {
  books: KnowledgeBook[];
  relationsByTitle: Record<string, KnowledgeRelation[]>;
  stats: {
    totalBooks: number;
    withPublicationYear: number;
    withPublisher: number;
    authors: number;
    publishers: number;
    categories: Record<string, number>;
    tags: Record<string, number>;
    yearBuckets: Array<{
      label: string;
      description: string;
      count: number;
    }>;
  };
  themes: KnowledgeTheme[];
};

type RawBook = {
  id?: string;
  title?: string;
  author?: string;
  publisher?: string;
  published?: string;
  mainCategory?: string;
  compareTags?: string[];
  clippingCount?: number;
  noteCount?: number;
  fileStem?: string;
};

type RawRelation = {
  source?: string;
  target?: string;
  weight?: number;
  relationType?: string;
  reason?: string;
  sharedTags?: string[];
};

const DATA_DIR = path.join(process.cwd(), "imports", "monster-knowledge-obsidian", "90-Data");

function readJson<T>(fileName: string): T {
  const filePath = path.join(DATA_DIR, fileName);
  return JSON.parse(fs.readFileSync(filePath, "utf8")) as T;
}

function extractYear(value: string | undefined): number | null {
  const match = value?.match(/\b(19|20)\d{2}\b/);
  return match ? Number(match[0]) : null;
}

function getFreshness(year: number | null): KnowledgeBook["freshness"] {
  if (!year) return "年代待補";
  if (year >= 2023) return "新觀點";
  if (year >= 2016) return "成熟觀點";
  return "經典觀點";
}

function countBy<T extends string>(items: T[]): Record<T, number> {
  return items.reduce(
    (counts, item) => {
      counts[item] = (counts[item] ?? 0) + 1;
      return counts;
    },
    {} as Record<T, number>,
  );
}

function sortCounts(counts: Record<string, number>): Record<string, number> {
  return Object.fromEntries(Object.entries(counts).sort(([keyA, valueA], [keyB, valueB]) => valueB - valueA || keyA.localeCompare(keyB, "zh-Hant")));
}

function uniqueFilled(values: string[]) {
  return new Set(values.map((value) => value.trim()).filter(Boolean)).size;
}

const themeDefinitions = [
  {
    id: "ai-platform",
    title: "AI 商業化與平台權力",
    description: "看 AI 如何從技術能力變成入口、分發與平台規則。",
    tags: ["AI", "平台權力", "產品策略", "企業戰略"],
  },
  {
    id: "chips-supply",
    title: "半導體與供應鏈",
    description: "追蹤晶片、台灣、地緣政治與供應鏈韌性的交會。",
    tags: ["半導體", "供應鏈", "台灣", "地緣政治"],
  },
  {
    id: "business-model",
    title: "商業模式與產品策略",
    description: "把飛輪、定價、護城河與組織選擇放在一起比較。",
    tags: ["商業模式", "產品策略", "企業戰略", "投資與資本"],
  },
  {
    id: "work-growth",
    title: "職涯與能力系統",
    description: "整理個人成長、管理、學習與 AI 時代工作方式。",
    tags: ["職涯", "人性", "制度設計", "產品策略"],
  },
  {
    id: "human-systems",
    title: "人性、制度與社會思辨",
    description: "用心理、文化與制度設計解釋組織和市場行為。",
    tags: ["人性", "制度設計", "科技史", "地緣政治"],
  },
];

export function getKnowledgeDemoData(): KnowledgeDemoData {
  const rawBooks = readJson<RawBook[]>("books.json");
  const rawRelations = readJson<RawRelation[]>("relations.json");

  const books = rawBooks
    .map((book) => {
      const year = extractYear(book.published);
      const clippingCount = book.clippingCount ?? 0;
      const noteCount = book.noteCount ?? 0;

      return {
        id: book.id ?? book.title ?? "untitled",
        title: book.title?.trim() || "未命名書籍",
        author: book.author?.trim() || "作者待補",
        publisher: book.publisher?.trim() || "出版社待補",
        published: book.published?.trim() || "",
        year,
        mainCategory: book.mainCategory?.trim() || "未分類",
        compareTags: Array.isArray(book.compareTags) ? book.compareTags.filter(Boolean) : [],
        clippingCount,
        noteCount,
        contentScore: clippingCount + noteCount,
        freshness: getFreshness(year),
        fileStem: book.fileStem?.trim() || book.title?.trim() || "untitled",
      } satisfies KnowledgeBook;
    })
    .sort((a, b) => b.contentScore - a.contentScore || a.title.localeCompare(b.title, "zh-Hant"));

  const bookTitles = new Set(books.map((book) => book.title));
  const relationsByTitle: Record<string, KnowledgeRelation[]> = {};

  rawRelations
    .filter((relation) => relation.source && relation.target && bookTitles.has(relation.source) && bookTitles.has(relation.target))
    .sort((a, b) => (b.weight ?? 0) - (a.weight ?? 0))
    .forEach((relation) => {
      const source = relation.source as string;
      const current = relationsByTitle[source] ?? [];
      if (current.length >= 8) return;

      current.push({
        source,
        target: relation.target as string,
        weight: relation.weight ?? 0,
        relationType: relation.relationType?.trim() || "關聯閱讀",
        reason: relation.reason?.trim() || "依分類與比較標籤推定關聯",
        sharedTags: Array.isArray(relation.sharedTags) ? relation.sharedTags.filter(Boolean) : [],
      });
      relationsByTitle[source] = current;
    });

  const categories = sortCounts(countBy(books.map((book) => book.mainCategory)));
  const tags = sortCounts(countBy(books.flatMap((book) => book.compareTags)));
  const withPublicationYear = books.filter((book) => book.year).length;
  const withPublisher = books.filter((book) => book.publisher !== "出版社待補").length;

  const yearBuckets = [
    {
      label: "2023-2026 新觀點",
      description: "適合看 AI、後疫情工作法、近年科技趨勢。",
      count: books.filter((book) => (book.year ?? 0) >= 2023).length,
    },
    {
      label: "2016-2022 成熟觀點",
      description: "平台、數位轉型、管理與商業模式的主幹材料。",
      count: books.filter((book) => book.year && book.year >= 2016 && book.year <= 2022).length,
    },
    {
      label: "2015 以前經典",
      description: "用來建立底層模型，但需要標記哪些觀點可能過時。",
      count: books.filter((book) => book.year && book.year <= 2015).length,
    },
    {
      label: "年代待補",
      description: "後續出版資訊 enrichment 優先處理這批。",
      count: books.filter((book) => !book.year).length,
    },
  ];

  const themes = themeDefinitions.map((theme) => ({
    ...theme,
    count: books.filter((book) => book.compareTags.some((tag) => theme.tags.includes(tag))).length,
  }));

  return {
    books,
    relationsByTitle,
    stats: {
      totalBooks: books.length,
      withPublicationYear,
      withPublisher,
      authors: uniqueFilled(books.map((book) => book.author).filter((author) => author !== "作者待補")),
      publishers: uniqueFilled(books.map((book) => book.publisher).filter((publisher) => publisher !== "出版社待補")),
      categories,
      tags,
      yearBuckets,
    },
    themes,
  };
}
