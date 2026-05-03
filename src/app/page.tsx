import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { ArchiveMosaic } from "@/components/sections/archive-mosaic";
import { NewsletterSection } from "@/components/sections/newsletter-section";
import { SourceNetwork } from "@/components/sections/source-network";
import { TrustStrip } from "@/components/sections/trust-strip";
import { EpisodeCard } from "@/components/ui/episode-card";
import { SeriesCard } from "@/components/ui/series-card";
import { TopicCard } from "@/components/ui/topic-card";
import { episodes, featuredAnalysis, featuredEpisode, seriesList, topics } from "@/data/site";
import { getSyncedItems } from "@/lib/content-feed";

export default function HomePage() {
  const syncedItems = getSyncedItems(9);

  return (
    <div className="bg-[#f3eee5] text-[#111111]">
      <section className="container-shell pb-18 pt-12">
        <div className="grid gap-8 xl:grid-cols-[0.88fr_1.12fr]">
          <div className="rounded-[2.4rem] border border-black/10 bg-[#111111] p-8 text-white shadow-[0_25px_80px_rgba(17,17,17,0.28)] lg:p-10">
            <p className="text-xs uppercase tracking-[0.35em] text-[#49D6E5]">Technology Observation Station</p>
            <h1 className="mt-6 max-w-2xl text-5xl leading-[1.02] text-white md:text-6xl">
              Understand Big Tech. Understand the rules of work in the AI era.
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-8 text-[#d3d6de]">
              用科技公司的策略、AI 競爭、供應鏈與平台權力，解釋這個時代真正的遊戲規則。
            </p>
            <div className="mt-10 flex flex-wrap gap-3">
              <Link href="/episodes" className="rounded-full bg-[#f4f1ea] px-6 py-3 text-sm text-[#111111] transition hover:bg-white">
                Explore Archive
              </Link>
              <Link href="/about" className="rounded-full border border-white/15 px-6 py-3 text-sm text-white transition hover:bg-white/5">
                About Monstech
              </Link>
            </div>
            <div className="mt-12 grid grid-cols-2 gap-4">
              {[
                "Big tech strategy",
                "AI & work rules",
                "Semiconductor geopolitics",
                "Searchable long-tail archive",
              ].map((item) => (
                <div key={item} className="rounded-[1.2rem] border border-white/10 bg-white/5 px-4 py-4 text-sm text-[#d3d6de]">
                  {item}
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-[2.4rem] border border-black/10 bg-[radial-gradient(circle_at_top,rgba(31,99,216,0.12),transparent_45%),linear-gradient(180deg,#1b1b1b_0%,#111111_100%)] p-4 shadow-[0_25px_80px_rgba(17,17,17,0.18)]">
            <div className="grid h-full gap-4 md:grid-cols-[0.95fr_1.05fr]">
              <div className="flex flex-col justify-between rounded-[2rem] border border-white/10 bg-black/20 p-6">
                <div>
                  <p className="text-xs uppercase tracking-[0.28em] text-[#49D6E5]">Signal of the week</p>
                  <h2 className="mt-4 text-4xl leading-tight text-white">{featuredEpisode.title}</h2>
                  <p className="mt-5 text-base leading-8 text-[#cad3df]">{featuredEpisode.subtitle}</p>
                </div>
                <Link href={`/episodes/${featuredEpisode.slug}`} className="inline-flex items-center text-sm text-[#f4f7fb]">
                  Open feature
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </div>
              <div className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-[radial-gradient(circle_at_center,rgba(73,214,229,0.22),rgba(11,16,32,0.96)_58%)]">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,transparent_0%,transparent_34%,rgba(255,255,255,0.06)_35%,transparent_36%,transparent_47%,rgba(255,255,255,0.06)_48%,transparent_49%,transparent_60%,rgba(255,255,255,0.06)_61%,transparent_62%)]" />
                <div className="absolute inset-0 bg-[conic-gradient(from_120deg,transparent_0deg,rgba(73,214,229,0.26)_40deg,transparent_72deg)]" />
                <div className="absolute left-1/2 top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#49D6E5] shadow-[0_0_30px_rgba(73,214,229,0.8)]" />
                <div className="absolute bottom-6 left-6 right-6 rounded-[1.4rem] border border-white/10 bg-black/25 p-4 text-white backdrop-blur-sm">
                  <p className="text-xs uppercase tracking-[0.28em] text-[#49D6E5]">Monster Radar</p>
                  <p className="mt-3 font-serif text-2xl">Observation over hype</p>
                  <p className="mt-3 text-sm text-[#cdd6e2]">不用黑膠隱喻，用掃描、監測與解碼作為 Monstech 的主視覺語言。</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="container-shell pb-16">
        <div className="mb-8 flex items-end justify-between gap-6">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-[#6f685f]">Archive Wall</p>
            <h2 className="mt-4 text-5xl">A collectible content surface for Monstech.</h2>
          </div>
          <Link href="/episodes" className="hidden items-center text-sm text-[#4f4b46] transition hover:text-[#111111] md:inline-flex">
            Browse full library
            <ArrowRight className="ml-2 h-4 w-4" />
          </Link>
        </div>
        <ArchiveMosaic episodes={episodes} syncedItems={syncedItems} />
      </section>

      <section className="border-y border-black/10 bg-[#0f1220] py-16 text-white">
        <div className="container-shell">
          <div className="mb-8 flex items-end justify-between gap-6">
            <div>
              <p className="text-xs uppercase tracking-[0.34em] text-[#49D6E5]">Topic Entry Points</p>
              <h2 className="mt-4 text-4xl text-white">Choose the signal layer you want to decode.</h2>
            </div>
            <Link href="/topics" className="hidden items-center text-sm text-[#C7D2E7] transition hover:text-white md:inline-flex">
              Explore knowledge map
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </div>
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {topics.map((topic) => (
              <TopicCard key={topic.slug} topic={topic} />
            ))}
          </div>
        </div>
      </section>

      <section className="container-shell py-16">
        <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
          <div>
            <p className="text-xs uppercase tracking-[0.34em] text-[#6f685f]">Featured Episode</p>
            <div className="mt-5">
              <EpisodeCard episode={featuredEpisode} featured tone="light" />
            </div>
          </div>
          <div>
            <p className="text-xs uppercase tracking-[0.34em] text-[#6f685f]">Featured Analysis</p>
            <div className="mt-5">
              <EpisodeCard episode={featuredAnalysis} tone="light" />
            </div>
          </div>
        </div>
      </section>

      <section className="container-shell pb-16">
        <div className="mb-8 flex items-end justify-between gap-6">
          <div>
            <p className="text-xs uppercase tracking-[0.34em] text-[#6f685f]">Synced Network</p>
            <h2 className="mt-4 text-4xl">Latest from Vocus, YouTube, Substack, and curated inbox archives.</h2>
          </div>
        </div>
        <SourceNetwork items={syncedItems} />
      </section>

      <section className="container-shell pb-16">
        <div className="mb-8 flex items-end justify-between gap-6">
          <div>
            <p className="text-xs uppercase tracking-[0.34em] text-[#6f685f]">Curated Series</p>
            <h2 className="mt-4 text-4xl">Editorial systems, not one-off episodes.</h2>
          </div>
          <Link href="/series" className="hidden items-center text-sm text-[#4f4b46] transition hover:text-[#111111] md:inline-flex">
            See all series
            <ArrowRight className="ml-2 h-4 w-4" />
          </Link>
        </div>
        <div className="grid gap-5 lg:grid-cols-3">
          {seriesList.map((series) => (
            <SeriesCard key={series.slug} series={series} />
          ))}
        </div>
      </section>

      <TrustStrip />
      <NewsletterSection />
    </div>
  );
}
