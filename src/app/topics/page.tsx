import Link from "next/link";

import { PageHero } from "@/components/sections/page-hero";
import { episodes, seriesList, topics } from "@/data/site";
import { getSyncedItemsByTopic } from "@/lib/content-feed";

export default function TopicsPage() {
  return (
    <>
      <PageHero
        eyebrow="Topic Index"
        title="A knowledge map for the forces shaping technology strategy."
        description="This is where Monstech’s archive becomes navigable by concept. Each topic area explains why it matters, what to listen to first, and which adjacent systems belong in the same mental map."
      />
      <section className="container-shell pb-16">
        <div className="space-y-6">
          {topics.map((topic) => {
            const topicEpisodes = episodes.filter((episode) => episode.topics.includes(topic.name));
            const relatedSeries = seriesList.filter((series) => topicEpisodes.some((episode) => episode.series === series.name));
            const relatedCompanies = Array.from(new Set(topicEpisodes.flatMap((episode) => episode.company))).slice(0, 4);
            const relatedPeople = Array.from(new Set(topicEpisodes.flatMap((episode) => episode.people))).slice(0, 4);
            const relatedBooks = Array.from(new Set(topicEpisodes.flatMap((episode) => episode.relatedReading))).slice(0, 3);
            const syncedSignals = getSyncedItemsByTopic(topic.name, 3);

            return (
              <article key={topic.slug} id={topic.slug} className="rounded-[2rem] border border-white/10 bg-white/[0.04] p-7">
                <div className="grid gap-8 xl:grid-cols-[0.8fr_1.2fr]">
                  <div>
                    <p className="text-xs uppercase tracking-[0.3em] text-[#49D6E5]">{topic.signalLabel}</p>
                    <h2 className="mt-4 text-3xl text-white">{topic.name}</h2>
                    <p className="mt-4 text-sm leading-7 text-[#C7D2E7]">{topic.description}</p>
                    <div className="mt-6 rounded-[1.5rem] border border-white/10 bg-[#0B1020]/60 p-5">
                      <p className="text-xs uppercase tracking-[0.22em] text-[#49D6E5]">Why it matters</p>
                      <p className="mt-3 text-sm leading-7 text-[#9AA6BC]">{topic.whyItMatters}</p>
                    </div>
                  </div>
                  <div className="space-y-6">
                    <div>
                      <p className="text-xs uppercase tracking-[0.26em] text-[#49D6E5]">Representative episodes</p>
                      <div className="mt-4 grid gap-3">
                        {topicEpisodes.slice(0, 3).map((episode) => (
                          <Link key={episode.slug} href={`/episodes/${episode.slug}`} className="rounded-[1.4rem] border border-white/10 bg-[#0B1020]/60 p-4 transition hover:border-white/20">
                            <h3 className="text-lg text-white">{episode.title}</h3>
                            <p className="mt-2 text-sm leading-7 text-[#9AA6BC]">{episode.subtitle}</p>
                          </Link>
                        ))}
                      </div>
                    </div>
                    {syncedSignals.length > 0 ? (
                      <div>
                        <p className="text-xs uppercase tracking-[0.26em] text-[#49D6E5]">Synced field signals</p>
                        <div className="mt-4 grid gap-3">
                          {syncedSignals.map((item) => (
                            <Link
                              key={item.id}
                              href={item.url}
                              target="_blank"
                              rel="noreferrer"
                              className="rounded-[1.4rem] border border-white/10 bg-[#0B1020]/60 p-4 transition hover:border-white/20"
                            >
                              <div className="flex items-center justify-between gap-3">
                                <span className="text-xs uppercase tracking-[0.22em] text-[#9AA6BC]">{item.platform}</span>
                                <span className="text-xs text-[#9AA6BC]">{item.publishedAt.slice(0, 10)}</span>
                              </div>
                              <h3 className="mt-3 text-lg text-white">{item.title}</h3>
                              <p className="mt-2 text-sm leading-7 text-[#9AA6BC]">{item.summary}</p>
                            </Link>
                          ))}
                        </div>
                      </div>
                    ) : null}
                    <div className="grid gap-4 md:grid-cols-3">
                      <InfoCluster title="Related series" items={relatedSeries.map((series) => series.name)} />
                      <InfoCluster title="Companies / people" items={[...relatedCompanies, ...relatedPeople].slice(0, 5)} />
                      <InfoCluster title="Books / references" items={relatedBooks} />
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

function InfoCluster({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="rounded-[1.5rem] border border-white/10 bg-[#0B1020]/60 p-4">
      <p className="text-xs uppercase tracking-[0.22em] text-[#49D6E5]">{title}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {items.map((item) => (
          <span key={item} className="rounded-full border border-white/10 px-3 py-1 text-xs text-[#C7D2E7]">
            {item}
          </span>
        ))}
      </div>
    </div>
  );
}
