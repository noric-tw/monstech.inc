"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";

import { FAQ } from "@/types/content";
import { cn } from "@/lib/utils";

export function FAQAccordion({ items }: { items: FAQ[] }) {
  const [openIndex, setOpenIndex] = useState(0);

  return (
    <div className="space-y-3">
      {items.map((item, index) => {
        const isOpen = openIndex === index;
        return (
          <div key={item.question} className="rounded-[1.6rem] border border-white/10 bg-white/[0.04]">
            <button
              onClick={() => setOpenIndex(isOpen ? -1 : index)}
              className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
            >
              <span className="text-base text-white">{item.question}</span>
              <ChevronDown className={cn("h-5 w-5 text-[#9AA6BC] transition", isOpen && "rotate-180")} />
            </button>
            {isOpen ? <p className="px-5 pb-5 text-sm leading-7 text-[#C7D2E7]">{item.answer}</p> : null}
          </div>
        );
      })}
    </div>
  );
}
