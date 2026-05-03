import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, CircleHelp, Headphones } from "lucide-react";

import { ChapterList } from "@/components/ui/chapter-list";
import { EpisodeCard } from "@/components/ui/episode-card";
import { FAQAccordion } from "@/components/ui/faq-accordion";
import { FloatingPlayer } from "@/components/sections/floating-player";
import { ListenButtons } from "@/components/ui/listen-buttons";
import { QuoteBlock } from "@/components/ui/quote-block";
import { episodes } from "@/data/site";
import { getSyncedItemsByEntities, getSyncedItemsByTopic } from "@/lib/content-feed";

type Props = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const episode = episodes.find((item) => item.slug === slug);

  if (!episode) {
    return { title: "Episode Not Found | Monstech, Inc." };
  }

  return {
    title: `${episode.title} | Monstech, Inc.`,
    description: episode.summary,
  };
}

export default async function EpisodeDetailPage({ params }: Props) {
  const { slug } = await params;
  const episode = episodes.find((item) => item.slug === slug);

  if (!episode) notFound();

  const currentIndex = episodes.findIndex((item) => item.slug === slug);
  const previousEpisode = currentIndex > 0 ? episodes[currentIndex - 1] : null;
  const nextEpisode = currentIndex < episodes.length - 1 ? episodes[currentIndex + 1] : null;
  const relatedEpisodes = episodes.filter((item) => episode.relatedEpisodeSlugs.includes(item.slug));
  const relatedSignals = [
    ...getSyncedItemsByEntities({
      companies: episode.company,
      people: episode.people,
      countries: episode.countries,
      limit: 4,
    }),
    ...getSyncedItemsByTopic(episode.topics[0], 4),
  ]
    .filter((item, index, items) => items.findIndex((candidate) => candidate.id === item.id) === index)
    .slice(0, 4);

  return (
    <>
      <section className="container-shell py-14">
        <Link href="/episodes" className="inline-flex items-center text-sm text-[#9AA6BC] transition hover:text-white">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to archive
        </Link>

        <div className="mt-8 grid gap-10 xl:grid-cols-[0.85fr_1.15fr]">
          <div className="rounded-[2rem] border border-white/10 bg-gradient-to-br from-[#1F63D8]/28 via-[#121A2B] to-[#0B1020] p-8 shadow-signal">
            <div className="flex items-center justify-between">
              <span className="rounded-full border border-white/15 bg-black/15 px-3 py-1 text-xs uppercase tracking-[0.24em] text-white">
                {episode.type}
              </span>
              <span className="text-sm text-[#9AA6BC]">{episode.duration}</span>
            </div>
            <div className="mt-14 rounded-[1.8rem] border border-white/10 bg-black/20 p-6">
              <p className="text-xs uppercase tracking-[0.3em] text-[#49D6E5]">{episode.series}</p>
              <h1 className="mt-4 text-4xl text-white">{episode.title}</h1>
              <p className="mt-4 text-base leading-8 text-[#D7E3F4]">{episode.lead}</p>
            </div>
            <div className="mt-10 flex flex-wrap gap-2">
              {episode.topics.map((topic) => (
                <span key={topic} className="rounded-full border border-white/10 px-3 py-1 text-xs text-[#F4F7FB]">
                  {topic}
                </span>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs uppercase tracking-[0.34em] text-[#49D6E5]">Editorial feature</p>
            <h2 className="mt-4 text-5xl text-white">{episode.subtitle}</h2>
            <div className="mt-6 flex flex-wrap gap-3 text-sm text-[#9AA6BC]">
              <span>{episode.date}</span>
              <span>•</span>
              <span>{episode.duration}</span>
              <span>•</span>
              <span>{episode.series}</span>
            </div>
            <p className="mt-8 max-w-3xl text-lg leading-8 text-[#C7D2E7]">{episode.summary}</p>

            <div className="mt-10 rounded-[1.8rem] border border-white/10 bg-white/[0.04] p-6">
              <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div className="flex items-center gap-4">
                  <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#1F63D8] text-white">
                    <Headphones className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-[0.3em] text-[#49D6E5]">In-page player</p>
                    <p className="mt-2 text-base text-white">Play the full Monstech episode</p>
                  </div>
                </div>
                <button className="rounded-full bg-[#1F63D8] px-5 py-3 text-sm text-white transition hover:bg-[#2c72ee]">
                  Play episode
                </button>
              </div>
              <div className="mt-6 h-2 rounded-full bg-white/10">
                <div className="h-full w-[22%] rounded-full bg-gradient-to-r from-[#49D6E5] to-[#1F63D8]" />
              </div>
            </div>

            <div className="mt-6">
              <ListenButtons />
            </div>
          </div>
        </div>

        <div className="mt-16 grid gap-10 xl:grid-cols-[0.9fr_1.1fr]">
          <aside className="space-y-6">
            <Panel title="Key Questions">
              <ul className="space-y-4 text-sm leading-7 text-[#C7D2E7]">
                {episode.keyQuestions.map((question) => (
                  <li key={question} className="rounded-[1.4rem] border border-white/10 bg-white/[0.03] p-4">
                    {question}
                  </li>
                ))}
              </ul>
            </Panel>

            <Panel title="Related Reading">
              <ul className="space-y-3 text-sm text-[#C7D2E7]">
                {episode.relatedReading.map((reading) => (
                  <li key={reading} className="rounded-[1.2rem] border border-white/10 px-4 py-3">
                    {reading}
                  </li>
                ))}
              </ul>
            </Panel>
          </aside>

          <div className="space-y-10">
            <section>
              <p className="text-xs uppercase tracking-[0.3em] text-[#49D6E5]">Chapter timestamps</p>
              <h3 className="mt-4 text-3xl text-white">Track the episode like an editorial briefing.</h3>
              <div className="mt-6">
                <ChapterList chapters={episode.chapters} />
              </div>
            </section>

            <section>
              <p className="text-xs uppercase tracking-[0.3em] text-[#49D6E5]">Highlighted insights</p>
              <div className="mt-6 grid gap-5 lg:grid-cols-2">
                {episode.quotes.map((quote) => (
                  <QuoteBlock key={quote.quote} item={quote} />
                ))}
              </div>
            </section>

            <section>
              <div className="flex items-center gap-3">
                <CircleHelp className="h-5 w-5 text-[#49D6E5]" />
                <p className="text-xs uppercase tracking-[0.3em] text-[#49D6E5]">FAQ</p>
              </div>
              <h3 className="mt-4 text-3xl text-white">Quick context before you listen or share.</h3>
              <div className="mt-6">
                <FAQAccordion items={episode.faq} />
              </div>
            </section>
          </div>
        </div>

        {relatedEpisodes.length > 0 ? (
          <section className="mt-16">
            <p className="text-xs uppercase tracking-[0.3em] text-[#49D6E5]">Related episodes</p>
            <div className="mt-6 grid gap-6 lg:grid-cols-2">
              {relatedEpisodes.map((item) => (
                <EpisodeCard key={item.slug} episode={item} />
              ))}
            </div>
          </section>
        ) : null}

        {relatedSignals.length > 0 ? (
          <section className="mt-16">
            <p className="text-xs uppercase tracking-[0.3em] text-[#49D6E5]">Connected Monstech signals</p>
            <h3 className="mt-4 text-3xl text-white">Cross-platform context from Monstech publishing surfaces and inbox archives.</h3>
            <div className="mt-6 grid gap-5 lg:grid-cols-2">
              {relatedSignals.map((item) => (
                <Link
                  key={item.id}
                  href={item.url}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-[1.8rem] border border-white/10 bg-white/[0.04] p-6 transition hover:border-white/20"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs uppercase tracking-[0.22em] text-[#49D6E5]">{item.platform}</span>
                    <span className="text-xs text-[#9AA6BC]">{item.publishedAt.slice(0, 10)}</span>
                  </div>
                  <h4 className="mt-4 text-2xl text-white">{item.title}</h4>
                  <p className="mt-3 text-sm leading-7 text-[#C7D2E7]">{item.summary}</p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <span className="rounded-full border border-white/10 px-3 py-1 text-xs text-[#C7D2E7]">
                      {item.taxonomy.primaryTopic}
                    </span>
                    {item.taxonomy.companies.slice(0, 2).map((company) => (
                      <span key={company} className="rounded-full border border-white/10 px-3 py-1 text-xs text-[#9AA6BC]">
                        {company}
                      </span>
                    ))}
                  </div>
                </Link>
              ))}
            </div>
          </section>
        ) : null}

        <section className="mt-16 grid gap-5 lg:grid-cols-2">
          {previousEpisode ? (
            <Link href={`/episodes/${previousEpisode.slug}`} className="rounded-[1.8rem] border border-white/10 bg-white/[0.04] p-6 transition hover:border-white/20">
              <p className="text-xs uppercase tracking-[0.26em] text-[#9AA6BC]">Previous</p>
              <h4 className="mt-3 text-2xl text-white">{previousEpisode.title}</h4>
            </Link>
          ) : (
            <div />
          )}
          {nextEpisode ? (
            <Link
              href={`/episodes/${nextEpisode.slug}`}
              className="rounded-[1.8rem] border border-white/10 bg-white/[0.04] p-6 text-right transition hover:border-white/20"
            >
              <p className="text-xs uppercase tracking-[0.26em] text-[#9AA6BC]">Next</p>
              <h4 className="mt-3 text-2xl text-white">{nextEpisode.title}</h4>
              <ArrowRight className="ml-auto mt-4 h-5 w-5 text-[#49D6E5]" />
            </Link>
          ) : null}
        </section>
      </section>

      <FloatingPlayer title={episode.title} />
    </>
  );
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-[1.8rem] border border-white/10 bg-white/[0.04] p-6">
      <p className="text-xs uppercase tracking-[0.3em] text-[#49D6E5]">{title}</p>
      <div className="mt-5">{children}</div>
    </section>
  );
}
