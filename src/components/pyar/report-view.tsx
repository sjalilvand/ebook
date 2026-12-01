"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ChartView } from "./charts";
import { StatusBadge, type ApiState } from "./shared";
import { faNum } from "@/lib/pyar/normalize";
import type { AreaReport } from "@/lib/pyar/eval-engine";

function AreaCard({ area, index }: { area: AreaReport; index: number }) {
  return (
    <Card className="border-stone-200 shadow-none" id={`area-${area.key}`}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div>
            <div className="text-xs text-stone-400 mb-0.5">حوزه {faNum(index + 1)} از {faNum(10)}</div>
            <CardTitle className="text-base text-stone-800">{area.title}</CardTitle>
            <p className="text-xs text-stone-500 mt-1">{area.desc}</p>
          </div>
          <StatusBadge status={area.status} />
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* KPI ردیف */}
        {area.kpis.length ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
            {area.kpis.map((k, i) => (
              <div key={i} className="rounded-lg bg-stone-50 border border-stone-100 px-3 py-2">
                <div className="text-[11px] text-stone-500 leading-4">{k.label}</div>
                <div className="text-lg font-bold text-emerald-800 mt-0.5">{k.value}</div>
              </div>
            ))}
          </div>
        ) : null}

        {/* نمودارها */}
        {area.charts.length ? (
          <div className="grid md:grid-cols-2 gap-4">
            {area.charts.map((c, i) => (
              <div key={i} className="rounded-lg border border-stone-100 p-3 print-avoid-break">
                <ChartView spec={c} />
              </div>
            ))}
          </div>
        ) : null}

        {/* جدول شاخص‌ها */}
        {area.indicators.length ? (
          <div className="print-avoid-break">
            <Table>
              <TableHeader>
                <TableRow className="bg-emerald-800 hover:bg-emerald-800">
                  <TableHead className="text-white text-right w-[32%]">شاخص</TableHead>
                  <TableHead className="text-white text-right w-[26%]">مقدار</TableHead>
                  <TableHead className="text-white text-right w-[42%]">مستند / منبع داده</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {area.indicators.map((ind, i) => (
                  <TableRow key={i} className={i % 2 === 0 ? "bg-stone-50/60" : ""}>
                    <TableCell className="text-[13px] text-stone-700">{ind.label}</TableCell>
                    <TableCell className="text-[13px] font-bold text-stone-800">
                      {ind.synthetic ? <span className="text-amber-600 ml-1">▲</span> : null}
                      {ind.value}
                    </TableCell>
                    <TableCell className="text-xs text-stone-500">{ind.source}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        ) : null}

        {/* تحلیل */}
        <div className="space-y-2">
          {area.analysis.map((a, i) => (
            <p key={i} className="text-[13.5px] leading-7 text-stone-700 text-justify">{a}</p>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

export function ReportView({ data }: { data: ApiState }) {
  const ev = data.evaluation;
  return (
    <div className="space-y-6">
      <Card className="border-emerald-200 bg-emerald-50/60 shadow-none">
        <CardContent className="p-5">
          <h3 className="text-lg font-bold text-emerald-900 mb-2">فصل دوم — گزارش عملکرد اداره کل هماهنگی شبکه‌های مردمی</h3>
          <p className="text-sm leading-7 text-stone-700 text-justify">
            این گزارش عملکرد واقعی ده حوزه کاری اداره کل را بر اساس فایل‌های CSV استخراج‌شده از سامانه راهنیکان بررسی می‌کند؛
            مکمل فصل نخست (معرفی اداره کل) است و مطابق سند نیازمندی‌های سامانه مشارکت‌یار، برای هر حوزه شاخص، مقدار تحقق‌یافته،
            مستند و تحلیل ارائه می‌دهد. دوره گزارش <b>{data.period}</b> است و منبع داده {faNum(data.fileCount)} فایل با {faNum(data.totalRows)} رکورد است.
            مقادیر برآوردی در حالت نمونه با نشان «▲» تفکیک شده‌اند.
          </p>
        </CardContent>
      </Card>

      {ev.areas.map((a, i) => (
        <AreaCard key={a.key} area={a} index={i} />
      ))}
    </div>
  );
}
