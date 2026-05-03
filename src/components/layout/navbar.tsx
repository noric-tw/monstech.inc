"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Search } from "lucide-react";
import { motion } from "framer-motion";

import { navItems } from "@/data/site";
import { BrandMark } from "@/components/layout/brand-mark";
import { SearchBar } from "@/components/ui/search-bar";

export function Navbar() {
  const pathname = usePathname();
  const isLight = pathname === "/" || pathname === "/episodes" || pathname === "/search";

  return (
    <motion.header
      initial={{ y: -16, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.45 }}
      className={isLight ? "sticky top-0 z-50 border-b border-black/5 bg-[#f3eee5]/92 backdrop-blur-xl" : "sticky top-0 z-50 border-b border-white/10 bg-[#0B1020]/80 backdrop-blur-xl"}
    >
      <div className="mx-auto grid max-w-7xl grid-cols-[auto_1fr_auto] items-center gap-6 px-6 py-4 lg:px-10">
        <Link href="/" className="shrink-0">
          <BrandMark compact inverse={!isLight} />
        </Link>

        <div className="hidden md:block">
          <div className="mx-auto max-w-xl">
            <SearchBar
              placeholder="Search companies, topics, people, countries, books"
              tone={isLight ? "light" : "dark"}
              className="py-3"
            />
          </div>
        </div>

        <div className="flex items-center gap-3">
          <nav className="hidden items-center gap-5 xl:flex">
            {navItems.slice(1).map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={isLight ? "text-sm text-[#6f685f] transition hover:text-[#111111]" : "text-sm text-[#9AA6BC] transition hover:text-white"}
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <Link
            href="/search"
            className={isLight ? "hidden rounded-full border border-black/10 bg-transparent px-4 py-2 text-sm text-[#111111] transition hover:bg-white md:flex" : "hidden rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-[#F4F7FB] transition hover:border-[#49D6E5]/40 hover:bg-white/10 md:flex"}
          >
            <Search className="mr-2 h-4 w-4" />
            Listen
          </Link>
          <button
            aria-label="Open navigation"
            className={isLight ? "rounded-full border border-black/10 bg-transparent p-2.5 text-[#111111] lg:hidden" : "rounded-full border border-white/10 bg-white/5 p-2.5 text-white lg:hidden"}
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </div>
    </motion.header>
  );
}
