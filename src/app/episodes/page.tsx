import type { Metadata } from "next";

import { EpisodesLibraryClient } from "@/components/sections/episodes-library-client";
import { episodes } from "@/data/site";
import { getSyncedItems } from "@/lib/content-feed";

export const metadata: Metadata = {
  title: "Episodes Library | Monstech, Inc.",
  description: "Search and filter Monstech episodes by topic, company, people, country, series, content type, and year.",
};

export default function EpisodesPage() {
  const syncedItems = getSyncedItems();
  const stats = {
    topics: new Set([
      ...episodes.flatMap((episode) => episode.topics),
      ...syncedItems.flatMap((item) => [item.taxonomy.primaryTopic, ...item.taxonomy.secondaryTopics]),
    ]).size,
    companies: new Set([
      ...episodes.flatMap((episode) => episode.company),
      ...syncedItems.flatMap((item) => item.taxonomy.companies),
    ]).size,
    people: new Set([
      ...episodes.flatMap((episode) => episode.people),
      ...syncedItems.flatMap((item) => item.taxonomy.people),
    ]).size,
    countries: new Set([
      ...episodes.flatMap((episode) => episode.countries),
      ...syncedItems.flatMap((item) => item.taxonomy.countries),
    ]).size,
    series: new Set([...episodes.map((episode) => episode.series), ...syncedItems.map((item) => item.seriesHint)]).size,
    archiveItems: episodes.length + syncedItems.length,
  };

  return (
    <div className="bg-[#f3eee5] text-[#111111]">
      <section className="container-shell py-14">
        <div className="max-w-4xl">
          <p className="text-xs uppercase tracking-[0.34em] text-[#6f685f]">Episodes Library</p>
          <h1 className="mt-5 text-5xl">A searchable archive of technology signals and strategic analysis.</h1>
          <p className="mt-5 text-lg leading-8 text-[#57524c]">
            Search across companies, topics, people, countries, books, and systems. Use the archive as a
            long-term knowledge base, not just a listening queue.
          </p>
        </div>

        <div className="mt-10 rounded-[2rem] border border-black/10 bg-white p-6 shadow-[0_18px_50px_rgba(16,24,40,0.05)]">
          <div className="grid gap-4 md:grid-cols-3 xl:grid-cols-6">
            <Stat label="Topics" value={stats.topics} />
            <Stat label="Companies" value={stats.companies} />
            <Stat label="People" value={stats.people} />
            <Stat label="Countries" value={stats.countries} />
            <Stat label="Series" value={stats.series} />
            <Stat label="Archive Items" value={stats.archiveItems} />
          </div>
        </div>

        <div className="mt-10">
          <EpisodesLibraryClient episodes={episodes} syncedItems={syncedItems} />
        </div>
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-[1.4rem] border border-black/10 bg-[#faf7f2] p-4">
      <p className="text-3xl text-[#111111]">{value}</p>
      <p className="mt-2 text-xs uppercase tracking-[0.24em] text-[#7a746d]">{label}</p>
    </div>
  );
}
