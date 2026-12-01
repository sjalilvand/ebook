import { NextResponse } from "next/server";
import { resetState } from "@/lib/pyar/state";

export const runtime = "nodejs";

export async function POST() {
  await resetState();
  return NextResponse.json({ ok: true });
}
