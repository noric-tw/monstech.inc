import Link from "next/link";

import { PageHero } from "@/components/sections/page-hero";
import { episodes, seriesList, topics } from "@/data/site";
import { SeriesCard } from "@/components/ui/series-card";

export default function SeriesPage() {
  return (
    <>
      <PageHero
        eyebrow="Series"
        title="Recurring editorial systems for recurring technology patterns."
        description="Monstech series are designed as long-duration signal trackers. Each one clusters episodes around a strategic frame so the archive becomes easier to revisit and more useful over time."
      />
      <section className="container-shell pb-16">
        <div className="grid gap-6 lg:grid-cols-3">
          {seriesList.map((series) => (
            <SeriesCard key={series.slug} series={series} />
          ))}
        </div>
      </section>
      <section className="container-shell pb-16">
        <div className="space-y-8">
          {seriesList.map((series) => {
            const seriesEpisodes = episodes.filter((episode) => episode.series === series.name);
            const relatedTopics = topics.filter((topic) =>
              seriesEpisodes.some((episode) => episode.topics.includes(topic.name)),
            );

            return (
              <article key={series.slug} id={series.slug} className="rounded-[2rem] border border-white/10 bg-white/[0.04] p-7">
                <div className="grid gap-8 xl:grid-cols-[0.9fr_1.1fr]">
                  <div>
                    <p className="text-xs uppercase tracking-[0.28em] text-[#49D6E5]">{series.episodeCount} episodes</p>
                    <h2 className="mt-4 text-4xl text-white">{series.name}</h2>
                    <p className="mt-4 text-base leading-8 text-[#C7D2E7]">{series.description}</p>
                    <p className="mt-6 text-sm italic text-[#9AA6BC]">{series.tone}</p>
                    <div className="mt-6 flex flex-wrap gap-2">
                      {relatedTopics.map((topic) => (
                        <Link
                          key={topic.slug}
                          href={`/topics#${topic.slug}`}
                          className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-[#F4F7FB]"
                        >
                          {topic.name}
                        </Link>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-[0.28em] text-[#49D6E5]">Ordered episode list</p>
                    <div className="mt-5 space-y-3">
                      {seriesEpisodes.map((episode, index) => (
                        <Link
                          key={episode.slug}
                          href={`/episodes/${episode.slug}`}
                          className="flex items-start justify-between gap-5 rounded-[1.5rem] border border-white/10 bg-[#0B1020]/60 p-4 transition hover:border-white/20"
                        >
                          <div className="flex gap-4">
                            <span className="text-sm text-[#49D6E5]">{String(index + 1).padStart(2, "0")}</span>
                            <div>
                              <h3 className="text-lg text-white">{episode.title}</h3>
                              <p className="mt-2 text-sm leading-7 text-[#9AA6BC]">{episode.subtitle}</p>
                            </div>
                          </div>
                          <span className="shrink-0 text-xs uppercase tracking-[0.22em] text-[#9AA6BC]">{episode.duration}</span>
                        </Link>
                      ))}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </>
  );
}
