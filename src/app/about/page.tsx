import { TrustStrip } from "@/components/sections/trust-strip";
import { PageHero } from "@/components/sections/page-hero";

const blocks = [
  {
    title: "What Monstech is",
    body: "A premium, bilingual technology strategy archive built to outlast the news cycle. It treats episodes, analysis, themes, and references as long-term knowledge assets rather than disposable media posts.",
  },
  {
    title: "Why the brand exists",
    body: "Because most conversations about big tech are either too shallow, too fragmented, or too trapped inside product news. Monstech exists to translate power structures into usable understanding.",
  },
  {
    title: "Who it is for",
    body: "Operators, founders, researchers, ambitious professionals, and serious learners who want to understand not just what happened in tech, but what rules are changing underneath it.",
  },
  {
    title: "Content scope",
    body: "Big tech strategy, AI competition, platform economics, semiconductors, supply chains, geopolitics, management logic, books, and cross-disciplinary pattern recognition.",
  },
  {
    title: "Trust signals",
    body: "Structured archive design, searchable topics, recurring series systems, strategic framing, and a publishing approach that supports citation, revisit, and long-tail SEO.",
  },
  {
    title: "How to collaborate",
    body: "Monstech can support editorial partnerships, strategic briefings, custom research, internal talks, sponsorship, and premium audience-facing collaboration formats.",
  },
];

export default function AboutPage() {
  return (
    <>
      <PageHero
        eyebrow="About Monstech"
        title="An archive built to help people understand the age, not just keep up with it."
        description="Monstech, Inc. is a technology observation station for the AI era. It organizes complex shifts in big tech, platforms, chips, geopolitics, and work into a clear archive people can search, return to, cite, and build on."
        aside={
          <div className="rounded-[2rem] border border-white/10 bg-gradient-to-br from-[#1F63D8]/20 via-[#121A2B] to-[#0B1020] p-7">
            <p className="text-xs uppercase tracking-[0.28em] text-[#49D6E5]">Positioning</p>
            <p className="mt-4 text-2xl leading-10 text-white">
              Not a generic podcast site. A premium technology strategy archive.
            </p>
          </div>
        }
      />
      <TrustStrip />
      <section className="container-shell py-16">
        <div className="grid gap-6 lg:grid-cols-2">
          {blocks.map((block) => (
            <article key={block.title} className="rounded-[1.8rem] border border-white/10 bg-white/[0.04] p-6">
              <h2 className="text-2xl text-white">{block.title}</h2>
              <p className="mt-4 text-sm leading-7 text-[#C7D2E7]">{block.body}</p>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
