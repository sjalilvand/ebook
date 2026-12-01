"use client";

import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { FileDown, FileText, Loader2, Printer, RefreshCcw } from "lucide-react";
import { Overview } from "@/components/pyar/overview";
import { UploadPanel, sampleFileName } from "@/components/pyar/upload-panel";
import { ReportView } from "@/components/pyar/report-view";
import { EvaluationView } from "@/components/pyar/evaluation-view";
import { ConclusionView } from "@/components/pyar/conclusion-view";
import { StatusBadge, type ApiState } from "@/components/pyar/shared";
import { FILE_DEFS } from "@/lib/pyar/csv-registry";
import { faNum } from "@/lib/pyar/normalize";

type TabKey = "overview" | "upload" | "report" | "evaluation" | "conclusion";

export default function Home() {
  const [data, setData] = useState<ApiState | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<TabKey>("overview");
  const [printMode, setPrintMode] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/pyar/state", { cache: "no-store" });
      if (!res.ok) throw new Error("خطا در دریافت وضعیت داده");
      const json = await res.json();
      setData(json);
    } catch {
      setData(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const printAll = () => {
    setPrintMode(true);
  };

  useEffect(() => {
    if (!printMode) return;
    const t = setTimeout(() => {
      window.print();
      const done = () => setPrintMode(false);
      window.addEventListener("afterprint", done, { once: true });
      setTimeout(done, 1500);
    }, 350);
    return () => clearTimeout(t);
  }, [printMode]);

  return (
    <div className="min-h-screen flex flex-col bg-stone-50">
      {/* سرصفحه */}
      <header className="bg-emerald-800 text-white print:hidden">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-lg md:text-xl font-bold leading-7">سامانه هوشمند مشارکت‌یار</h1>
            <p className="text-[12.5px] text-emerald-100 mt-1 leading-5">
              فصل دوم کتابچه جامع اداره کل هماهنگی شبکه‌های مردمی — گزارش عملکرد و ارزشیابی بر اساس داده راهنیکان
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {data ? (
              <Badge variant="outline" className={`border-white/40 text-white font-normal ${data.mode === "demo" ? "bg-amber-500/20" : "bg-emerald-600/40"}`}>
                {data.mode === "demo" ? "داده نمونه (استخراج آذر ۱۴۰۵)" : "داده بارگذاری‌شده"} | {data.period}
              </Badge>
            ) : null}
            <Button size="sm" variant="outline" className="border-white/40 text-white bg-transparent hover:bg-white/10" onClick={printAll}>
              <Printer className="w-4 h-4 ml-1" /> چاپ / PDF
            </Button>
            <a href="/api/pyar/export-word" download>
              <Button size="sm" className="bg-white text-emerald-800 hover:bg-emerald-50">
                <FileDown className="w-4 h-4 ml-1" /> خروجی Word
              </Button>
            </a>
          </div>
        </div>
      </header>

      {/* بدنه */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-6 w-full">
        {loading ? (
          <div className="space-y-4">
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-64 w-full" />
            <Skeleton className="h-64 w-full" />
          </div>
        ) : !data ? (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800">
            داده‌ای برای نمایش یافت نشد. فایل demo-state.json موجود نیست؛ ابتدا فایل‌های CSV را بارگذاری کنید.
          </div>
        ) : printMode ? (
          /* نسخه چاپی — همه بخش‌ها پشت‌سرهم */
          <div className="space-y-6 bg-white">
            <div className="border-b-2 border-emerald-800 pb-3 mb-2">
              <div className="text-xl font-bold text-emerald-900">گزارش عملکرد اداره کل هماهنگی شبکه‌های مردمی</div>
              <div className="text-sm text-stone-600 mt-1">فصل دوم کتابچه جامع | معاونت مشارکت‌های مردمی کمیته امداد امام خمینی (ره) | دوره: {data.period}</div>
              <div className="text-xs text-stone-500 mt-1">{data.sourceLabel} | {faNum(data.fileCount)} فایل | {faNum(data.totalRows)} رکورد | وضعیت: پیش‌نویس تحلیلی — نیازمند تأیید کارشناس</div>
            </div>
            <div>
              <h2 className="text-lg font-bold text-emerald-900 mb-2">بخش اول — گزارش عملکرد ده حوزه کاری</h2>
              <ReportView data={data} />
            </div>
            <div className="page-break-before">
              <h2 className="text-lg font-bold text-emerald-900 mb-2">بخش دوم — ارزشیابی عملکرد</h2>
              <EvaluationView data={data} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-emerald-900 mb-2">بخش سوم — نتیجه‌گیری و پیشنهادها</h2>
              <ConclusionView data={data} />
            </div>
            <div className="border-t pt-3 text-xs text-stone-500">
              پیوست — فهرست فایل‌های داده: {ev_files(data)}
            </div>
          </div>
        ) : (
          <Tabs value={tab} onValueChange={(v) => setTab(v as TabKey)} className="space-y-5">
            <TabsList className="flex flex-wrap h-auto gap-1 bg-white border border-stone-200 p-1 rounded-xl">
              <TabsTrigger value="overview" className="data-[state=active]:bg-emerald-800 data-[state=active]:text-white">نمای کلی</TabsTrigger>
              <TabsTrigger value="upload" className="data-[state=active]:bg-emerald-800 data-[state=active]:text-white">بارگذاری داده</TabsTrigger>
              <TabsTrigger value="report" className="data-[state=active]:bg-emerald-800 data-[state=active]:text-white">گزارش عملکرد</TabsTrigger>
              <TabsTrigger value="evaluation" className="data-[state=active]:bg-emerald-800 data-[state=active]:text-white">ارزشیابی</TabsTrigger>
              <TabsTrigger value="conclusion" className="data-[state=active]:bg-emerald-800 data-[state=active]:text-white">نتیجه‌گیری</TabsTrigger>
            </TabsList>

            <TabsContent value="overview"><Overview data={data} onGoUpload={() => setTab("upload")} /></TabsContent>
            <TabsContent value="upload"><UploadPanel onDone={load} /></TabsContent>
            <TabsContent value="report"><ReportView data={data} /></TabsContent>
            <TabsContent value="evaluation"><EvaluationView data={data} /></TabsContent>
            <TabsContent value="conclusion"><ConclusionView data={data} /></TabsContent>
          </Tabs>
        )}
      </main>

      {/* پاصفحه چسبان */}
      <footer className="bg-white border-t border-stone-200 print:hidden mt-auto">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between gap-3 flex-wrap text-xs text-stone-500">
          <span>سامانه هوشمند مشارکت‌یار — نمونه پایلوت فصل دوم | اداره کل هماهنگی شبکه‌های مردمی</span>
          <span className="flex items-center gap-2">
            {data?.hasRealUpload ? <StatusBadge status="tahaghogh-nesbi" /> : null}
            <Button variant="ghost" size="sm" className="h-7 text-stone-500" onClick={load}>
              <RefreshCcw className="w-3 h-3 ml-1" /> بروزرسانی
            </Button>
          </span>
        </div>
      </footer>
    </div>
  );
}

function ev_files(data: ApiState): string {
  return data.evaluation.coverage
    .map((c) => c.title)
    .concat(FILE_DEFS.filter((d) => !data.evaluation.coverage.some((c) => c.id === d.id)).map((d) => `${d.title} (بارگذاری نشده)`))
    .slice(0, 25)
    .join("؛ ");
}
