"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BadgeCheck,
  BarChart3,
  BellRing,
  Bookmark,
  CircleDot,
  Command,
  Filter,
  Globe2,
  LayoutDashboard,
  LoaderCircle,
  Megaphone,
  Radio,
  SearchCheck,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  UsersRound,
} from "lucide-react";

import { cn } from "@/lib/utils";
import type { ContentImpactItem, DashboardSnapshot, FunnelStage, IntegrationStatus } from "@/types/dashboard";

type ViewMode = "all" | "hot" | "conversion";
type SourceResponse = {
  ok: boolean;
  generatedAt: string;
  source: "mock" | "hybrid" | "live";
  snapshot: DashboardSnapshot;
  providers?: Array<{
    key: string;
    mode: "mock" | "configured" | "live";
    hasCredentials: boolean;
    hasImportFile: boolean;
    lastSyncedAt?: string;
  }>;
};

const stageLabel: Record<FunnelStage, string> = {
  awareness: "觸及",
  engagement: "互動",
  conversion: "轉換",
  retention: "留存",
};

const statusLabel: Record<ContentImpactItem["status"], string> = {
  hot: "熱門",
  steady: "穩定",
  watch: "待觀察",
};

function formatCurrency(value: number) {
  return `NT$ ${value.toLocaleString()}`;
}

function formatTime(value: string) {
  return value.replace("T", " ").replace("+08:00", " GMT+8");
}

function StatBadge({
  label,
  value,
  tone = "cyan",
}: {
  label: string;
  value: string;
  tone?: "cyan" | "amber" | "green";
}) {
  const toneClass =
    tone === "amber"
      ? "border-[#7b5320] bg-[#2a1d11] text-[#f7c585]"
      : tone === "green"
        ? "border-[#254739] bg-[#11271f] text-[#80d6af]"
        : "border-[#1e4650] bg-[#0d2129] text-[#7bd7e7]";

  return (
    <div className={cn("rounded-full border px-3 py-2 text-xs font-medium tracking-[0.18em] uppercase", toneClass)}>
      <span className="mr-2 opacity-70">{label}</span>
      <span>{value}</span>
    </div>
  );
}

function Panel({
  title,
  eyebrow,
  description,
  children,
  className,
  action,
}: {
  title: string;
  eyebrow: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
  action?: React.ReactNode;
}) {
  return (
    <section className={cn("rounded-[2rem] border border-white/8 bg-[rgba(8,14,26,0.82)] p-5 shadow-[0_18px_60px_rgba(0,0,0,0.28)] backdrop-blur-xl", className)}>
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.34em] text-[#6f88a8]">{eyebrow}</p>
          <h2 className="mt-2 font-[var(--font-serif-tc)] text-[1.9rem] leading-tight text-[#f5f1e8]">{title}</h2>
          {description ? <p className="mt-2 max-w-3xl text-sm leading-7 text-[#95a6bf]">{description}</p> : null}
        </div>
        {action}
      </div>
      <div className="mt-5">{children}</div>
    </section>
  );
}

function MiniLine({ values, color }: { values: number[]; color: string }) {
  const max = Math.max(...values);
  const min = Math.min(...values);
  const points = values
    .map((value, index) => {
      const x = (index / Math.max(values.length - 1, 1)) * 100;
      const normalized = max === min ? 0.5 : (value - min) / (max - min);
      const y = 100 - normalized * 78;
      return `${x},${y}`;
    })
    .join(" ");

  return (
    <svg viewBox="0 0 100 100" className="h-14 w-full">
      <polyline fill="none" stroke={color} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" points={points} />
    </svg>
  );
}

