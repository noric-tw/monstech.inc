"use client";

import { useDeferredValue, useMemo, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Building2,
  CalendarDays,
  GitBranch,
  Layers3,
  LibraryBig,
  Network,
  Search,
  Sparkles,
  Tags,
  UserRound,
} from "lucide-react";

import type { KnowledgeBook, KnowledgeDemoData } from "@/lib/knowledge-demo";

type Props = {
  data: KnowledgeDemoData;
};

const freshnessOptions = ["全部", "新觀點", "成熟觀點", "經典觀點", "年代待補"] as const;

function formatNumber(value: number) {
  return new Intl.NumberFormat("zh-TW").format(value);
}

function getTopEntries(counts: Record<string, number>, limit: number) {
  return Object.entries(counts).slice(0, limit);
}

function yearLabel(book: KnowledgeBook) {
  if (book.year) return `${book.year}`;
  return "年份待補";
}

export function KnowledgeDemoClient({ data }: Props) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("全部");
  const [activeTag, setActiveTag] = useState("全部");
  const [freshness, setFreshness] = useState<(typeof freshnessOptions)[number]>("全部");
  const [selectedId, setSelectedId] = useState(data.books[0]?.id ?? "");
  const deferredQuery = useDeferredValue(query.trim().toLowerCase());

  const topTags = useMemo(() => getTopEntries(data.stats.tags, 12), [data.stats.tags]);
  const categories = useMemo(() => Object.keys(data.stats.categories), [data.stats.categories]);

  const filteredBooks = useMemo(() => {
    return data.books.filter((book) => {
      const queryTarget = `${book.title} ${book.author} ${book.publisher} ${book.mainCategory} ${book.compareTags.join(" ")}`.toLowerCase();
      const matchesQuery = deferredQuery ? queryTarget.includes(deferredQuery) : true;
      const matchesCategory = category === "全部" || book.mainCategory === category;
      const matchesTag = activeTag === "全部" || book.compareTags.includes(activeTag);
      const matchesFreshness = freshness === "全部" || book.freshness === freshness;

      return matchesQuery && matchesCategory && matchesTag && matchesFreshness;
    });
  }, [activeTag, category, data.books, deferredQuery, freshness]);

  const selectedBook = useMemo(() => {
    return filteredBooks.find((book) => book.id === selectedId) ?? filteredBooks[0] ?? data.books[0];
  }, [data.books, filteredBooks, selectedId]);

  const selectedRelations = selectedBook ? data.relationsByTitle[selectedBook.title] ?? [] : [];
  const visibleBooks = filteredBooks.slice(0, 60);

  return (
    <div className="min-h-screen overflow-hidden bg-[#EEE6D8] text-[#181511]">
      <section className="relative border-b border-black/10 bg-[radial-gradient(circle_at_15%_15%,rgba(255,138,61,0.32),transparent_28%),radial-gradient(circle_at_88%_4%,rgba(31,99,216,0.2),transparent_30%),linear-gradient(135deg,#F7F0E4_0%,#E9DDCA_58%,#DCCBB0_100%)]">
        <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-black/25 to-transparent" />
        <div className="container-shell grid gap-10 py-16 lg:grid-cols-[1.05fr_0.95fr] lg:items-end lg:py-20">
          <div>
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-black/10 bg-white/55 px-4 py-2 text-xs font-semibold uppercase tracking-[0.28em] text-[#6F3B1A] shadow-sm">
              <LibraryBig className="h-4 w-4" />
              Monster Knowledge OS Demo
            </div>
            <h1 className="max-w-4xl text-5xl font-semibold leading-[0.95] tracking-[-0.05em] text-[#17130E] md:text-7xl">
              把 1159 本書變成可搜尋、可比較、可長大的知識產品。
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-[#5D5448]">
              這不是 Notion 表格的替代品，而是給 Obsidian 與未來網頁 app 的閱讀介面原型：先看書、作者、年份、分類與比較標籤，再進入跨書脈絡。
            </p>
          </div>

          <div className="rounded-[2rem] border border-black/10 bg-[#181511] p-5 text-white shadow-2xl shadow-black/20">
            <div className="grid grid-cols-2 gap-3">
              <Metric label="書籍" value={formatNumber(data.stats.totalBooks)} icon={<BookOpen className="h-5 w-5" />} />
              <Metric label="作者索引" value={formatNumber(data.stats.authors)} icon={<UserRound className="h-5 w-5" />} />
              <Metric label="有出版年" value={formatNumber(data.stats.withPublicationYear)} icon={<CalendarDays className="h-5 w-5" />} />
              <Metric label="跨書關聯" value={formatNumber(Object.values(data.relationsByTitle).reduce((sum, items) => sum + items.length, 0))} icon={<Network className="h-5 w-5" />} />
            </div>
            <div className="mt-5 rounded-[1.5rem] border border-white/10 bg-white/[0.06] p-5">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#F9D8B5]">
                <Sparkles className="h-4 w-4" />
                Demo 操作邏輯
              </div>
              <p className="mt-3 text-sm leading-7 text-white/72">
                左側縮小範圍，中間挑書，右側看 metadata、AI 摘要槽位與跨書比較。未來丟新書摘進來時，就沿用同一套分類與比較標籤檢核。
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="container-shell py-8">
        <div className="grid gap-4 lg:grid-cols-5">
          {data.themes.map((theme) => (
            <button
              key={theme.id}
              type="button"
              onClick={() => {
                setActiveTag(theme.tags[0] ?? "全部");
                setCategory("全部");
              }}
              className="group rounded-[1.5rem] border border-black/10 bg-white/60 p-5 text-left shadow-sm transition hover:-translate-y-1 hover:bg-white hover:shadow-xl hover:shadow-black/10"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="rounded-full bg-[#181511] px-3 py-1 text-xs font-semibold text-white">{formatNumber(theme.count)} 本</span>
                <ArrowRight className="h-4 w-4 text-black/30 transition group-hover:translate-x-1 group-hover:text-black" />
              </div>
              <h2 className="mt-4 text-lg font-semibold tracking-[-0.02em]">{theme.title}</h2>
              <p className="mt-2 text-sm leading-6 text-[#6B6258]">{theme.description}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {theme.tags.slice(0, 3).map((tag) => (
                  <span key={tag} className="rounded-full border border-black/10 px-2.5 py-1 text-xs text-[#5D5448]">
                    {tag}
                  </span>
                ))}
              </div>
            </button>
          ))}
        </div>
      </section>

      <section className="container-shell grid gap-6 pb-16 lg:grid-cols-[280px_minmax(0,1fr)_360px]">
        <aside className="h-fit rounded-[2rem] border border-black/10 bg-[#FCF8F0]/90 p-5 shadow-sm lg:sticky lg:top-24">
          <label className="flex items-center gap-2 rounded-full border border-black/10 bg-white px-4 py-3 text-sm text-[#6B6258]">
            <Search className="h-4 w-4" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="搜尋書名、作者、出版社、標籤"
              className="min-w-0 flex-1 bg-transparent text-[#181511] outline-none placeholder:text-[#8B8175]"
            />
          </label>

          <FilterBlock title="主分類" icon={<Layers3 className="h-4 w-4" />}>
            <FilterButton active={category === "全部"} onClick={() => setCategory("全部")}>
              全部
            </FilterButton>
            {categories.map((item) => (
              <FilterButton key={item} active={category === item} onClick={() => setCategory(item)}>
                {item} <span className="text-black/40">{data.stats.categories[item]}</span>
              </FilterButton>
            ))}
          </FilterBlock>

          <FilterBlock title="比較標籤" icon={<Tags className="h-4 w-4" />}>
            <FilterButton active={activeTag === "全部"} onClick={() => setActiveTag("全部")}>
              全部
            </FilterButton>
            {topTags.map(([tag, count]) => (
              <FilterButton key={tag} active={activeTag === tag} onClick={() => setActiveTag(tag)}>
                {tag} <span className="text-black/40">{count}</span>
              </FilterButton>
            ))}
          </FilterBlock>

          <FilterBlock title="年份視角" icon={<CalendarDays className="h-4 w-4" />}>
            {freshnessOptions.map((option) => (
              <FilterButton key={option} active={freshness === option} onClick={() => setFreshness(option)}>
                {option}
              </FilterButton>
            ))}
          </FilterBlock>
        </aside>

        <main className="min-w-0">
          <div className="mb-5 grid gap-3 md:grid-cols-4">
            {data.stats.yearBuckets.map((bucket) => (
              <div key={bucket.label} className="rounded-[1.25rem] border border-black/10 bg-white/55 p-4">
                <div className="text-2xl font-semibold tracking-[-0.04em]">{formatNumber(bucket.count)}</div>
                <div className="mt-1 text-sm font-semibold">{bucket.label}</div>
                <p className="mt-2 text-xs leading-5 text-[#6B6258]">{bucket.description}</p>
              </div>
            ))}
          </div>

          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-sm uppercase tracking-[0.24em] text-[#8B4D1E]">Library</p>
              <h2 className="mt-1 text-3xl font-semibold tracking-[-0.04em]">目前篩選 {formatNumber(filteredBooks.length)} 本</h2>
            </div>
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setCategory("全部");
                setActiveTag("全部");
                setFreshness("全部");
              }}
              className="rounded-full border border-black/10 bg-white/60 px-4 py-2 text-sm font-semibold transition hover:bg-white"
            >
              清除篩選
            </button>
          </div>

          <div className="grid gap-3">
            {visibleBooks.map((book) => (
              <button
                key={book.id}
                type="button"
                onClick={() => setSelectedId(book.id)}
                className={
                  selectedBook?.id === book.id
                    ? "rounded-[1.5rem] border border-[#1F63D8]/50 bg-white p-5 text-left shadow-xl shadow-[#1F63D8]/10"
                    : "rounded-[1.5rem] border border-black/10 bg-white/55 p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:bg-white hover:shadow-lg hover:shadow-black/10"
                }
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-[#181511] px-2.5 py-1 text-xs font-semibold text-white">{book.mainCategory}</span>
                      <span className="rounded-full border border-black/10 px-2.5 py-1 text-xs text-[#6B6258]">{book.freshness}</span>
                      <span className="rounded-full border border-black/10 px-2.5 py-1 text-xs text-[#6B6258]">{yearLabel(book)}</span>
                    </div>
                    <h3 className="mt-3 line-clamp-2 text-2xl font-semibold tracking-[-0.03em]">{book.title}</h3>
                    <p className="mt-2 text-sm text-[#6B6258]">{book.author}</p>
                  </div>
                  <div className="shrink-0 text-right text-sm text-[#6B6258]">
                    <div>{book.clippingCount} 書摘</div>
                    <div>{book.noteCount} 筆記</div>
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  {book.compareTags.slice(0, 5).map((tag) => (
                    <span key={tag} className="rounded-full bg-[#EFE6D7] px-3 py-1 text-xs font-semibold text-[#5D3B23]">
                      {tag}
                    </span>
                  ))}
                </div>
              </button>
            ))}
          </div>
        </main>

        <aside className="h-fit rounded-[2rem] border border-black/10 bg-[#181511] p-5 text-white shadow-2xl shadow-black/20 lg:sticky lg:top-24">
          {selectedBook ? (
            <>
              <div className="rounded-[1.5rem] border border-white/10 bg-white/[0.06] p-5">
                <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-[#F9D8B5]">
                  <BookOpen className="h-4 w-4" />
                  Selected Book
                </div>
                <h2 className="text-3xl font-semibold leading-tight tracking-[-0.04em]">{selectedBook.title}</h2>
                <div className="mt-5 grid gap-3 text-sm text-white/72">
                  <MetaRow icon={<UserRound className="h-4 w-4" />} label="作者" value={selectedBook.author} />
                  <MetaRow icon={<Building2 className="h-4 w-4" />} label="出版社" value={selectedBook.publisher} />
                  <MetaRow icon={<CalendarDays className="h-4 w-4" />} label="出版年" value={yearLabel(selectedBook)} />
                  <MetaRow icon={<Tags className="h-4 w-4" />} label="分類" value={selectedBook.mainCategory} />
                </div>
              </div>

              <div className="mt-4 rounded-[1.5rem] border border-[#49D6E5]/20 bg-[#49D6E5]/10 p-5">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#8DF2FF]">
                  <Sparkles className="h-4 w-4" />
                  AI 摘要與產品槽位
                </div>
                <p className="mt-3 text-sm leading-7 text-white/72">
                  Demo 先保留「書摘原文與筆記」入口；正式版可在這裡生成：核心觀點、適用情境、可能過時處、可與哪些書比較。
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {selectedBook.compareTags.map((tag) => (
                    <span key={tag} className="rounded-full border border-white/10 bg-white/10 px-3 py-1 text-xs">
                      {tag}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-4 rounded-[1.5rem] border border-white/10 bg-white/[0.06] p-5">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#F9D8B5]">
                  <GitBranch className="h-4 w-4" />
                  跨書比較
                </div>
                <div className="mt-4 space-y-3">
                  {selectedRelations.length ? (
                    selectedRelations.map((relation) => (
                      <button
                        key={`${relation.source}-${relation.target}`}
                        type="button"
                        onClick={() => {
                          const next = data.books.find((book) => book.title === relation.target);
                          if (next) setSelectedId(next.id);
                        }}
                        className="w-full rounded-2xl border border-white/10 bg-black/20 p-4 text-left transition hover:border-[#49D6E5]/40 hover:bg-white/10"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <span className="line-clamp-1 text-sm font-semibold">{relation.target}</span>
                          <span className="shrink-0 rounded-full bg-white/10 px-2 py-0.5 text-xs">w{relation.weight}</span>
                        </div>
                        <p className="mt-2 text-xs leading-5 text-white/60">{relation.reason}</p>
                      </button>
                    ))
                  ) : (
                    <p className="text-sm leading-6 text-white/60">這本書目前沒有足夠的關聯資料，正式版會改用書摘語意補強。</p>
                  )}
                </div>
              </div>
            </>
          ) : null}
        </aside>
      </section>
    </div>
  );
}

function Metric({ label, value, icon }: { label: string; value: string; icon: React.ReactNode }) {
  return (
    <div className="rounded-[1.35rem] border border-white/10 bg-white/[0.06] p-4">
      <div className="text-[#49D6E5]">{icon}</div>
      <div className="mt-4 text-3xl font-semibold tracking-[-0.04em]">{value}</div>
      <div className="mt-1 text-sm text-white/58">{label}</div>
    </div>
  );
}

function FilterBlock({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="mt-6">
      <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-[#5D5448]">
        {icon}
        {title}
      </div>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

function FilterButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={
        active
          ? "rounded-full bg-[#181511] px-3 py-1.5 text-sm font-semibold text-white"
          : "rounded-full border border-black/10 bg-white/55 px-3 py-1.5 text-sm text-[#5D5448] transition hover:bg-white"
      }
    >
      {children}
    </button>
  );
}

function MetaRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3">
      <div className="text-white/40">{icon}</div>
      <div className="w-14 shrink-0 text-white/40">{label}</div>
      <div className="min-w-0 flex-1 truncate text-white/78">{value || "待補"}</div>
    </div>
  );
}
