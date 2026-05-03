import { NextResponse } from "next/server";

import { getSyncedSnapshot } from "@/lib/content-feed";

export async function GET() {
  return NextResponse.json(getSyncedSnapshot());
}
