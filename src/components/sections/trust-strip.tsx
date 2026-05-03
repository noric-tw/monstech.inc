import { trustSignals } from "@/data/site";

export function TrustStrip() {
  return (
    <section className="border-y border-white/10 bg-white/[0.03]">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-4 px-6 py-5 text-center lg:px-10">
        {trustSignals.map((signal, index) => (
          <div key={signal} className="flex items-center gap-4">
            <span className="text-sm uppercase tracking-[0.22em] text-[#C7D2E7]">{signal}</span>
            {index < trustSignals.length - 1 ? <span className="hidden text-[#49D6E5] md:inline">•</span> : null}
          </div>
        ))}
      </div>
    </section>
  );
}
