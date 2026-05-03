import Link from "next/link";

import { SyncedContentItem } from "@/types/content";

const platformStyles: Record<SyncedContentItem["platform"], string> = {
  vocus: "bg-[#1f63d8] text-white",
  youtube: "bg-[#111111] text-white",
  substack: "bg-[#ff8a3d] text-[#0B1020]",
  email: "bg-[#0f766e] text-white",
};

const platformOrder: SyncedContentItem["platform"][] = ["vocus", "youtube", "substack", "email"];

export function SourceNetwork({ items }: { items: SyncedContentItem[] }) {
  const grouped = platformOrder
    .map((platform) => [platform, items.filter((item) => item.platform === platform).slice(0, 3)] as const)
    .filter(([, platformItems]) => platformItems.length > 0);

  return (
    <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
      {grouped.map(([platform, platformItems]) => (
        <section key={platform} className="rounded-[2rem] border border-black/10 bg-white p-6 shadow-[0_18px_50px_rgba(16,24,40,0.06)]">
          <div className="flex items-center justify-between">
            <span className={`rounded-full px-3 py-1 text-xs uppercase tracking-[0.25em] ${platformStyles[platform]}`}>
              {platform}
            </span>
            <span className="text-xs uppercase tracking-[0.22em] text-[#7a746e]">{platformItems.length} latest items</span>
          </div>
          <div className="mt-5 space-y-4">
            {platformItems.map((item) => (
              <Link
                key={item.id}
                href={item.url}
                target="_blank"
                rel="noreferrer"
                className="block rounded-[1.4rem] border border-[#e8e1d6] bg-[#faf7f2] p-4 transition hover:border-[#c7bfb2] hover:bg-white"
              >
                <p className="text-xs uppercase tracking-[0.22em] text-[#7a746e]">{item.publishedAt.slice(0, 10)}</p>
                <h3 className="mt-3 text-xl leading-8 text-[#121212]">{item.title}</h3>
                <p className="mt-3 text-sm leading-7 text-[#5d5a56]">{item.summary}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <span className="rounded-full border border-black/10 bg-white px-2.5 py-1 text-[0.65rem] uppercase tracking-[0.15em] text-[#5d5a56]">
                    {item.taxonomy.primaryTopic}
                  </span>
                  {item.taxonomy.companies.slice(0, 2).map((company) => (
                    <span key={company} className="rounded-full border border-black/10 bg-white px-2.5 py-1 text-[0.65rem] text-[#5d5a56]">
                      {company}
                    </span>
                  ))}
                </div>
              </Link>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