export function OperationsDashboard() {
  const [snapshot, setSnapshot] = useState<DashboardSnapshot | null>(null);
  const [generatedAt, setGeneratedAt] = useState("");
  const [sourceMode, setSourceMode] = useState<"mock" | "hybrid" | "live">("mock");
  const [loading, setLoading] = useState(true);
  const [selectedPlatform, setSelectedPlatform] = useState("全部");
  const [selectedView, setSelectedView] = useState<ViewMode>("all");
  const [selectedContentId, setSelectedContentId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadSnapshot() {
      setLoading(true);
      const response = await fetch("/api/dashboard", { cache: "no-store" });
      const data = (await response.json()) as SourceResponse;

      if (!active) {
        return;
      }

      setSnapshot(data.snapshot);
      setGeneratedAt(data.generatedAt);
      setSourceMode(data.source);
      setSelectedContentId(data.snapshot.topContent[0]?.id ?? null);
      setLoading(false);
    }

    void loadSnapshot();

    return () => {
      active = false;
    };
  }, []);

  const platforms = useMemo(() => {
    if (!snapshot) {
      return ["全部"];
    }

    return ["全部", ...new Set(snapshot.topContent.map((item) => item.platform))];
  }, [snapshot]);

  const filteredContent = useMemo(() => {
    if (!snapshot) {
      return [];
    }

    return snapshot.topContent.filter((item) => {
      const platformMatch = selectedPlatform === "全部" || item.platform === selectedPlatform;
      const viewMatch =
        selectedView === "all" ||
        (selectedView === "hot" && item.status === "hot") ||
        (selectedView === "conversion" && item.funnelStage === "conversion");

      return platformMatch && viewMatch;
    });
  }, [selectedPlatform, selectedView, snapshot]);

  const selectedContent =
    filteredContent.find((item) => item.id === selectedContentId) ??
    snapshot?.topContent.find((item) => item.id === selectedContentId) ??
    filteredContent[0] ??
    snapshot?.topContent[0] ??
    null;

  const maxTraffic = Math.max(...(snapshot?.dailyImpact.map((item) => item.traffic) ?? [1]));
  const maxRevenue = Math.max(...(snapshot?.dailyImpact.map((item) => item.revenue) ?? [1]));
  const maxGain = Math.max(...(snapshot?.subscriberSeries.map((item) => item.gained) ?? [1]));

  if (loading || !snapshot) {
    return (
      <div className="min-h-screen bg-[#060b14] px-6 py-10 text-[#f5f1e8]">
        <div className="mx-auto flex min-h-[80vh] max-w-7xl items-center justify-center rounded-[2rem] border border-white/10 bg-[rgba(11,18,31,0.92)] shadow-[0_24px_80px_rgba(0,0,0,0.4)]">
          <div className="flex items-center gap-3 text-lg">
            <LoaderCircle className="h-6 w-6 animate-spin text-[#7bd7e7]" />
            正在建立怪獸科技內部戰情室...
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#060b14] text-[#f5f1e8]">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_12%_10%,rgba(104,195,205,0.18),transparent_28%),radial-gradient(circle_at_88%_14%,rgba(193,128,56,0.16),transparent_22%),linear-gradient(180deg,#060b14_0%,#07101d_48%,#08111a_100%)]" />
      <div className="relative mx-auto max-w-[1600px] px-4 py-4 sm:px-6 lg:px-8">
        <div className="grid gap-6 xl:grid-cols-[290px_minmax(0,1fr)]">
          <aside className="rounded-[2.2rem] border border-white/10 bg-[linear-gradient(180deg,rgba(14,23,39,0.98)_0%,rgba(9,16,28,0.98)_100%)] p-5 shadow-[0_20px_80px_rgba(0,0,0,0.38)]">
            <div className="rounded-[1.7rem] border border-white/8 bg-[linear-gradient(135deg,rgba(123,215,231,0.16),rgba(255,255,255,0.04))] p-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.36em] text-[#7bd7e7]">Internal System</p>
              <h1 className="mt-3 font-[var(--font-serif-tc)] text-[2rem] leading-tight text-[#f5f1e8]">Monster Tech Ops Center</h1>
              <p className="mt-3 text-sm leading-7 text-[#9fb0c8]">
                與官網完全分離的內部營運系統，只給你自己看內容、流量、訂閱、廣告與下一步決策。
              </p>
            </div>

            <div className="mt-5 space-y-3">
              {[
                { icon: LayoutDashboard, label: "營運總覽", helper: "全渠道對照" },
                { icon: Radio, label: "內容戰情室", helper: "找出值得重做的主題" },
                { icon: UsersRound, label: "訂閱與名單", helper: "觀察成長與流失" },
                { icon: Megaphone, label: "廣告放大決策", helper: "只加碼已驗證內容" },
              ].map((item, index) => {
                const Icon = item.icon;

                return (
                  <div
                    key={item.label}
                    className={cn(
                      "rounded-[1.4rem] border px-4 py-4",
                      index === 0 ? "border-[#2f5962] bg-[#0d2028]" : "border-white/8 bg-white/3",
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <div className="rounded-2xl bg-white/8 p-3">
                        <Icon className="h-5 w-5 text-[#90dde7]" />
                      </div>
                      <div>
                        <p className="font-medium text-[#f5f1e8]">{item.label}</p>
                        <p className="mt-1 text-sm text-[#8fa1ba]">{item.helper}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-5 rounded-[1.6rem] border border-[#4c3820] bg-[linear-gradient(180deg,#19120a_0%,#100d08_100%)] p-4">
              <div className="flex items-center gap-2 text-[#f0be83]">
                <ShieldCheck className="h-4 w-4" />
                <p className="text-sm font-semibold">內部模式</p>
              </div>
              <p className="mt-3 text-sm leading-7 text-[#c8b08f]">
                目前以原型資料呈現，但權限已經處理好後，下一步就是把真實資料接進同一套系統。
              </p>
            </div>
          </aside>

          <main className="space-y-6">
            <section className="rounded-[2.2rem] border border-white/10 bg-[rgba(9,15,27,0.88)] p-5 shadow-[0_20px_80px_rgba(0,0,0,0.3)] backdrop-blur-xl">
              <div className="flex flex-col gap-6 xl:flex-row xl:items-start xl:justify-between">
                <div className="max-w-4xl">
                  <div className="flex flex-wrap gap-2">
                    <StatBadge
                      label="mode"
                      value={sourceMode === "mock" ? "prototype" : sourceMode === "hybrid" ? "hybrid sync" : "live sync"}
                    />
                    <StatBadge label="updated" value={formatTime(generatedAt)} tone="amber" />
                    <StatBadge label="visibility" value="private admin" tone="green" />
                  </div>
                  <h2 className="mt-5 font-[var(--font-serif-tc)] text-[3.2rem] leading-[1.04] text-[#f5f1e8]">
                    這不是官網頁面，而是你的內部營運決策系統
                  </h2>
                  <p className="mt-4 max-w-3xl text-base leading-8 text-[#9cb0c7]">
                    我已經把內容發佈、自然搜尋、社群導流、訂閱名單、廣告與營收拉進同一套介面。接下來你看的不是單一平台報表，而是跨平台的營運判斷。
                  </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  {[
                    {
                      icon: Sparkles,
                      title: "最值得再策展",
                      value: selectedContent?.title ?? "暫無內容",
                    },
                    {
                      icon: BellRing,
                      title: "下一個高優先行動",
                      value: snapshot.actionPlan[0]?.title ?? "待整理",
                    },
                  ].map((item) => {
                    const Icon = item.icon;

                    return (
                      <div key={item.title} className="rounded-[1.5rem] border border-white/8 bg-[rgba(255,255,255,0.03)] p-4">
                        <div className="flex items-center gap-3">
                          <div className="rounded-2xl bg-white/6 p-3">
                            <Icon className="h-5 w-5 text-[#7bd7e7]" />
                          </div>
                          <div>
                            <p className="text-sm text-[#8da0b9]">{item.title}</p>
                            <p className="mt-2 max-w-xs text-sm leading-6 text-[#f5f1e8]">{item.value}</p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="mt-6 grid gap-4 md:grid-cols-2 2xl:grid-cols-4">
                {snapshot.kpis.map((kpi, index) => (
                  <div key={kpi.label} className="rounded-[1.7rem] border border-white/8 bg-[linear-gradient(180deg,rgba(255,255,255,0.04)_0%,rgba(255,255,255,0.02)_100%)] p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm text-[#8fa1ba]">{kpi.label}</p>
                        <p className="mt-3 text-[2.4rem] font-semibold tracking-tight text-[#f5f1e8]">{kpi.value}</p>
                      </div>
                      <span className="rounded-full border border-[#224439] bg-[#12281f] px-3 py-1 text-sm font-semibold text-[#80d6af]">
                        {kpi.delta}
                      </span>
                    </div>
                    <p className="mt-3 min-h-[3.5rem] text-sm leading-7 text-[#8ea2bb]">{kpi.helper}</p>
                    <MiniLine values={kpi.sparkline} color={index % 2 === 0 ? "#7bd7e7" : "#f0be83"} />
                  </div>
                ))}
              </div>
            </section>

            <div className="grid gap-6 2xl:grid-cols-[1.25fr_0.9fr]">
              <Panel
                eyebrow="Signal Map"
                title="發文節奏與成效波峰"
                description="藍色看流量、金色看營收、下方點位是發文數。這塊用來快速判斷哪天的內容節奏真的推動了成效。"
              >
                <div className="rounded-[1.6rem] border border-white/8 bg-[linear-gradient(180deg,rgba(255,255,255,0.03)_0%,rgba(255,255,255,0.015)_100%)] p-5">
                  <div className="grid h-[330px] grid-cols-10 items-end gap-3">
                    {snapshot.dailyImpact.map((point) => (
                      <div key={point.date} className="flex h-full items-end gap-1">
                        <div
                          className="flex-1 rounded-t-[1rem] bg-[linear-gradient(180deg,#84e3ee_0%,#2c8ea1_100%)]"
                          style={{ height: `${Math.max((point.traffic / maxTraffic) * 100, 10)}%` }}
                        />
                        <div
                          className="flex-1 rounded-t-[1rem] bg-[linear-gradient(180deg,#efc58f_0%,#9e6331_100%)]"
                          style={{ height: `${Math.max((point.revenue / maxRevenue) * 100, 8)}%` }}
                        />
                      </div>
                    ))}
                  </div>
                  <div className="mt-4 grid grid-cols-10 gap-3 text-center">
                    {snapshot.dailyImpact.map((point) => (
                      <div key={`${point.date}-stamp`} className="space-y-2">
                        <p className="text-xs text-[#8fa1ba]">{point.date}</p>
                        <div className="mx-auto inline-flex min-w-10 items-center justify-center rounded-full border border-white/10 bg-[#0f1728] px-3 py-2 text-xs font-semibold text-[#f5f1e8]">
                          {point.publishedCount}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-5 grid gap-4 md:grid-cols-3">
                  {snapshot.sourceBreakdown.slice(0, 3).map((item) => (
                    <div key={item.source} className="rounded-[1.45rem] border border-white/8 bg-[#0b1424] p-4">
                      <p className="text-sm text-[#8ea2bb]">{item.source}</p>
                      <p className="mt-2 text-[1.9rem] font-semibold tracking-tight text-[#f5f1e8]">{item.sessions.toLocaleString()}</p>
                      <p className="mt-2 text-sm leading-7 text-[#90a4bd]">
                        {formatCurrency(item.revenue)} / 名單 {item.leads.toLocaleString()} / CVR {item.conversionRate.toFixed(1)}%
                      </p>
                    </div>
                  ))}
                </div>
              </Panel>

              <Panel
                eyebrow="Content Inspector"
                title="互動式內容檢視器"
                description="點左下方任一內容，右側這張卡就會切到該內容的完整貢獻與下一步做法。"
                action={
                  <div className="flex items-center gap-2 rounded-full border border-[#1d4851] bg-[#0b1f26] px-4 py-2 text-sm text-[#7bd7e7]">
                    <Command className="h-4 w-4" />
                    內容決策模式
                  </div>
                }
              >
                {selectedContent ? (
                  <motion.div
                    key={selectedContent.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.24 }}
                    className="rounded-[1.7rem] border border-white/8 bg-[linear-gradient(180deg,#0d1728_0%,#0a1322_100%)] p-5"
                  >
                    <div className="flex flex-wrap gap-2">
                      <StatBadge label="platform" value={selectedContent.platform} />
                      <StatBadge label="stage" value={stageLabel[selectedContent.funnelStage]} tone="amber" />
                      <StatBadge label="status" value={statusLabel[selectedContent.status]} tone="green" />
                    </div>
                    <h3 className="mt-4 font-[var(--font-serif-tc)] text-[2rem] leading-tight text-[#f5f1e8]">{selectedContent.title}</h3>
                    <p className="mt-3 text-sm leading-7 text-[#98a9c0]">
                      這篇內容屬於 <span className="text-[#f5f1e8]">{selectedContent.campaign}</span>，目前最適合的下一步是把它整理成更長尾的策展內容，並建立再行銷素材。
                    </p>

                    <div className="mt-5 grid gap-3 sm:grid-cols-2">
                      {[
                        { label: "觀看", value: selectedContent.views.toLocaleString() },
                        { label: "點擊", value: selectedContent.clicks.toLocaleString() },
                        { label: "直接營收", value: formatCurrency(selectedContent.sales) },
                        { label: "輔助營收", value: formatCurrency(selectedContent.assistedRevenue) },
                        { label: "訂閱", value: selectedContent.subscribers.toLocaleString() },
                        { label: "互動率", value: `${selectedContent.engagementRate.toFixed(1)}%` },
                      ].map((metric) => (
                        <div key={metric.label} className="rounded-[1.2rem] border border-white/8 bg-white/3 px-4 py-4">
                          <p className="text-sm text-[#8ea2bb]">{metric.label}</p>
                          <p className="mt-2 text-2xl font-semibold text-[#f5f1e8]">{metric.value}</p>
                        </div>
                      ))}
                    </div>

                    <div className="mt-5 rounded-[1.3rem] border border-[#3f2e1a] bg-[#161008] px-4 py-4 text-sm leading-7 text-[#d9c19f]">
                      建議：把這個題材延伸成教學文章 + 電子報專題，再拿去做 Meta 暖流量再行銷，會比從零測新題目更穩。
                    </div>
                  </motion.div>
                ) : null}
              </Panel>
            </div>

            <div className="grid gap-6 2xl:grid-cols-[1.15fr_1fr]">
              <Panel
                eyebrow="Content Command"
                title="熱門內容指揮台"
                description="這裡不是靜態表格，而是可以切換視角、切平台、逐篇檢查要不要重做或加碼的內容面板。"
                action={
                  <div className="flex flex-wrap gap-2">
                    {[
                      { key: "all", label: "全部內容" },
                      { key: "hot", label: "只看熱門" },
                      { key: "conversion", label: "只看高轉換" },
                    ].map((item) => (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => setSelectedView(item.key as ViewMode)}
                        className={cn(
                          "rounded-full border px-4 py-2 text-sm transition",
                          selectedView === item.key
                            ? "border-[#3b6e78] bg-[#0f222a] text-[#7bd7e7]"
                            : "border-white/8 bg-white/3 text-[#9ab0c9] hover:border-[#2f5962]",
                        )}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                }
              >
                <div className="mb-4 flex flex-wrap gap-2">
                  {platforms.map((platform) => (
                    <button
                      key={platform}
                      type="button"
                      onClick={() => setSelectedPlatform(platform)}
                      className={cn(
                        "rounded-full border px-4 py-2 text-sm transition",
                        selectedPlatform === platform
                          ? "border-[#80562c] bg-[#20160d] text-[#f0be83]"
                          : "border-white/8 bg-white/3 text-[#9ab0c9] hover:border-[#80562c]/50",
                      )}
                    >
                      {platform}
                    </button>
                  ))}
                </div>

                <div className="space-y-3">
                  {filteredContent.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedContentId(item.id)}
                      className={cn(
                        "w-full rounded-[1.45rem] border px-4 py-4 text-left transition",
                        selectedContent?.id === item.id
                          ? "border-[#35656e] bg-[#0d2028]"
                          : "border-white/8 bg-white/3 hover:border-[#27444d] hover:bg-[#0b1821]",
                      )}
                    >
                      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-full border border-white/8 bg-white/4 px-3 py-1 text-xs uppercase tracking-[0.2em] text-[#7bd7e7]">
                              {item.platform}
                            </span>
                            <span className="rounded-full border border-white/8 bg-white/4 px-3 py-1 text-xs uppercase tracking-[0.2em] text-[#f0be83]">
                              {stageLabel[item.funnelStage]}
                            </span>
                          </div>
                          <p className="mt-3 text-lg font-semibold leading-8 text-[#f5f1e8]">{item.title}</p>
                          <p className="mt-2 text-sm text-[#8fa1ba]">
                            {item.publishedAt} / {item.tag} / {item.campaign}
                          </p>
                        </div>
                        <div className="grid min-w-[240px] grid-cols-2 gap-3 text-sm text-[#9ab0c9]">
                          <div className="rounded-2xl border border-white/8 bg-white/4 px-3 py-3">
                            <p>流量</p>
                            <p className="mt-1 text-xl font-semibold text-[#f5f1e8]">{item.views.toLocaleString()}</p>
                          </div>
                          <div className="rounded-2xl border border-white/8 bg-white/4 px-3 py-3">
                            <p>營收</p>
                            <p className="mt-1 text-xl font-semibold text-[#f5f1e8]">{formatCurrency(item.sales)}</p>
                          </div>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </Panel>

              <Panel
                eyebrow="Platform Matrix"
                title="渠道盤點與行動建議"
                description="每個平台不只看報表，還要直接看它在內容鏈路裡扮演什麼角色。"
              >
                <div className="grid gap-4">
                  {snapshot.platformPerformance.map((item) => (
                    <div key={item.platform} className="rounded-[1.45rem] border border-white/8 bg-[linear-gradient(180deg,rgba(255,255,255,0.04)_0%,rgba(255,255,255,0.02)_100%)] p-4">
                      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                        <div>
                          <p className="text-lg font-semibold text-[#f5f1e8]">{item.platform}</p>
                          <p className="mt-1 text-sm text-[#8fa1ba]">{item.published}</p>
                        </div>
                        <div className="rounded-full border border-[#1d4851] bg-[#0b1f26] px-4 py-2 text-sm text-[#7bd7e7]">
                          {item.shareOfTraffic}% 流量占比
                        </div>
                      </div>
                      <p className="mt-4 text-[1.6rem] font-semibold tracking-tight text-[#f5f1e8]">{item.outputMetric}</p>
                      <p className="mt-2 text-sm text-[#9bb0c7]">{item.supportMetric}</p>
                      <p className="mt-4 rounded-[1.2rem] border border-white/8 bg-[#0b1322] px-4 py-4 text-sm leading-7 text-[#b7c5d8]">
                        {item.recommendation}
                      </p>
                    </div>
                  ))}
                </div>
              </Panel>
            </div>

            <div className="grid gap-6 2xl:grid-cols-[1fr_1fr]">
              <Panel
                eyebrow="Subscriber Motion"
                title="訂閱成長與流失"
                description="這塊用來看哪些內容不只是帶流量，而是真的帶進可累積的名單資產。"
                action={
                  <div className="flex items-center gap-2 rounded-full border border-[#254739] bg-[#11271f] px-4 py-2 text-sm text-[#80d6af]">
                    <UsersRound className="h-4 w-4" />
                    名單健康中
                  </div>
                }
              >
                <div className="rounded-[1.6rem] border border-white/8 bg-[linear-gradient(180deg,rgba(255,255,255,0.03)_0%,rgba(255,255,255,0.015)_100%)] p-5">
                  <div className="grid h-[260px] grid-cols-10 items-end gap-3">
                    {snapshot.subscriberSeries.map((point) => (
                      <div key={point.date} className="flex h-full items-end gap-1">
                        <div
                          className="flex-1 rounded-t-[1rem] bg-[linear-gradient(180deg,#88e2ba_0%,#2f8661_100%)]"
                          style={{ height: `${Math.max((point.gained / maxGain) * 100, 8)}%` }}
                        />
                        <div
                          className="flex-1 rounded-t-[1rem] bg-[linear-gradient(180deg,#f1998d_0%,#924441_100%)]"
                          style={{ height: `${Math.max((point.churned / 60) * 55, 5)}%` }}
                        />
                      </div>
                    ))}
                  </div>
                  <div className="mt-4 grid grid-cols-10 gap-3 text-center text-xs text-[#8fa1ba]">
                    {snapshot.subscriberSeries.map((point) => (
                      <span key={`${point.date}-tick`}>{point.date}</span>
                    ))}
                  </div>
                </div>

                <div className="mt-5 grid gap-4 md:grid-cols-3">
                  {[
                    { icon: UsersRound, label: "總訂閱者", value: "30,193", helper: "近 7 天 +1,495" },
                    { icon: SearchCheck, label: "平均開信率", value: "53%", helper: "主力承接高意圖流量" },
                    { icon: BarChart3, label: "平均 CTR", value: "6.4%", helper: "比產業均值明顯更高" },
                  ].map((item) => {
                    const Icon = item.icon;

                    return (
                      <div key={item.label} className="rounded-[1.35rem] border border-white/8 bg-[#0c1526] p-4">
                        <div className="flex items-center gap-3">
                          <div className="rounded-2xl bg-white/6 p-3">
                            <Icon className="h-5 w-5 text-[#7bd7e7]" />
                          </div>
                          <div>
                            <p className="text-sm text-[#8ea2bb]">{item.label}</p>
                            <p className="mt-1 text-2xl font-semibold text-[#f5f1e8]">{item.value}</p>
                            <p className="mt-1 text-sm text-[#97abc3]">{item.helper}</p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </Panel>

              <Panel
                eyebrow="Access & Status"
                title="整合狀態與授權清單"
                description="這一塊專門給內部使用，知道哪些平台已就緒、哪些待接、哪些接上後會立刻啟用。"
              >
                <div className="space-y-3">
                  {snapshot.integrations.map((item: IntegrationStatus) => (
                    <div key={item.key} className="rounded-[1.35rem] border border-white/8 bg-[rgba(255,255,255,0.03)] p-4">
                      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                        <div>
                          <p className="font-medium text-[#f5f1e8]">{item.label}</p>
                          <p className="mt-2 text-sm leading-7 text-[#97abc3]">{item.description}</p>
                        </div>
                        <div
                          className={cn(
                            "rounded-full border px-3 py-2 text-xs font-semibold uppercase tracking-[0.18em]",
                            (item.status === "ready" || item.mode === "configured") && "border-[#254739] bg-[#11271f] text-[#80d6af]",
                            item.status === "planned" && "border-[#4c3820] bg-[#19120a] text-[#f0be83]",
                            item.status === "needs-access" && "border-[#5c2c2e] bg-[#211013] text-[#f2a3a0]",
                          )}
                        >
                          {item.mode === "live"
                            ? "live"
                            : item.mode === "configured"
                              ? "configured"
                              : item.status === "ready"
                                ? "ready"
                                : item.status === "planned"
                                  ? "planned"
                                  : "needs access"}
                        </div>
                      </div>
                      {item.lastSyncedAt ? (
                        <p className="mt-2 text-xs uppercase tracking-[0.18em] text-[#6f88a8]">last sync {formatTime(item.lastSyncedAt)}</p>
                      ) : null}
                    </div>
                  ))}
                </div>

                <div className="mt-5 rounded-[1.5rem] border border-[#4c3820] bg-[#151007] p-4">
                  <div className="flex items-center gap-2 text-[#f0be83]">
                    <BadgeCheck className="h-4 w-4" />
                    <p className="text-sm font-semibold">接上後立刻會啟用</p>
                  </div>
                  <div className="mt-4 grid gap-3 md:grid-cols-2">
                    {[
                      "Meta 廣告花費、ROAS 與再行銷成效",
                      "Substack 開信、點擊、訂閱、退訂",
                      "GSC 熱門頁、熱門查詢、曝光趨勢",
                      "GA4 來源、落地頁、轉換與營收路徑",
                    ].map((item) => (
                      <div key={item} className="rounded-[1.1rem] border border-[#3d2f1e] bg-[#100c06] px-4 py-3 text-sm text-[#d4bc98]">
                        {item}
                      </div>
                    ))}
                  </div>
                </div>
              </Panel>
            </div>

            <div className="grid gap-6 2xl:grid-cols-[1fr_0.95fr]">
              <Panel
                eyebrow="Monthly Report"
                title="營收與廣告月報"
                description="把每月營收、廣告費、訂單、名單與 ROAS 放在同一張桌面，讓你盤點時不需要切來切去。"
              >
                <div className="overflow-hidden rounded-[1.5rem] border border-white/8">
                  <table className="min-w-full border-collapse text-left">
                    <thead className="bg-[#0c1526] text-sm text-[#90a4bd]">
                      <tr>
                        <th className="px-4 py-4 font-medium">月份</th>
                        <th className="px-4 py-4 font-medium">營收</th>
                        <th className="px-4 py-4 font-medium">廣告費</th>
                        <th className="px-4 py-4 font-medium">訂單</th>
                        <th className="px-4 py-4 font-medium">名單</th>
                        <th className="px-4 py-4 font-medium">ROAS</th>
                      </tr>
                    </thead>
                    <tbody>
                      {snapshot.monthlyReports.map((item) => (
                        <tr key={item.month} className="border-t border-white/8 text-sm text-[#c1cddd]">
                          <td className="px-4 py-4 font-medium text-[#f5f1e8]">{item.month}</td>
                          <td className="px-4 py-4">{formatCurrency(item.revenue)}</td>
                          <td className="px-4 py-4">{formatCurrency(item.adSpend)}</td>
                          <td className="px-4 py-4">{item.orders}</td>
                          <td className="px-4 py-4">{item.leads}</td>
                          <td className="px-4 py-4 font-semibold text-[#7bd7e7]">{item.roas.toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Panel>

              <Panel
                eyebrow="Action Queue"
                title="下一步行動清單"
                description="這裡不是看完數據就結束，而是直接把數據翻成內容、行銷與廣告團隊的執行任務。"
              >
                <div className="space-y-3">
                  {snapshot.actionPlan.map((item) => (
                    <div key={item.id} className="rounded-[1.35rem] border border-white/8 bg-[#0c1526] p-4">
                      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                        <div>
                          <p className="text-lg font-semibold leading-8 text-[#f5f1e8]">{item.title}</p>
                          <p className="mt-2 text-sm leading-7 text-[#95a7c0]">{item.rationale}</p>
                        </div>
                        <div className="rounded-full border border-[#4c3820] bg-[#19120a] px-3 py-2 text-xs uppercase tracking-[0.18em] text-[#f0be83]">
                          {item.priority}
                        </div>
                      </div>
                      <div className="mt-4 flex flex-wrap gap-2 text-sm text-[#9cb0c7]">
                        <div className="rounded-full border border-white/8 bg-white/3 px-3 py-2">負責：{item.owner}</div>
                        <div className="rounded-full border border-white/8 bg-white/3 px-3 py-2">時程：{item.dueLabel}</div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-5 flex flex-wrap gap-3">
                  {[
                    { icon: Globe2, label: "把高搜尋內容做 evergreen hub" },
                    { icon: Bookmark, label: "把熱門 Threads 轉成電子報系列" },
                    { icon: TrendingUp, label: "把已驗證內容加入廣告白名單" },
                  ].map((item) => {
                    const Icon = item.icon;

                    return (
                      <div key={item.label} className="rounded-full border border-white/8 bg-white/3 px-4 py-3 text-sm text-[#b7c5d8]">
                        <span className="inline-flex items-center gap-2">
                          <Icon className="h-4 w-4 text-[#7bd7e7]" />
                          {item.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </Panel>
            </div>

            <div className="flex flex-col gap-3 rounded-[2rem] border border-white/8 bg-[rgba(9,15,27,0.88)] px-5 py-4 text-sm text-[#8fa1ba] shadow-[0_18px_50px_rgba(0,0,0,0.24)] md:flex-row md:items-center md:justify-between">
              <div className="flex flex-wrap items-center gap-3">
                <div className="inline-flex items-center gap-2">
                  <CircleDot className="h-4 w-4 fill-[#7bd7e7] text-[#7bd7e7]" />
                  內容、流量、名單、廣告與營收已整合到同一個產品視角
                </div>
              </div>
              <div className="inline-flex items-center gap-2 text-[#f0be83]">
                <Filter className="h-4 w-4" />
                你現在可以用 `/ops` 當成內部系統入口
                <ArrowRight className="h-4 w-4" />
              </div>
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}
