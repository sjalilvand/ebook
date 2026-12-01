"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { CheckCircle2, CloudUpload, FileDown, Loader2, RefreshCcw, XCircle } from "lucide-react";
import { FILE_DEFS } from "@/lib/pyar/csv-registry";
import { faNum } from "@/lib/pyar/normalize";

interface UploadResult {
  fileName: string;
  defId: string | null;
  defTitle: string | null;
  rows: number;
  detectedBy: string;
  dupRows: number | null;
  emptyCols: string[];
  warnings: string[];
}

export function UploadPanel({ onDone }: { onDone: () => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [results, setResults] = useState<UploadResult[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [resetting, setResetting] = useState(false);

  const upload = async (files: FileList | File[]) => {
    const list = Array.from(files).filter((f) => /\.csv$/i.test(f.name) || f.type.includes("csv"));
    if (!list.length) {
      setError("فقط فایل‌های CSV پذیرفته می‌شود.");
      return;
    }
    setBusy(true);
    setError(null);
    setResults(null);
    try {
      const fd = new FormData();
      for (const f of list) fd.append("files", f);
      const res = await fetch("/api/pyar/ingest", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "خطا در بارگذاری");
      setResults(json.results);
      onDone();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const reset = async () => {
    setResetting(true);
    try {
      await fetch("/api/pyar/reset", { method: "POST" });
      setResults(null);
      onDone();
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="space-y-5">
      <Card className="border-stone-200 shadow-none">
        <CardHeader className="pb-2">
          <CardTitle className="text-base text-stone-800">بارگذاری خروجی‌های CSV سامانه راهنیکان</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div
            className={`rounded-xl border-2 border-dashed p-8 text-center transition-colors ${dragging ? "border-emerald-500 bg-emerald-50" : "border-stone-300 bg-stone-50/50"}`}
            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => { e.preventDefault(); setDragging(false); upload(e.dataTransfer.files); }}
          >
            <CloudUpload className="w-10 h-10 mx-auto text-emerald-700 mb-3" />
            <div className="text-sm text-stone-600 leading-6 mb-4">
              فایل‌های CSV را اینجا رها کنید یا از دکمه زیر استفاده کنید.<br />
              <span className="text-xs text-stone-400">
                تا ۲۵ فایل به‌طور هم‌زمان — نوع هر فایل به‌طور خودکار بر اساس نام و ستون‌ها شناسایی می‌شود.
              </span>
            </div>
            <input
              ref={inputRef}
              type="file"
              accept=".csv"
              multiple
              className="hidden"
              onChange={(e) => { if (e.target.files) upload(e.target.files); e.target.value = ""; }}
            />
            <Button onClick={() => inputRef.current?.click()} disabled={busy} className="bg-emerald-700 hover:bg-emerald-800">
              {busy ? <Loader2 className="w-4 h-4 ml-2 animate-spin" /> : null}
              {busy ? "در حال پردازش… (فایل‌های بزرگ ممکن است چند دقیقه طول بکشند)" : "انتخاب فایل‌های CSV"}
            </Button>
          </div>

          {error ? (
            <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</div>
          ) : null}

          {results ? (
            <div className="space-y-2">
              <div className="text-sm font-bold text-stone-700">نتیجه پردازش {faNum(results.length)} فایل:</div>
              <div className="space-y-2 max-h-96 overflow-y-auto thin-scroll">
                {results.map((r, i) => (
                  <div key={i} className={`rounded-lg border p-3 ${r.detectedBy === "error" ? "border-rose-200 bg-rose-50/50" : "border-stone-200 bg-white"}`}>
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2 min-w-0">
                        {r.detectedBy === "error" ? <XCircle className="w-4 h-4 text-rose-600 shrink-0" /> : <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
                        <span className="text-sm font-bold text-stone-700 truncate">{r.fileName}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        {r.defTitle ? <Badge className="bg-emerald-50 text-emerald-800 border-emerald-200 font-normal">{r.defTitle}</Badge> : null}
                        {r.rows ? <Badge variant="outline" className="text-[11px] border-stone-300 text-stone-500 font-normal">{faNum(r.rows)} رکورد</Badge> : null}
                      </div>
                    </div>
                    {r.warnings.length ? (
                      <ul className="mt-2 space-y-1 pr-6">
                        {r.warnings.map((w, j) => (
                          <li key={j} className="text-xs text-amber-700 list-disc">⚠ {w}</li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                ))}
              </div>
              <div className="text-xs text-stone-500">گزارش و ارزشیابی بر اساس آخرین بارگذاری به‌روزرسانی شد.</div>
            </div>
          ) : null}

          <div className="flex items-center gap-3 pt-2 border-t border-stone-100">
            <Button variant="outline" size="sm" onClick={reset} disabled={resetting} className="border-stone-300">
              {resetting ? <Loader2 className="w-4 h-4 ml-1 animate-spin" /> : <RefreshCcw className="w-4 h-4 ml-1" />}
              بازگشت به داده نمونه
            </Button>
            <span className="text-xs text-stone-400">حذف داده‌های بارگذاری‌شده و بازگشت به حالت نمایش اولیه</span>
          </div>
        </CardContent>
      </Card>

      <Card className="border-stone-200 shadow-none">
        <CardHeader className="pb-2">
          <CardTitle className="text-base text-stone-800">قالب‌های نمونه ۲۵ فایل استاندارد</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-xs text-stone-500 leading-5 mb-3">
            برای آزمون سامانه یا مقایسه ساختار ستون‌ها، می‌توانید قالب نمونه هر فایل را دانلود کنید (ساختار ستون‌ها مطابق خروجی راهنیکان است).
          </div>
          <ScrollArea className="h-56 thin-scroll">
            <div className="grid sm:grid-cols-2 gap-1.5 pr-2">
              {FILE_DEFS.map((d) => {
                return (
                  <a
                    key={d.id}
                    href={`/samples/${encodeURIComponent(sampleFileName(d.title))}`}
                    download
                    className="flex items-center gap-2 rounded-lg border border-stone-200 px-3 py-2 hover:bg-emerald-50 hover:border-emerald-300 transition-colors"
                  >
                    <FileDown className="w-4 h-4 text-emerald-700 shrink-0" />
                    <span className="text-[12px] text-stone-700 truncate">{d.title}</span>
                  </a>
                );
              })}
            </div>
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  );
}

// نام فایل نمونه بر اساس عنوان فایل (هم‌نام با فایل‌های ساخته‌شده در scripts/build_demo_state.ts)
export function sampleFileName(defTitle: string): string {
  const map: Record<string, string> = {
    "کارتکس مراکز نیکوکاری و توانمندسازی": "کارتکس مراکز نیکوکاری.csv",
    "کارتکس اعضای مراکز نیکوکاری": "کارتکس اعضای مراکز نیکوکاری.csv",
    "ترکیب ارکان فعال مراکز (New)": "New.csv",
    "گزارش همیاران مراکز": "NK_HAMYARAN REPORT.csv",
    "بانک نیازمندان": "NK_NIAZMANDAN REP.csv",
    "گزارش درخواست‌های سامانه": "Report.csv",
    "تعریف بسته‌های حمایتی (پک)": "تعریف پک.csv",
    "جبران خدمات به تفکیک استان": "جبران خدمات به تفکیک  استان.csv",
    "شبکه‌سازی مراکز نیکوکاری و توانمندسازی": "شبکه سازی مرکز نیکوکاری و توانمندسازی.csv",
    "جبران خدمات به تفکیک مرکز": "گزارش جبران خدمات به تفکیک مرکز نیکوکاری و توانمندسازی.csv",
    "جبران خدمات به تفکیک وضعیت": "گزارش جبران خدمات به تفکیک وضعیت.csv",
    "جبران خدمت به تفکیک شماره پیگیری پرداخت": "گزارش جبران خدمت به تفکیک شماره پیگیری پرداخت.csv",
    "گزارش دریافت‌های غیرنقدی": "گزارش دریافت های غیر نقدی.csv",
    "گزارش دریافت‌های نقدی": "گزارش دریافت های نقدی.csv",
    "دریافت و پرداخت به تفکیک استان": "گزارش  دریافت و پرداخت به تفکیک استان.csv",
    "دریافت و پرداخت به تفکیک شهرستان": "گزارش دریافت و پرداخت به تفکیک شهرستان.csv",
    "دریافت و پرداخت به تفکیک مرکز نیکوکاری": "گزارش دریافت و پرداخت  به تفکیک مرکز نیکوکاری و توانمندسازی.csv",
    "گزارش به تفکیک فعالیت و مرکز": "گزارش به تفکیک فعالیت و مرکز نیکوکاری و توانمندسازی.csv",
    "گزارش پرداخت‌های نقدی": "گزارش پرداخت های نقدی.csv",
    "گزارش پرداخت‌های گروهی نقدی": "گزارش پرداخت های گروهی نقدی.csv",
    "تراکنش‌های ثبت‌نشده — دریافت": "گزارش تراکنش های ثبت نشده - دریافت.csv",
    "تراکنش‌های ثبت‌نشده — پرداخت": "گزارش تراکنش های ثبت نشده - پرداخت.csv",
    "گزارش کلی اعضای مراکز": "گزارش کلی.csv",
    "گزارش اطعام و آشپزخانه‌ها": "گزارش.csv",
    "نیکوکاران حقوقی": "نیکوکاران حقوقی.csv",
  };
  return map[defTitle] || `${defTitle}.csv`;
}
