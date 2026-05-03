import type { Metadata } from "next";

import "@/app/globals.css";
import { AppShell } from "@/components/layout/app-shell";

export const metadata: Metadata = {
  title: "Monstech, Inc. | Technology Strategy Archive",
  description:
    "Monstech, Inc. is a searchable editorial archive decoding big tech strategy, AI competition, semiconductor power, platform control, and the rules of work in the AI era.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-Hant" suppressHydrationWarning>
      <body className="bg-[#0B1020] text-[#F4F7FB] antialiased">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
