import Image from "next/image";
import Link from "next/link";

export function MascotEmptyState({
  title,
  body,
  ctaLabel,
  ctaHref,
}: {
  title: string;
  body: string;
  ctaLabel: string;
  ctaHref: string;
}) {
  return (
    <div className="rounded-[2rem] border border-white/10 bg-white/[0.04] p-8 text-center">
      <div className="mx-auto max-w-[220px]">
        <Image
          src="/brand/monster-footer.png"
          alt="Monstech mascot"
          width={240}
          height={240}
          className="mx-auto rounded-[1.5rem] border border-white/10"
        />
      </div>
      <h2 className="mt-6 font-serif text-3xl text-white">{title}</h2>
      <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-[#C7D2E7]">{body}</p>
      <Link
        href={ctaHref}
        className="mt-6 inline-flex rounded-full bg-[#1F63D8] px-5 py-3 text-sm text-white transition hover:bg-[#2c72ee]"
      >
        {ctaLabel}
      </Link>
    </div>
  );
}
