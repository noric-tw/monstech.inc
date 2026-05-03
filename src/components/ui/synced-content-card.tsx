import Link from "next/link";
import { ArrowUpRight, Radio } from "lucide-react";

import { SyncedContentItem } from "@/types/content";
import { cn } from "@/lib/utils";

const platformStyles: Record<SyncedContentItem["platform"], string> = {
  youtube: "from-[#141414] via-[#1f63d8]/16 to-[#0b1020]",
  vocus: "from-[#1f63d8]/24 via-[#dff0ff] to-[#ffffff]",
  substack: "from-[#ff8a3d]/22 via-[#fff2e8] to-[#ffffff]",
  email: "from-[#0f766e]/18 via-[#ecfdf5] to-[#ffffff]",
};

export function SyncedContentCard({
  item,
  tone = "light",
}: {
  item: SyncedContentItem;
  tone?: "dark" | "light";
}) {
  const isLight = tone === "light";
  const isDarkPlatform = item.platform === "youtube";

  return (
    <Link
      href={item.url}
      target="_blank"
      rel="noreferrer"
      className={cn(
        "group flex h-full flex-col overflow-hidden rounded-[1.8rem] transition hover:-translate-y-1",
        isLight
          ? "border border-black/10 bg-white shadow-[0_18px_60px_rgba(16,24,40,0.08)] hover:border-black/20"
          : "border border-white/10 bg-[#121A2B] hover:border-white/20 hover:shadow-signal",
      )}
    >
      <div className={cn("relative min-h-[220px] overflow-hidden bg-gradient-to-br p-6", platformStyles[item.platform])}>
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.18),transparent_32%)]" />
        <div className="relative z-10 flex items-center justify-between">
          <span
            className={cn(
              "rounded-full px-3 py-1 text-[0.65rem] uppercase tracking-[0.22em]",
              isDarkPlatform
                ? "border border-white/10 bg-white/10 text-white"
                : "border border-black/10 bg-white/75 text-[#111111]",
            )}
          >
            {item.platform}
          </span>
          <span
            className={cn(
              "text-xs",
              isDarkPlatform ? "text-white/70" : "text-[#57524c]",
            )}
          >
            {item.contentType}
          </span>
        </div>
        <div className="relative z-10 mt-12">
          <p
            className={cn(
              "text-xs uppercase tracking-[0.24em]",
              isDarkPlatform ? "text-[#49d6e5]" : item.platform === "email" ? "text-[#0f766e]" : "text-[#1f63d8]",
            )}
          >
            {item.seriesHint}
          </p>
          <h3
            className={cn(
              "mt-4 text-2xl leading-tight",
              isDarkPlatform ? "text-white" : "text-[#111111]",
            )}
          >
            {item.title}
          </h3>
        </div>
        <div className="relative z-10 mt-8 flex items-center justify-between">
          <div
            className={cn(
              "flex items-center gap-2 text-sm",
              isDarkPlatform ? "text-white/85" : "text-[#3f3a35]",
            )}
          >
            <Radio className="h-4 w-4" />
            {item.publishedAt.slice(0, 10)}
          </div>
          <ArrowUpRight
            className={cn(
              "h-5 w-5 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5",
              isDarkPlatform ? "text-white" : "text-[#111111]",
            )}
          />
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between p-6">
        <div>
          <div className="flex flex-wrap gap-2">
            <span
              className={cn(
                "rounded-full px-3 py-1 text-xs",
                isLight ? "border border-black/10 bg-[#f5efe7] text-[#6b655f]" : "border border-white/10 bg-white/5 text-[#9AA6BC]",
              )}
            >
              {item.taxonomy.primaryTopic}
            </span>
            {item.taxonomy.companies.slice(0, 2).map((company) => (
              <span
                key={company}
                className={cn(
                  "rounded-full px-3 py-1 text-xs",
                  isLight ? "border border-black/10 bg-[#f5efe7] text-[#6b655f]" : "border border-white/10 bg-white/5 text-[#9AA6BC]",
                )}
              >
                {company}
              </span>
            ))}
          </div>
          <p className={cn("mt-5 text-sm leading-7", isLight ? "text-[#56514c]" : "text-[#C7D2E7]")}>{item.summary}</p>
        </div>
        <div
          className={cn(
            "mt-6 flex items-center justify-between pt-4 text-sm",
            isLight ? "border-t border-black/10 text-[#7a746d]" : "border-t border-white/10 text-[#9AA6BC]",
          )}
        >
          <span>{item.sourceLabel}</span>
          <span>{item.taxonomy.countries[0] ?? item.taxonomy.concepts[0] ?? "Monstech signal"}</span>
        </div>
      </div>
    </Link>
  );
}
