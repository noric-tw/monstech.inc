"use client";

import { motion } from "framer-motion";

export function RadarVisual() {
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[540px] overflow-hidden rounded-[2rem] border border-white/10 bg-[radial-gradient(circle_at_center,rgba(73,214,229,0.16),rgba(11,16,32,0.96)_58%)] shadow-signal">
      <div className="absolute inset-0 bg-signal-grid bg-[size:48px_48px] opacity-30" />
      <div className="absolute inset-6 rounded-[1.6rem] border border-white/10" />
      <div className="absolute inset-1/2 h-[86%] w-px -translate-x-1/2 -translate-y-1/2 bg-gradient-to-b from-transparent via-white/25 to-transparent" />
      <div className="absolute inset-1/2 h-px w-[86%] -translate-x-1/2 -translate-y-1/2 bg-gradient-to-r from-transparent via-white/25 to-transparent" />
      {[22, 38, 54, 70, 86].map((size) => (
        <div
          key={size}
          className="absolute left-1/2 top-1/2 rounded-full border border-white/10"
          style={{
            width: `${size}%`,
            height: `${size}%`,
            transform: "translate(-50%, -50%)",
          }}
        />
      ))}

      <motion.div
        className="absolute left-1/2 top-1/2 h-[42%] w-[42%] origin-top-left rounded-tr-full bg-gradient-to-r from-[#49D6E5]/35 via-[#49D6E5]/12 to-transparent blur-[1px]"
        animate={{ rotate: 360 }}
        transition={{ repeat: Number.POSITIVE_INFINITY, duration: 7, ease: "linear" }}
      />

      <motion.div
        className="absolute left-1/2 top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#49D6E5] shadow-[0_0_28px_rgba(73,214,229,0.75)]"
        animate={{ scale: [1, 1.4, 1] }}
        transition={{ repeat: Number.POSITIVE_INFINITY, duration: 2.8 }}
      />

      {[
        { top: "18%", left: "58%", delay: 0.3 },
        { top: "34%", left: "72%", delay: 1.2 },
        { top: "64%", left: "36%", delay: 0.9 },
        { top: "70%", left: "68%", delay: 1.8 },
      ].map((signal) => (
        <motion.div
          key={`${signal.top}-${signal.left}`}
          className="absolute h-3 w-3 rounded-full bg-[#FF8A3D] shadow-[0_0_18px_rgba(255,138,61,0.8)]"
          style={{ top: signal.top, left: signal.left }}
          animate={{ opacity: [0.4, 1, 0.4], scale: [1, 1.4, 1] }}
          transition={{ repeat: Number.POSITIVE_INFINITY, duration: 2.4, delay: signal.delay }}
        />
      ))}

      <div className="absolute bottom-5 left-5 right-5 rounded-[1.4rem] border border-white/10 bg-black/25 px-5 py-4 backdrop-blur-md">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.28em] text-[#49D6E5]">Monster Radar</p>
            <p className="mt-2 font-serif text-xl text-white">Signal Scan Disc</p>
          </div>
          <div className="text-right">
            <p className="text-[0.65rem] uppercase tracking-[0.3em] text-[#9AA6BC]">Current sweep</p>
            <p className="mt-2 text-sm text-[#F4F7FB]">AI distribution, chips, platform rules</p>
          </div>
        </div>
      </div>
    </div>
  );
}
