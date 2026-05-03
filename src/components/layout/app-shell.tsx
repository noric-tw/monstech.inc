"use client";

import { usePathname } from "next/navigation";

import { Footer } from "@/components/layout/footer";
import { Navbar } from "@/components/layout/navbar";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isOpsRoute =
    pathname === "/dashboard" ||
    pathname.startsWith("/dashboard/") ||
    pathname === "/ops" ||
    pathname.startsWith("/ops/");

  if (isOpsRoute) {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,rgba(31,99,216,0.12),transparent_28%),linear-gradient(180deg,#0B1020_0%,#0A0F1D_46%,#080D18_100%)]">
      <Navbar />
      <main>{children}</main>
      <Footer />
    </div>
  );
}
