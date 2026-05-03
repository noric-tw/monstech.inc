import { Quote } from "@/types/content";

export function QuoteBlock({ item }: { item: Quote }) {
  return (
    <blockquote className="rounded-[1.8rem] border border-white/10 bg-gradient-to-b from-white/[0.08] to-white/[0.03] p-6">
      <p className="font-serif text-2xl leading-10 text-white">“{item.quote}”</p>
      <p className="mt-5 text-sm leading-7 text-[#9AA6BC]">{item.insight}</p>
    </blockquote>
  );
}
