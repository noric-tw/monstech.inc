import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { SearchBar } from "@/components/ui/search-bar";
import { RadarVisual } from "@/components/sections/radar-visual";
import { siteStats } from "@/data/site";

export function HeroSection() {
  return (
    <section className="relative overflow-hidden px-6 pb-18 pt-10 lg:px-10 lg:pb-24 lg:pt-14">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(31,99,216,0.18),transparent_35%),radial-gradient(circle_at_80%_18%,rgba(73,214,229,0.12),transparent_30%)]" />
      <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
        <div className="relative z-10">
          <p className="mb-6 text-xs uppercase tracking-[0.35em] text-[#49D6E5]">Technology Observation Station</p>
          <h1 className="max-w-4xl font-serif text-5xl leading-[1.02] text-white md:text-6xl xl:text-7xl">
            Understand Big Tech. Understand the rules of work in the AI era.
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-8 text-[#C7D2E7]">
            From platform power, AI wars, supply chains, and geopolitics to career choices and the hidden
            logic of modern work, Monstech, Inc. translates the most complex forces of this era into strategy
            you can actually understand.
          </p>

          <div className="mt-8 max-w-2xl">
            <SearchBar placeholder="Search companies, topics, people, countries, books" />
          </div>

          <div className="mt-8 flex flex-col gap-4 sm:flex-row">
            <Link
              href="/episodes"
              className="inline-flex items-center justify-center rounded-full bg-[#1F63D8] px-6 py-3.5 text-sm font-medium text-white transition hover:bg-[#2c72ee]"
            >
              Explore the Archive
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
            <Link
              href="/about"
              className="inline-flex items-center justify-center rounded-full border border-white/10 bg-white/5 px-6 py-3.5 text-sm font-medium text-[#F4F7FB] transition hover:border-[#49D6E5]/30 hover:bg-white/10"
            >
              What Monstech Tracks
            </Link>
          </div>

          <div className="mt-12 grid grid-cols-2 gap-4 md:grid-cols-4">
            {siteStats.map((stat) => (
              <div key={stat.label} className="rounded-[1.5rem] border border-white/10 bg-white/[0.04] p-4">
                <p className="text-2xl font-semibold text-white">{stat.value}</p>
                <p className="mt-2 text-xs uppercase tracking-[0.18em] text-[#9AA6BC]">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10">
          <RadarVisual />
        </div>
      </div>
    </section>
  );
}
