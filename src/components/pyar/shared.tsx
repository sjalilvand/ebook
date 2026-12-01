"use client";

import { STATUS_LABEL, type StatusKey, type Evaluation } from "@/lib/pyar/eval-engine";

export interface ApiState {
  mode: "demo" | "real";
  generatedAt: string;
  period: string;
  sourceLabel: string;
  fileCount: number;
  totalRows: number;
  hasRealUpload: boolean;
  kpis: { key: string; label: string; value: string; hint?: string }[];
  evaluation: Evaluation;
}

export function StatusBadge({ status }: { status: StatusKey }) {
  const styles: Record<StatusKey, string> = {
    "tahaghogh-kamel": "bg-emerald-100 text-emerald-800 border-emerald-200",
    "tahaghogh-nesbi": "bg-lime-100 text-lime-800 border-lime-200",
    "niazmand-baresi": "bg-amber-100 text-amber-800 border-amber-200",
    "faghad-etelaat": "bg-stone-100 text-stone-600 border-stone-200",
    "faghad-shakhes": "bg-stone-100 text-stone-600 border-stone-200",
    "adam-tahaghogh": "bg-rose-100 text-rose-800 border-rose-200",
    "kharej-ekhtiar": "bg-stone-100 text-stone-600 border-stone-200",
    "dar-hale-ejra": "bg-sky-100 text-sky-800 border-sky-200",
  };
  return (
    <span className={`inline-block text-xs font-bold rounded-full border px-2.5 py-1 whitespace-nowrap ${styles[status]}`}>
      {STATUS_LABEL[status]}
    </span>
  );
}

export { STATUS_LABEL };
