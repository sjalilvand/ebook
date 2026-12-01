"use client";

// نمودارهای RTL بر پایه recharts برای گزارش عملکرد
import {
  Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { faNum } from "@/lib/pyar/normalize";
import type { ChartSpec } from "@/lib/pyar/eval-engine";

const PALETTE = ["#2f7d5d", "#c2a24a", "#8f5f5f", "#6b8fa3", "#7d6b9e", "#a3764f", "#5f8f7d", "#9e6b6b"];

function truncate(s: string, n = 20) {
  return s.length > n ? s.slice(0, n) + "…" : s;
}

const tooltipStyle = {
  direction: "rtl" as const,
  fontFamily: "inherit",
  fontSize: 12,
  borderRadius: 10,
  border: "1px solid #e2e8e4",
  background: "rgba(255,255,255,0.97)",
};

function ChartTitle({ title, synthetic }: { title: string; synthetic?: boolean }) {
  return (
    <div className="flex items-center gap-2 mb-1">
      <h4 className="text-sm font-bold text-stone-700">{title}</h4>
      {synthetic ? (
        <span className="text-[10px] rounded bg-amber-100 text-amber-800 px-1.5 py-0.5">نمونه ▲</span>
      ) : null}
    </div>
  );
}

export function ChartView({ spec }: { spec: ChartSpec }) {
  const data = spec.data || [];
  if (!data.length) return null;

  if (spec.type === "barH") {
    const sliced = data.slice(0, 10);
    return (
      <div className="w-full min-w-0">
        <ChartTitle title={spec.title} synthetic={spec.synthetic} />
        <ResponsiveContainer width="100%" height={Math.max(160, sliced.length * 34 + 40)}>
          <BarChart data={sliced} layout="vertical" margin={{ top: 4, right: 8, left: 8, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#eee" />
            <XAxis type="number" reversed tickFormatter={(v) => faNum(v as number)} fontSize={11} />
            <YAxis type="category" dataKey="name" orientation="right" width={150}
              tickFormatter={(v) => truncate(String(v))} fontSize={11} tick={{ fill: "#44403c" }} />
            <Tooltip contentStyle={tooltipStyle} formatter={(v: number, n: string) => [faNum(v) + (spec.unit ? " " + spec.unit : ""), n]} />
            <Bar dataKey="value" fill="#2f7d5d" radius={[0, 4, 4, 0]} barSize={16}>
              {sliced.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    );
  }

  if (spec.type === "pie") {
    const sliced = data.slice(0, 8);
    return (
      <div className="w-full min-w-0">
        <ChartTitle title={spec.title} synthetic={spec.synthetic} />
        <ResponsiveContainer width="100%" height={220}>
          <PieChart>
            <Pie data={sliced} dataKey="value" nameKey="name" innerRadius={40} outerRadius={72} paddingAngle={2}>
              {sliced.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
            </Pie>
            <Tooltip contentStyle={tooltipStyle} formatter={(v: number, n: string) => [faNum(v), n]} />
          </PieChart>
        </ResponsiveContainer>
        <div className="flex flex-wrap gap-x-3 gap-y-1 justify-center mt-1">
          {sliced.map((d, i) => (
            <span key={i} className="text-[11px] text-stone-600 flex items-center gap-1">
              <span className="inline-block w-2.5 h-2.5 rounded-sm" style={{ background: PALETTE[i % PALETTE.length] }} />
              {truncate(d.name, 24)}
            </span>
          ))}
        </div>
      </div>
    );
  }

  // line
  return (
    <div className="w-full min-w-0">
      <ChartTitle title={spec.title} synthetic={spec.synthetic} />
      <ResponsiveContainer width="100%" height={200}>
        <LineChart data={data} margin={{ top: 4, right: 8, left: 8, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
          <XAxis dataKey="name" reversed fontSize={11} />
          <YAxis orientation="right" tickFormatter={(v) => faNum(v as number)} fontSize={11} tick={{ fill: "#44403c" }} />
          <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => [faNum(v) + (spec.unit ? " " + spec.unit : ""), "تعداد"]} />
          <Line type="monotone" dataKey="value" stroke="#2f7d5d" strokeWidth={2.5} dot={{ r: 3 }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
