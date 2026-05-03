"use client";

import { Search, SlidersHorizontal } from "lucide-react";

import { cn } from "@/lib/utils";

type SearchBarProps = {
  placeholder: string;
  value?: string;
  name?: string;
  onChange?: (value: string) => void;
  className?: string;
  showFiltersButton?: boolean;
  tone?: "dark" | "light";
};

export function SearchBar({
  placeholder,
  value,
  name,
  onChange,
  className,
  showFiltersButton = false,
  tone = "dark",
}: SearchBarProps) {
  const isLight = tone === "light";

  return (
    <div
      className={cn(
        "group flex items-center gap-3 rounded-[1.75rem] px-4 py-4 transition",
        isLight
          ? "border border-black/10 bg-[#f7f3ec] shadow-[0_10px_30px_rgba(16,24,40,0.06)] hover:border-black/20 hover:bg-white"
          : "border border-white/10 bg-white/[0.04] shadow-signal hover:border-[#49D6E5]/25 hover:bg-white/[0.06]",
        className,
      )}
    >
      <Search className={cn("h-5 w-5 shrink-0", isLight ? "text-[#6c645b]" : "text-[#49D6E5]")} />
      <input
        {...(typeof onChange === "function" ? { value } : { defaultValue: value })}
        name={name}
        onChange={(event) => onChange?.(event.target.value)}
        placeholder={placeholder}
        className={cn(
          "w-full bg-transparent text-sm outline-none",
          isLight ? "text-[#111111] placeholder:text-[#8e867d]" : "text-white placeholder:text-[#9AA6BC]",
        )}
      />
      {showFiltersButton ? (
        <button
          className={cn(
            "rounded-full px-3 py-2 text-xs transition",
            isLight
              ? "border border-black/10 bg-white text-[#111111] hover:bg-[#f3eee5]"
              : "border border-white/10 bg-white/5 text-[#F4F7FB] hover:bg-white/10",
          )}
        >
          <SlidersHorizontal className="mr-1 inline h-4 w-4" />
          Filters
        </button>
      ) : null}
    </div>
  );
}
