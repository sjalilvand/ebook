"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { type ApiState } from "./shared";
import { faNum } from "@/lib/pyar/normalize";

export function ConclusionView({ data }: { data: ApiState }) {
  const ev = data.evaluation;
  return (
    <div className="space-y-6">
      <Card className="border-stone-200 shadow-none">
        <CardHeader className="pb-2">
          <CardTitle className="text-base text-stone-800">نتیجه‌گیری</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {ev.conclusion.map((c, i) => (
            <p key={i} className="text-sm leading-7 text-stone-700 text-justify">{c}</p>
          ))}
        </CardContent>
      </Card>

      <Card className="border-stone-200 shadow-none">
        <CardHeader className="pb-2">
          <CardTitle className="text-base text-stone-800">پیشنهادهای توسعه بر اساس یافته‌ها ({faNum(ev.recommendations.length)})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-xs text-stone-500 leading-5 mb-3">
            هر پیشنهاد مستقیماً از یافته داده‌محور استخراج شده است؛ تصویب نهایی و تعیین مسئول رسمی با مدیران اداره کل است.
          </div>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-emerald-800 hover:bg-emerald-800">
                  <TableHead className="text-white text-right w-[22%]">پیشنهاد</TableHead>
                  <TableHead className="text-white text-right w-[24%]">مبنای داده‌ای</TableHead>
                  <TableHead className="text-white text-right w-[16%]">مسئول پیشنهادی</TableHead>
                  <TableHead className="text-white text-right w-[12%]">بازه</TableHead>
                  <TableHead className="text-white text-right w-[26%]">شاخص سنجش</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {ev.recommendations.map((r, i) => (
                  <TableRow key={i} className={i % 2 === 0 ? "bg-stone-50/60" : ""}>
                    <TableCell className="text-[13px] font-bold text-stone-800 leading-5">{r.title}</TableCell>
                    <TableCell className="text-xs text-stone-600 leading-5">{r.basedOn}</TableCell>
                    <TableCell className="text-xs text-stone-600 leading-5">{r.owner}</TableCell>
                    <TableCell className="text-xs text-stone-600">{r.horizon}</TableCell>
                    <TableCell className="text-xs text-emerald-800 leading-5">{r.metric}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <Card className="border-stone-200 shadow-none">
        <CardContent className="p-5">
          <p className="text-sm leading-7 text-stone-700 text-justify">
            مطابق اصل راهبردی پروژه، این گزارش نخستین گام برای «تبدیل اطلاعات پراکنده به دانش قابل اتکا» است.
            پس از تأیید کارشناسی، همین چارچوب برای سایر اداره کل‌های معاونت مشارکت‌های مردمی قابل استفاده است.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
