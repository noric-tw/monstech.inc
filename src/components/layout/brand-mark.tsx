import { cn } from "@/lib/utils";

export function BrandMark({ compact = false, inverse = true }: { compact?: boolean; inverse?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <div
        className={cn(
          "relative flex h-12 w-12 items-center justify-center rounded-2xl shadow-signal",
          inverse ? "border border-white/10 bg-white/5" : "border border-black/10 bg-white",
        )}
      >
        <div className="absolute inset-[6px] rounded-xl bg-gradient-to-br from-[#49D6E5]/80 via-[#1F63D8]/70 to-[#0B1020]" />
        <div className="relative h-7 w-3 rounded-t-full bg-white/90 shadow-[0_0_0_1px_rgba(11,16,32,0.28)]">
          <div className="absolute -top-1.5 left-1/2 h-3.5 w-5 -translate-x-1/2 rounded-full bg-[#0B1020]" />
          <div className="absolute -top-0.5 left-1/2 h-2 w-3 -translate-x-1/2 rounded-full bg-white/90" />
          <div className="absolute top-0 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-[#1F63D8]" />
        </div>
      </div>
      <div>
        <div className="flex items-center gap-2">
          <span className={cn("tracking-[0.32em]", inverse ? "text-white" : "text-[#111111]", compact ? "text-xs" : "text-sm")}>MONSTECH, INC.</span>
        </div>
        <p className={cn("font-serif", inverse ? "text-[#F4F7FB]" : "text-[#111111]", compact ? "text-base" : "text-xl")}>怪獸科技公司</p>
      </div>
    </div>
  );
}
