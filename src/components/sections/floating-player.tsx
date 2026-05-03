"use client";

import { Play } from "lucide-react";

export function FloatingPlayer({ title }: { title: string }) {
  return (
    <div className="fixed bottom-4 left-1/2 z-40 w-[calc(100%-1.5rem)] max-w-3xl -translate-x-1/2 rounded-full border border-white/10 bg-[#0B1020]/90 p-3 shadow-signal backdrop-blur-xl">
      <div className="flex items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <button className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#1F63D8] text-white">
            <Play className="ml-0.5 h-5 w-5 fill-current" />
          </button>
          <div className="min-w-0">
            <p className="text-[0.7rem] uppercase tracking-[0.28em] text-[#49D6E5]">Now playing</p>
            <p className="truncate text-sm text-white">{title}</p>
          </div>
        </div>
        <div className="hidden h-1.5 flex-1 rounded-full bg-white/10 md:block">
          <div className="h-full w-[34%] rounded-full bg-gradient-to-r from-[#49D6E5] to-[#1F63D8]" />
        </div>
        <span className="text-xs text-[#9AA6BC]">18:42 / 58:00</span>
      </div>
    </div>
  );
}
