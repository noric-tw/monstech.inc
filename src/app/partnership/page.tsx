import { PageHero } from "@/components/sections/page-hero";

const formats = [
  "Sponsored editorial series",
  "Research-backed partner briefings",
  "Live conversations or salons",
  "Premium newsletter / report collaborations",
  "Custom strategic content for executive audiences",
  "Media kit and archive licensing packages",
];

export default function PartnershipPage() {
  return (
    <>
      <PageHero
        eyebrow="Partnership / Contact"
        title="Work with Monstech on high-trust, high-context technology storytelling."
        description="For brands, institutions, and platforms that want smarter conversations around AI, big tech strategy, semiconductors, and the future of work."
      />
      <section className="container-shell pb-16">
        <div className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
          <div className="rounded-[1.8rem] border border-white/10 bg-gradient-to-br from-[#1F63D8]/18 via-[#121A2B] to-[#0B1020] p-7">
            <p className="text-xs uppercase tracking-[0.28em] text-[#49D6E5]">Audience profile</p>
            <div className="mt-6 grid gap-4 md:grid-cols-2">
              <AudienceStat value="Operators" label="Founders, product leaders, strategists" />
              <AudienceStat value="Researchers" label="People who revisit and cite content" />
              <AudienceStat value="Bilingual" label="Chinese + global technology framing" />
              <AudienceStat value="Premium" label="Depth-first, not mass-market clickbait" />
            </div>
          </div>
          <div className="rounded-[1.8rem] border border-white/10 bg-white/[0.04] p-7">
            <p className="text-xs uppercase tracking-[0.28em] text-[#49D6E5]">Collaboration formats</p>
            <div className="mt-5 grid gap-3">
              {formats.map((format) => (
                <div key={format} className="rounded-[1.3rem] border border-white/10 bg-[#0B1020]/60 px-4 py-3 text-sm text-[#C7D2E7]">
                  {format}
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <div className="rounded-[1.8rem] border border-white/10 bg-white/[0.04] p-6">
            <h2 className="text-2xl text-white">Brand introduction</h2>
            <p className="mt-4 text-sm leading-7 text-[#C7D2E7]">
              Monstech is a premium technology strategy archive that turns media into durable knowledge
              infrastructure. It is designed for repeat visits, AI-friendly indexing, and long-tail authority.
            </p>
          </div>
          <div className="rounded-[1.8rem] border border-dashed border-[#49D6E5]/30 bg-[#0B1020]/50 p-6">
            <h2 className="text-2xl text-white">Contact / media kit</h2>
            <p className="mt-4 text-sm leading-7 text-[#C7D2E7]">
              Placeholder for audience stats, partnership deck, logo assets, approved visuals, and campaign examples.
            </p>
            <p className="mt-6 rounded-full border border-white/10 px-4 py-3 text-sm text-[#F4F7FB]">
              partnerships@monstech.inc
            </p>
          </div>
        </div>
      </section>
    </>
  );
}

function AudienceStat({ value, label }: { value: string; label: string }) {
  return (
    <div className="rounded-[1.4rem] border border-white/10 bg-[#0B1020]/55 p-4">
      <p className="text-2xl text-white">{value}</p>
      <p className="mt-2 text-sm leading-7 text-[#9AA6BC]">{label}</p>
    </div>
  );
}
