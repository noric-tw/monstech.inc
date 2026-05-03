import { NextResponse } from "next/server";

import { buildDashboardSnapshot } from "@/lib/dashboard/build-dashboard-snapshot";

export async function GET() {
  const result = await buildDashboardSnapshot();

  return NextResponse.json({
    ok: true,
    generatedAt: result.generatedAt,
    source: result.source,
    product: "monster-tech-ops-dashboard",
    snapshot: result.snapshot,
    providers: result.providerStates,
  });
}
