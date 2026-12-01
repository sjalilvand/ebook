import { NextResponse } from "next/server";
import { getActiveState, readStateFile } from "@/lib/pyar/state";
import { buildEvaluation, overviewKpis } from "@/lib/pyar/eval-engine";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function GET() {
  const state = await getActiveState();
  if (!state) {
    return NextResponse.json({ error: "no-state" }, { status: 503 });
  }
  const evaluation = buildEvaluation(state);
  const real = await readStateFile();
  return NextResponse.json({
    mode: state.mode,
    generatedAt: state.generatedAt,
    period: state.period,
    sourceLabel: state.sourceLabel,
    fileCount: Object.keys(state.files).length,
    totalRows: Object.values(state.files).reduce((s, f) => s + f.rows, 0),
    hasRealUpload: !!real,
    kpis: overviewKpis(state),
    evaluation,
  });
}
