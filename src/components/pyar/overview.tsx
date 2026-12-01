"use client";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertTriangle, FileWarning } from "lucide-react";
import { FILE_DEFS } from "@/lib/pyar/csv-registry";
import { faNum, faPct } from "@/lib/pyar/normalize";
import type { ApiState } from "./shared";
import { StatusBadge } from "./shared";

export function Overview({ data, onGoUpload }: { data: ApiState; onGoUpload: () => void }) {
  const ev = data.evaluation;
  const presentIds = new Set(Object.keys(ev.coverage).map((k) => ev.coverage[k].id).filter((id) => !id.startsWith("unknown:")));
  const missing = FILE_DEFS.filter((d) => !presentIds.has(d.id));

  const statusCounts = ev.areas.reduce<Record<string, number>>((acc, a) => {
    acc[a.status] = (acc[a.status] || 0) + 1;
    return acc;
  }, {});

  return (
    <div className="space-y-6">
      {/* بنر حالت داده */}
      {data.mode === "demo" ? (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-600 mt-0.5 shrink-0" />
          <div className="text-sm text-amber-900 leading-6">
            <b>حالت نمایش با داده نمونه:</b> مقادیر بر اساس گزارش تحلیل ۲۵ فایل استخراج‌شده (آذر ۱۴۰۵، ۲٬۷۳۵٬۳۴۲ رکورد) تنظیم شده‌اند؛ آمار شمارشی از داده واقعی است و مقادیر برآوردی با نشان «▲ نمونه» مشخص‌اند. برای گزارش قطعی، فایل‌های CSV واقعی را در تب «بارگذاری داده» آپلود کنید.
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-4 text-sm text-emerald-900 leading-6">
          <b>داده بارگذاری‌شده فعال است.</b> همه شاخص‌ها از فایل‌های CSV واقعی بارگذاری‌شده محاسبه شده‌اند ({data.sourceLabel}).
        </div>
      )}

      {/* کارت‌های KPI */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {data.kpis.map((k) => (
          <Card key={k.key} className="border-stone-200 shadow-none">
            <CardContent className="p-4">
              <div className="text-[13px] text-stone-500 mb-1">{k.label}</div>
              <div className="text-2xl font-bold text-emerald-800">{k.value}</div>
              {k.hint ? <div className="text-[11px] text-stone-400 mt-1">{k.hint}</div> : null}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* وضعیت ده حوزه */}
      <Card className="border-stone-200 shadow-none">
        <CardHeader className="pb-2">
          <CardTitle className="text-base text-stone-800">وضعیت ارزشیابی ده حوزه کاری</CardTitle>
        </CardHeader>
        <CardContent className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {ev.areas.map((a, i) => (
            <div key={a.key} className="rounded-lg border border-stone-200 p-3 flex flex-col gap-2">
              <div className="text-xs text-stone-400">{faNum(i + 1)}</div>
              <div className="text-[13px] font-bold leading-5 text-stone-700">{a.title}</div>
              <StatusBadge status={a.status} />
            </div>
          ))}
        </CardContent>
      </Card>

      <div className="grid lg:grid-cols-2 gap-4">
        {/* هشدارهای کیفیت داده */}
        <Card className="border-stone-200 shadow-none">
          <CardHeader className="pb-2">
            <CardTitle className="text-base text-stone-800 flex items-center gap-2">
              <FileWarning className="w-4 h-4 text-rose-600" />
              هشدارهای کیفیت داده ({faNum(ev.qualityWarnings.length)})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 max-h-96 overflow-y-auto thin-scroll">
            {ev.qualityWarnings.length === 0 ? (
              <div className="text-sm text-stone-500">موردی شناسایی نشد.</div>
            ) : (
              ev.qualityWarnings.map((w, i) => (
                <div key={i} className="rounded-lg border border-rose-100 bg-rose-50/50 p-3">
                  <div className="text-[13px] font-bold text-rose-800">{w.title}</div>
                  <div className="text-xs text-stone-600 mt-1 leading-5">{w.detail}</div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* فایل‌های در انتظار بارگذاری */}
        <Card className="border-stone-200 shadow-none">
          <CardHeader className="pb-2">
            <CardTitle className="text-base text-stone-800">
              فایل‌های در انتظار بارگذاری ({faNum(missing.length)} از {faNum(FILE_DEFS.length)})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="text-xs text-stone-500 leading-5">
              برای گزارش قطعی، خروجی این فایل‌ها را از سامانه راهنیکان دریافت و در تب «بارگذاری داده» بارگذاری کنید:
            </div>
            <div className="flex flex-wrap gap-1.5 max-h-72 overflow-y-auto thin-scroll">
              {missing.map((d) => (
                <Badge key={d.id} variant="outline" className="border-stone-300 text-stone-500 text-[11px] font-normal">
                  {d.title}
                </Badge>
              ))}
              {missing.length === 0 ? (
                <div className="text-sm text-emerald-700">همه ۲۵ نوع فایل استاندارد بارگذاری شده‌اند.</div>
              ) : null}
            </div>
            <button onClick={onGoUpload} className="text-sm font-bold text-emerald-700 hover:text-emerald-800 underline underline-offset-4">
              رفتن به بارگذاری داده ←
            </button>
          </CardContent>
        </Card>
      </div>

      {/* شمارش وضعیت‌ها */}
      <Card className="border-stone-200 shadow-none">
        <CardHeader className="pb-2">
          <CardTitle className="text-base text-stone-800">توزیع وضعیت‌ها بر اساس چارچوب سند نیازمندی‌ها</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          {Object.entries(statusCounts).map(([k, v]) => (
            <span key={k} className="text-sm rounded-lg border border-stone-200 px-3 py-2">
              <StatusBadge status={k as never} /> <b className="mx-1 text-stone-700">{faNum(v)}</b>
              <span className="text-stone-400 text-xs">حوزه ({faPct((v / ev.areas.length) * 100)})</span>
            </span>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
