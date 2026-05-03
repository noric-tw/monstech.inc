import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

import { Topic } from "@/types/content";

export function TopicCard({ topic }: { topic: Topic }) {
  return (
    <Link
      href={`/topics#${topic.slug}`}
      className="group rounded-[1.8rem] border border-white/10 bg-gradient-to-b from-white/[0.06] to-white/[0.02] p-6 transition hover:-translate-y-1 hover:border-[#49D6E5]/30 hover:bg-white/[0.08]"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-[#49D6E5]">{topic.signalLabel}</p>
          <h3 className="mt-4 font-serif text-2xl text-white">{topic.name}</h3>
        </div>
        <ArrowUpRight className="mt-1 h-5 w-5 text-[#9AA6BC] transition group-hover:text-white" />
      </div>
      <p className="mt-4 text-sm leading-7 text-[#C7D2E7]">{topic.description}</p>
      <p className="mt-6 border-t border-white/10 pt-4 text-sm text-[#9AA6BC]">{topic.whyItMatters}</p>
    </Link>
  );
}
