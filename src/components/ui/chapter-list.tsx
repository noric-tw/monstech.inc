import { Chapter } from "@/types/content";

export function ChapterList({ chapters }: { chapters: Chapter[] }) {
  return (
    <div className="space-y-4">
      {chapters.map((chapter) => (
        <div key={`${chapter.time}-${chapter.title}`} className="rounded-[1.6rem] border border-white/10 bg-white/[0.04] p-5">
          <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.28em] text-[#49D6E5]">{chapter.time}</p>
              <h3 className="mt-2 text-lg text-white">{chapter.title}</h3>
            </div>
            <span className="rounded-full border border-white/10 px-3 py-1 text-xs text-[#9AA6BC]">Chapter</span>
          </div>
          <p className="mt-3 text-sm leading-7 text-[#C7D2E7]">{chapter.summary}</p>
        </div>
      ))}
    </div>
  );
}
