import { NextResponse } from "next/server";
import { aggregateFile, type PyarState } from "@/lib/pyar/aggregate";
import { readStateFile, writeState } from "@/lib/pyar/state";

export const runtime = "nodejs";
export const maxDuration = 300;

export async function POST(req: Request) {
  try {
    const form = await req.formData();
    const entries = form.getAll("files");
    const files = entries.filter((e): e is File => e instanceof File);
    if (!files.length) {
      return NextResponse.json({ error: "no-files" }, { status: 400 });
    }

    const current: PyarState = (await readStateFile()) || {
      mode: "real",
      generatedAt: new Date().toISOString(),
      period: "۱۴۰۵",
      sourceLabel: "بارگذاری فایل‌های CSV از سامانه راهنیکان",
      files: {},
    };

    const results: { fileName: string; defId: string | null; defTitle: string | null; rows: number; detectedBy: string; dupRows: number | null; emptyCols: string[]; warnings: string[] }[] = [];

    for (const file of files) {
      const name = file.name || "file.csv";
      try {
        const stat = await aggregateFile(file, name);
        const key = stat.defId || `unknown:${name}`;
        current.files[key] = stat;
        const warnings: string[] = [];
        if (!stat.defId) warnings.push("نوع فایل شناسایی نشد؛ داده ذخیره شد اما در گزارش حوزه‌ها استفاده نمی‌شود.");
        if (stat.dupRows && stat.dupRows > 0) warnings.push(`${stat.dupRows.toLocaleString("fa-IR")} ردیف کاملاً تکراری.`);
        if (stat.emptyCols.length) warnings.push(`ستون‌های خالی: ${stat.emptyCols.join("، ")}`);
        if (stat.rows === 1_000_000) warnings.push("تعداد رکورد دقیقاً ۱٬۰۰۰٬۰۰۰ است؛ احتمال سقف استخراج.");
        results.push({
          fileName: name,
          defId: stat.defId,
          defTitle: stat.defTitle,
          rows: stat.rows,
          detectedBy: stat.detectedBy,
          dupRows: stat.dupRows,
          emptyCols: stat.emptyCols,
          warnings,
        });
      } catch (e) {
        results.push({
          fileName: name,
          defId: null,
          defTitle: null,
          rows: 0,
          detectedBy: "error",
          dupRows: null,
          emptyCols: [],
          warnings: [`خطا در پردازش فایل: ${e instanceof Error ? e.message : String(e)}`],
        });
      }
    }

    current.mode = "real";
    current.generatedAt = new Date().toISOString();
    current.sourceLabel = "بارگذاری مستقیم فایل‌های CSV از سامانه راهنیکان";
    await writeState(current);

    return NextResponse.json({ ok: true, processed: results.length, results });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : String(e) }, { status: 500 });
  }
}
