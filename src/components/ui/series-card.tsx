import Link from "next/link";
import { Layers2 } from "lucide-react";

import { Series } from "@/types/content";

export function SeriesCard({ series }: { series: Series }) {
  return (
    <Link
      href={`/series#${series.slug}`}
      className={`group rounded-[1.8rem] border border-white/10 bg-gradient-to-br ${series.accent} p-6 transition hover:-translate-y-1 hover:border-white/20`}
    >
      <div className="flex items-center justify-between">
        <span className="rounded-full border border-white/15 bg-black/15 px-3 py-1 text-xs uppercase tracking-[0.2em] text-[#F4F7FB]">
          {series.episodeCount} episodes
        </span>
        <Layers2 className="h-5 w-5 text-[#49D6E5]" />
      </div>
      <h3 className="mt-6 font-serif text-3xl text-white">{series.name}</h3>
      <p className="mt-4 text-sm leading-7 text-[#D5DEEE]">{series.description}</p>
      <p className="mt-6 text-sm italic text-[#9AA6BC]">{series.tone}</p>
      <div className="mt-6 flex flex-wrap gap-2">
        {series.focus.map((item) => (
          <span key={item} className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-[#F4F7FB]">
            {item}
          </span>
        ))}
      </div>
    </Link>
  );
}
