import Image from "next/image";

import { SearchBar } from "@/components/ui/search-bar";

export function NewsletterSection() {
  return (
    <section className="px-6 py-16 lg:px-10">
      <div className="mx-auto grid max-w-7xl gap-8 overflow-hidden rounded-[2rem] border border-white/10 bg-gradient-to-br from-[#121A2B] via-[#101729] to-[#0B1020] p-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:p-10">
        <div>
          <p className="text-xs uppercase tracking-[0.35em] text-[#49D6E5]">Newsletter & Community</p>
          <h2 className="mt-5 max-w-2xl font-serif text-4xl text-white">Receive the week’s clearest technology signals.</h2>
          <p className="mt-5 max-w-2xl text-base leading-8 text-[#C7D2E7]">
            Monstech curates the shifts that actually matter: AI distribution battles, platform rule changes,
            semiconductor chokepoints, and the management logic of the AI era.
          </p>
          <div className="mt-8 max-w-xl">
            <SearchBar placeholder="Enter your email to receive the signal briefing" />
          </div>
        </div>
        <div className="relative flex justify-center">
          <div className="absolute inset-0 m-auto h-48 w-48 rounded-full bg-[#49D6E5]/15 blur-3xl" />
          <Image
            src="/brand/monster-footer.png"
            alt="Monstech mascot"
            width={420}
            height={420}
            className="relative z-10 max-h-[360px] w-auto rounded-[1.6rem] border border-white/10 object-contain"
          />
        </div>
      </div>
    </section>
  );
}
