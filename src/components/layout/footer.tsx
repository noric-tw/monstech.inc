import Image from "next/image";
import Link from "next/link";

import { BrandMark } from "@/components/layout/brand-mark";

export function Footer() {
  return (
    <footer className="border-t border-white/10 bg-[#080d18] px-6 py-14 lg:px-10">
      <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[1.1fr_0.9fr]">
        <div>
          <BrandMark />
          <p className="mt-6 max-w-xl text-sm leading-7 text-[#9AA6BC]">
            Monstech, Inc. is a searchable editorial archive for people who want to understand big tech,
            AI competition, semiconductor power, platform rules, and the future of work with more clarity.
          </p>
          <div className="mt-6 flex gap-4 text-sm text-[#C7D2E7]">
            <Link href="/about">About</Link>
            <Link href="/partnership">Partnership</Link>
            <Link href="/search">Search</Link>
          </div>
        </div>
        <div className="flex items-center justify-end">
          <Image
            src="/brand/monster-footer.png"
            alt="Monstech footer visual"
            width={340}
            height={340}
            className="max-h-[200px] w-auto rounded-[1.5rem] border border-white/10 object-contain"
          />
        </div>
      </div>
      <div className="mx-auto mt-10 flex max-w-7xl flex-col gap-3 border-t border-white/10 pt-6 text-xs uppercase tracking-[0.24em] text-[#66748E] md:flex-row md:items-center md:justify-between">
        <span>Observation station for the AI era</span>
        <span>Monstech, Inc. © 2026</span>
      </div>
    </footer>
  );
}
