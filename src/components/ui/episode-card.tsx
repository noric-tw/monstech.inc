import Link from "next/link";
import { ArrowUpRight, Clock3 } from "lucide-react";

import { Episode } from "@/types/content";
import { cn } from "@/lib/utils";

const cardModeClasses = {
  company: "from-[#1F63D8]/28 via-[#121A2B] to-[#0B1020]",
  person: "from-[#49D6E5]/18 via-[#1F63D8]/18 to-[#0B1020]",
  concept: "from-[#FF8A3D]/14 via-[#121A2B] to-[#0B1020]",
};

export function EpisodeCard({
  episode,
  featured = false,
  tone = "dark",
}: {
  episode: Episode;
  featured?: boolean;
  tone?: "dark" | "light";
}) {
  const isLight = tone === "light";

  return (
    <Link
      href={`/episodes/${episode.slug}`}
      className={cn(
        "group flex h-full flex-col overflow-hidden rounded-[1.8rem] transition hover:-translate-y-1",
        isLight
          ? "border border-black/10 bg-white shadow-[0_18px_60px_rgba(16,24,40,0.08)] hover:border-black/20"
          : "border border-white/10 bg-[#121A2B] hover:border-white/20 hover:shadow-signal",
        featured && "lg:flex-row",
      )}
    >
      <div
        className={cn(
          "relative flex min-h-[240px] flex-1 flex-col justify-between overflow-hidden p-6",
          `bg-gradient-to-br ${cardModeClasses[episode.cardMode]}`,
        )}
      >
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.12),transparent_30%)]" />
        <div className="absolute right-5 top-5 rounded-full border border-white/10 px-3 py-1 text-[0.65rem] uppercase tracking-[0.25em] text-[#F4F7FB]">
          {episode.type}
        </div>
        <div className="relative z-10">
          <p className="text-xs uppercase tracking-[0.24em] text-[#49D6E5]">{episode.series}</p>
          <h3 className={cn("mt-4 font-serif text-white", featured ? "max-w-md text-3xl" : "text-2xl")}>{episode.title}</h3>
          <p className="mt-4 max-w-lg text-sm leading-7 text-[#DCE7F7]">{episode.lead}</p>
        </div>
        <div className="relative z-10 mt-10 flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm text-[#F4F7FB]">
            <Clock3 className="h-4 w-4 text-[#49D6E5]" />
            {episode.duration}
          </div>
          <ArrowUpRight className="h-5 w-5 text-[#F4F7FB] transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </div>
      </div>
      <div className={cn("flex flex-1 flex-col justify-between p-6", featured && "lg:max-w-[420px]")}>
        <div>
          <div className="flex flex-wrap gap-2">
            {episode.topics.map((topic) => (
              <span
                key={topic}
                className={cn(
                  "rounded-full px-3 py-1 text-xs",
                  isLight ? "border border-black/10 bg-[#f5efe7] text-[#6b655f]" : "border border-white/10 bg-white/5 text-[#9AA6BC]",
                )}
              >
                {topic}
              </span>
            ))}
          </div>
          <p className={cn("mt-5 text-sm leading-7", isLight ? "text-[#56514c]" : "text-[#C7D2E7]")}>{episode.summary}</p>
        </div>
        <div className={cn("mt-6 flex items-center justify-between pt-4 text-sm", isLight ? "border-t border-black/10 text-[#7a746d]" : "border-t border-white/10 text-[#9AA6BC]")}>
          <span>{episode.date}</span>
          <span>{episode.company.slice(0, 2).join(" · ")}</span>
        </div>
      </div>
    </Link>
  );
}
