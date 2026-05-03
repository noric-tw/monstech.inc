import type { Metadata } from "next";

import { KnowledgeDemoClient } from "@/components/knowledge/knowledge-demo-client";
import { getKnowledgeDemoData } from "@/lib/knowledge-demo";

export const metadata: Metadata = {
  title: "Knowledge OS Demo | Monstech",
  description: "Interactive demo for the Monstech book knowledge base.",
};

export default function KnowledgePage() {
  const data = getKnowledgeDemoData();

  return <KnowledgeDemoClient data={data} />;
}
