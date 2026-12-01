"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { StatusBadge, type ApiState } from "./shared";
import { faNum } from "@/lib/pyar/normalize";

export function EvaluationView({ data }: { data: ApiState }) {
  const ev = data.evaluation;
  return (
    <div className="space-y-6">
      {/* تطبیق وظایف با عملکرد */}
      <Card className="border-stone-200 shadow-none">
        <CardHeader className="pb-2">
          <CardTitle className="text-base text-stone-800">تطبیق وظایف ده حوزه با عملکرد واقعی</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-xs text-stone-500 leading-5 mb-3">
            وضعیت هر حوزه از میان حالت‌های سند نیازمندی‌ها (تحقق کامل، تحقق نسبی، عدم تحقق، فاقد اطلاعات، فاقد شاخص، نیازمند بررسی، خارج از اختیار واحد، در حال اجرا) تعیین شده است؛ نبود اطلاعات «شکاف اطلاعاتی» است، نه ضعف عملکرد.
          </div>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-emerald-800 hover:bg-emerald-800">
                  <TableHead className="text-white text-right w-[6%]">#</TableHead>
                  <TableHead className="text-white text-right w-[26%]">حوزه کاری</TableHead>
                  <TableHead className="text-white text-right w-[14%]">وضعیت</TableHead>
                  <TableHead className="text-white text-right w-[54%]">دلیل / شاخص کلیدی</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {ev.areas.map((a, i) => (
                  <TableRow key={a.key} className={i % 2 === 0 ? "bg-stone-50/60" : ""}>
                    <TableCell className="text-stone-400 text-xs">{faNum(i + 1)}</TableCell>
                    <TableCell className="text-[13px] font-bold text-stone-700">{a.title}</TableCell>
                    <TableCell><StatusBadge status={a.status} /></TableCell>
                    <TableCell className="text-xs leading-5 text-stone-600">{a.statusReason}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* قوت و ضعف */}
      <div className="grid lg:grid-cols-2 gap-4">
        <Card className="border-emerald-200 shadow-none">
          <CardHeader className="pb-2">
            <CardTitle className="text-base text-emerald-900">نقاط قوت مستند به داده ({faNum(ev.strengths.length)})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {ev.strengths.map((s, i) => (
              <div key={i} className="rounded-lg border border-emerald-100 bg-emerald-50/40 p-3">
                <div className="text-[13px] font-bold text-emerald-900">{faNum(i + 1)}. {s.title}</div>
                <div className="text-xs leading-6 text-stone-700 mt-1 text-justify">{s.detail}</div>
                <div className="flex flex-wrap gap-1 mt-2">
                  {s.evidence.map((e, j) => (
                    <span key={j} className="text-[10px] rounded bg-emerald-100 text-emerald-800 px-1.5 py-0.5">مستند: {e}</span>
                  ))}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
        <Card className="border-rose-200 shadow-none">
          <CardHeader className="pb-2">
            <CardTitle className="text-base text-rose-900">نقاط ضعف مستند به داده ({faNum(ev.weaknesses.length)})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 max-h-[560px] overflow-y-auto thin-scroll">
            {ev.weaknesses.map((w, i) => (
              <div key={i} className="rounded-lg border border-rose-100 bg-rose-50/40 p-3">
                <div className="text-[13px] font-bold text-rose-900">{faNum(i + 1)}. {w.title}</div>
                <div className="text-xs leading-6 text-stone-700 mt-1 text-justify">{w.detail}</div>
                <div className="flex flex-wrap gap-1 mt-2">
                  {w.evidence.map((e, j) => (
                    <span key={j} className="text-[10px] rounded bg-rose-100 text-rose-800 px-1.5 py-0.5">مستند: {e}</span>
                  ))}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* SWOT */}
      <Card className="border-stone-200 shadow-none">
        <CardHeader className="pb-2">
          <CardTitle className="text-base text-stone-800">تحلیل SWOT</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-xs text-stone-500 mb-3">عناصر قوت و ضعف مستند به داده واقعی‌اند؛ فرصت‌ها و تهدیدها برداشت تحلیلی برای بررسی کارشناس‌اند.</div>
          <div className="grid md:grid-cols-2 gap-3">
            <div className="rounded-lg border border-emerald-200 p-4">
              <div className="text-sm font-bold text-emerald-900 mb-2">S — نقاط قوت</div>
              <ul className="space-y-1.5">
                {ev.strengths.map((s, i) => <li key={i} className="text-xs text-stone-700 leading-5 list-disc pr-4">{s.title}</li>)}
              </ul>
            </div>
            <div className="rounded-lg border border-amber-200 p-4">
              <div className="text-sm font-bold text-amber-800 mb-2">W — نقاط ضعف</div>
              <ul className="space-y-1.5">
                {ev.weaknesses.map((w, i) => <li key={i} className="text-xs text-stone-700 leading-5 list-disc pr-4">{w.title}</li>)}
              </ul>
            </div>
            <div className="rounded-lg border border-sky-200 p-4">
              <div className="text-sm font-bold text-sky-900 mb-2">O — فرصت‌ها <span className="text-[10px] font-normal text-stone-400">(برداشت تحلیلی)</span></div>
              <ul className="space-y-1.5">
                {ev.opportunities.map((o, i) => (
                  <li key={i} className="text-xs text-stone-700 leading-5 list-disc pr-4">
                    <b>{o.title}:</b> {o.detail}
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-lg border border-rose-200 p-4">
              <div className="text-sm font-bold text-rose-900 mb-2">T — تهدیدها <span className="text-[10px] font-normal text-stone-400">(برداشت تحلیلی)</span></div>
              <ul className="space-y-1.5">
                {ev.threats.map((t, i) => (
                  <li key={i} className="text-xs text-stone-700 leading-5 list-disc pr-4">
                    <b>{t.title}:</b> {t.detail}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
