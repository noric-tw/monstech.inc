import Link from "next/link";

import { Episode, SyncedContentItem } from "@/types/content";

type MosaicItem =
  | {
      kind: "episode";
      id: string;
      title: string;
      href: string;
      label: string;
      background: string;
      image?: string;
      accent?: string;
    }
  | {
      kind: "synced";
      id: string;
      title: string;
      href: string;
      label: string;
      background: string;
      image?: string;
      accent?: string;
    };

const spanMap = [
  "md:col-span-2 md:row-span-2",
  "md:col-span-2",
  "md:col-span-2",
  "md:col-span-2",
  "md:col-span-2 md:row-span-2",
  "md:col-span-2",
  "md:col-span-2",
  "md:col-span-2",
  "md:col-span-2 md:row-span-2",
  "md:col-span-2",
  "md:col-span-2",
  "md:col-span-2"
];

const episodeBackgrounds = {
  company: "linear-gradient(135deg, #1F63D8 0%, #19458f 100%)",
  person: "linear-gradient(135deg, #121A2B 0%, #0B1020 100%)",
  concept: "linear-gradient(135deg, #FF8A3D 0%, #d9621d 100%)"
};

export function ArchiveMosaic({
  episodes,
  syncedItems,
}: {
  episodes: Episode[];
  syncedItems: SyncedContentItem[];
}) {
  const items: MosaicItem[] = [
    ...episodes.slice(0, 6).map((episode) => ({
      kind: "episode" as const,
      id: episode.slug,
      title: episode.title,
      href: `/episodes/${episode.slug}`,
      label: episode.company[0] ?? episode.series,
      background: episodeBackgrounds[episode.cardMode],
      accent: episode.company[0],
    })),
    ...syncedItems.slice(0, 6).map((item) => ({
      kind: "synced" as const,
      id: item.id,
      title: item.title,
      href: item.url,
      label: item.sourceLabel,
      background: "linear-gradient(135deg, #0f1727 0%, #111111 100%)",
      image: item.thumbnail,
      accent: item.platform.toUpperCase(),
    })),
  ];

  return (
    <div className="grid auto-rows-[190px] gap-5 md:grid-cols-6 md:auto-rows-[220px]">
      {items.map((item, index) => (
        <Link
          key={item.id}
          href={item.href}
          className={`group relative overflow-hidden rounded-[1.9rem] border border-black/10 bg-white shadow-[0_18px_60px_rgba(16,24,40,0.08)] transition hover:-translate-y-1 ${spanMap[index % spanMap.length]}`}
          target={item.kind === "synced" ? "_blank" : undefined}
          rel={item.kind === "synced" ? "noreferrer" : undefined}
        >
          {item.image ? (
            <>
              <img src={item.image} alt={item.title} className="absolute inset-0 h-full w-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-black/10 to-black/5" />
            </>
          ) : (
            <div className="absolute inset-0" style={{ background: item.background }} />
          )}
          <div className="relative flex h-full flex-col justify-between p-5">
            <div className="flex justify-end">
              <span className="rounded-xl border border-white/20 bg-white/20 px-3 py-1 text-[0.62rem] uppercase tracking-[0.18em] text-white backdrop-blur-sm">
                {item.label}
              </span>
            </div>
            <div>
              {item.accent ? (
                <p className="mb-3 text-[0.65rem] uppercase tracking-[0.22em] text-white/75">{item.accent}</p>
              ) : null}
              <h3 className="max-w-[90%] font-serif text-3xl leading-[1.02] text-white md:text-4xl">
                {truncateTitle(item.title)}
              </h3>
            </div>
          </div>
        </Link>
      ))}
    </div>
  );
}

function truncateTitle(title: string) {
  return title.length > 44 ? `${title.slice(0, 44)}…` : title;
}
