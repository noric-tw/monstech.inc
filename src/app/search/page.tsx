import Link from "next/link";

import { PageHero } from "@/components/sections/page-hero";
import { EpisodeCard } from "@/components/ui/episode-card";
import { SearchBar } from "@/components/ui/search-bar";
import { episodes } from "@/data/site";
import { getSyncedItems } from "@/lib/content-feed";
import { SyncedContentCard } from "@/components/ui/synced-content-card";

type SearchPageProps = {
  searchParams?: Promise<{ q?: string }>;
};

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const params = (await searchParams) ?? {};
  const query = params.q?.trim() ?? "AI";
  const normalizedQuery = query.toLowerCase();
  const syncedItems = getSyncedItems();

  const episodeResults = episodes.filter((episode) =>
    [episode.title, episode.subtitle, episode.summary, episode.company.join(" "), episode.people.join(" "), episode.topics.join(" ")]
      .join(" ")
      .toLowerCase()
      .includes(normalizedQuery),
  );

  const syncedResults = syncedItems.filter((item) =>
    [
      item.title,
      item.summary,
      item.seriesHint,
      item.taxonomy.primaryTopic,
      item.taxonomy.secondaryTopics.join(" "),
      item.taxonomy.companies.join(" "),
      item.taxonomy.people.join(" "),
      item.taxonomy.countries.join(" "),
      item.taxonomy.concepts.join(" "),
    ]
      .join(" ")
      .toLowerCase()
      .includes(normalizedQuery),
  );

  const relatedEntities = {
    topics: Array.from(
      new Set([
        ...episodeResults.flatMap((episode) => episode.topics),
        ...syncedResults.flatMap((item) => [item.taxonomy.primaryTopic, ...item.taxonomy.secondaryTopics]),
      ]),
    ).slice(0, 6),
    companies: Array.from(
      new Set([...episodeResults.flatMap((episode) => episode.company), ...syncedResults.flatMap((item) => item.taxonomy.companies)]),
    ).slice(0, 6),
    people: Array.from(
      new Set([...episodeResults.flatMap((episode) => episode.people), ...syncedResults.flatMap((item) => item.taxonomy.people)]),
    ).slice(0, 6),
    countries: Array.from(
      new Set([...episodeResults.flatMap((episode) => episode.countries), ...syncedResults.flatMap((item) => item.taxonomy.countries)]),
    ).slice(0, 6),
  };

  return (
    <>
      <PageHero
        eyebrow="Search"
        title="Search results should open pathways through the archive, not end the session."
        description="Monstech search is designed to lead people into related ideas, companies, and systems so each query expands understanding instead of collapsing it."
      />
      <section className="container-shell pb-16">
        <div className="max-w-3xl">
          <form action="/search" method="get">
            <SearchBar
              placeholder="Search companies, topics, people, countries, books"
              value={query}
              name="q"
            />
          </form>
        </div>
        <div className="mt-8 grid gap-6 xl:grid-cols-[0.78fr_1.22fr]">
          <aside className="space-y-6">
            <div className="rounded-[1.8rem] border border-white/10 bg-white/[0.04] p-6">
              <p className="text-xs uppercase tracking-[0.28em] text-[#49D6E5]">Search context</p>
              <h2 className="mt-4 text-3xl text-white">Results for “{query}”</h2>
              <p className="mt-4 text-sm leading-7 text-[#C7D2E7]">{episodeResults.length + syncedResults.length} archive matches found.</p>
            </div>
            <EntityGroup title="Related topics" items={relatedEntities.topics} hrefBase="/topics" />
            <EntityGroup title="Related companies" items={relatedEntities.companies} />
            <EntityGroup title="Related people" items={relatedEntities.people} />
            <EntityGroup title="Related countries" items={relatedEntities.countries} />
          </aside>
          <div className="space-y-10">
            {episodeResults.length > 0 ? (
              <section>
                <p className="text-xs uppercase tracking-[0.28em] text-[#49D6E5]">Monstech episodes</p>
                <div className="mt-5 grid gap-6 lg:grid-cols-2">
                  {episodeResults.map((episode) => (
                    <EpisodeCard key={episode.slug} episode={episode} />
                  ))}
                </div>
              </section>
            ) : null}

            {syncedResults.length > 0 ? (
              <section>
                <p className="text-xs uppercase tracking-[0.28em] text-[#49D6E5]">Connected external signals</p>
                <div className="mt-5 grid gap-6 lg:grid-cols-2">
                  {syncedResults.map((item) => (
                    <SyncedContentCard key={item.id} item={item} />
                  ))}
                </div>
              </section>
            ) : null}
          </div>
        </div>
      </section>
    </>
  );
}

function EntityGroup({ title, items, hrefBase }: { title: string; items: string[]; hrefBase?: string }) {
  return (
    <div className="rounded-[1.8rem] border border-white/10 bg-white/[0.04] p-6">
      <p className="text-xs uppercase tracking-[0.26em] text-[#49D6E5]">{title}</p>
      <div className="mt-5 flex flex-wrap gap-2">
        {items.map((item) =>
          hrefBase ? (
            <Link key={item} href={hrefBase} className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-[#F4F7FB]">
              {item}
            </Link>
          ) : (
            <span key={item} className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-[#F4F7FB]">
              {item}
            </span>
          ),
        )}
      </div>
    </div>
  );
}
