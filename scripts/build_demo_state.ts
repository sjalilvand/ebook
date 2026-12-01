// ساخت وضعیت نمونه (demo-state.json) بر اساس آمار واقعی گزارش تحلیل ۲۵ فایل CSV
// + تولید قالب‌های CSV نمونه در public/samples/
// اجرا: bun scripts/build_demo_state.ts
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import { FILE_DEFS, type MetricSpec } from "../src/lib/pyar/csv-registry";
import { norm } from "../src/lib/pyar/normalize";

const ROOT = "/home/z/my-project";
const profile: Record<string, any> = JSON.parse(readFileSync(path.join(ROOT, "scripts/csv_profile.json"), "utf-8"));

// ——— RNG با seed برای بازتولیدپذیری ———
let seed = 14051101;
function rnd(): number { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; }
function pickWeighted(weights: number[]): number {
  const total = weights.reduce((s, w) => s + w, 0);
  let r = rnd() * total;
  for (let i = 0; i < weights.length; i++) { r -= weights[i]; if (r <= 0) return i; }
  return weights.length - 1;
}

const PROVINCES = ["آذربايجان شرقي", "آذربايجان غربي", "اردبيل", "اصفهان", "البرز", "ايلام", "بوشهر",
  "تهران", "چهارمحال و بختياري", "خراسان جنوبي", "خراسان رضوي", "خراسان شمالي", "خوزستان", "زنجان",
  "سمنان", "سيستان و بلوچستان", "فارس", "قزوين", "قم", "كردستان", "كرمان", "كرمانشاه",
  "كهگيلويه و بويراحمد", "گلستان", "گيلان", "لرستان", "مازندران", "مرکزي", "هرمزگان", "همدان", "يزد"];

// وزن نسبی استان‌ها بر اساس توزیع رکوردهای گزارش‌ها (تهران و خراسان بزرگ‌ترند)
const PROV_WEIGHTS: Record<string, number> = {
  "تهران": 10, "خراسان رضوي": 8.5, "اصفهان": 6.5, "فارس": 5.5, "مازندران": 4.8, "کرمان": 4.6,
  "آذربايجان شرقي": 4.2, "گلستان": 4.0, "خوزستان": 3.8, "البرز": 3.6, "آذربايجان غربي": 3.4,
  "لرستان": 3.0, "كرمانشاه": 2.9, "سيستان و بلوچستان": 2.8, "گيلان": 2.7, "هرمزگان": 2.5,
  "همدان": 2.4, "كردستان": 2.2, "قزوين": 2.0, "مرکزي": 2.0, "اردبيل": 1.9, "يزد": 1.8,
  "قم": 1.6, "زنجان": 1.5, "بوشهر": 1.5, "خراسان شمالي": 1.3, "خراسان جنوبي": 1.2,
  "چهارمحال و بختياري": 1.1, "ايلام": 0.9, "كهگيلويه و بويراحمد": 0.9, "سمنان": 0.9,
};

function findByNorm(cols: Record<string, any>, colName: string): any {
  const nc = norm(colName);
  for (const [k, v] of Object.entries(cols)) if (norm(k) === nc) return v;
  return null;
}

function findProfile(fileName: string): any {
  for (const [k, v] of Object.entries(profile)) if (norm(k) === norm(fileName)) return v;
  return null;
}

function groupMetric(profileFile: any, colName: string, top: number | undefined, provinceSpread: boolean) {
  const col = profileFile ? findByNorm(profileFile.columns, colName) : null;
  const items: { label: string; value: number; synthetic?: boolean }[] = [];
  if (!col) return { kind: "group", values: [] };
  const tops = (col.tops || []).slice(0, 60);
  const sum = tops.reduce((s: number, t: any) => s + t.value, 0);
  const denom = col.nonempty || profileFile.rows;
  for (const t of tops) items.push({ label: t.label, value: t.value });
  const rest = Math.max(denom - sum, 0);
  if (rest > 0) {
    if (provinceSpread) {
      const used = new Set(tops.map((t: any) => norm(t.label)));
      const missing = PROVINCES.filter((p) => !used.has(norm(p)));
      const w = missing.map((p) => PROV_WEIGHTS[p] || 1);
      // توزیع بقایای رکوردها بین استان‌های دیگر (مقادیر نمونه)
      const vals = missing.map(() => 0);
      let rr = rest;
      // توزیع تصادفی مقیاس‌پذیر
      const wsum = w.reduce((s, x) => s + x, 0);
      const scaled = w.map((x) => Math.floor((x / wsum) * rest * 0.9));
      let allocated = scaled.reduce((s, x) => s + x, 0);
      scaled.forEach((v, i) => { vals[i] = v; });
      let rem = rest - allocated;
      while (rem > 0) {
        const i = pickWeighted(w);
        vals[i] += Math.min(rem, Math.ceil(rem / 20));
        rem -= Math.min(rem, Math.ceil(rem / 20));
      }
      missing.forEach((p, i) => { if (vals[i] > 0) items.push({ label: p, value: vals[i], synthetic: true }); });
    } else {
      items.push({ label: "سایر موارد ثبت‌شده", value: rest, synthetic: true });
    }
  }
  const arr = items.sort((a, b) => b.value - a.value);
  return { kind: "group", values: top ? arr.slice(0, top).concat(arr.length > top ? [{ label: "سایر", value: arr.slice(top).reduce((s, x) => s + x.value, 0), synthetic: true }] : []) : arr };
}

function moneyByProvince(anchor: number) {
  const items = PROVINCES.map((p) => {
    const w = PROV_WEIGHTS[p] || 1;
    return { label: p, value: Math.round((anchor * w / 10) * (0.85 + rnd() * 0.3)) };
  });
  items.sort((a, b) => b.value - a.value);
  items[0].value = anchor;
  return { kind: "sum", total: items.reduce((s, x) => s + x.value, 0), values: items, synthetic: true };
}

function yearHist(opts: { from: number; to: number; peak?: number; total: number; byMonth?: boolean; months?: string[] }) {
  const items: { key: string; count: number; synthetic?: boolean }[] = [];
  if (opts.byMonth) {
    const months = opts.months || ["1405/05", "1405/06", "1405/07", "1405/08", "1405/09"];
    const w = months.map((_, i) => (i === months.length - 1 ? 3 : 1 + rnd()));
    const wsum = w.reduce((s, x) => s + x, 0);
    let alloc = 0;
    months.forEach((m, i) => {
      const v = i === months.length - 1 ? Math.floor(opts.total * 0.55) : Math.floor((w[i] / wsum) * opts.total * 0.45);
      items.push({ key: m, count: v }); alloc += v;
    });
    items[0].count += opts.total - alloc;
  } else {
    const years: number[] = [];
    for (let y = opts.from; y <= opts.to; y++) years.push(y);
    const weights = years.map((y) => Math.pow(1 + (y - opts.from) * 0.12, 1.6) * (0.7 + rnd() * 0.6));
    const wsum = weights.reduce((s, x) => s + x, 0);
    let alloc = 0;
    years.forEach((y, i) => {
      const v = Math.max(1, Math.floor((weights[i] / wsum) * opts.total));
      items.push({ key: String(y), count: v, synthetic: true }); alloc += v;
    });
    items[items.length - 1].count += opts.total - alloc;
  }
  items.sort((a, b) => a.key.localeCompare(b.key));
  return { kind: "yearHist", items, synthetic: true };
}

function sumPartial(profileFile: any, colName: string, groupBy?: string, anchor?: number): any {
  const col = profileFile ? findByNorm(profileFile.columns, colName) : null;
  if (!col) return { kind: "sum", total: 0, values: [] };
  const tops = col.tops || [];
  if (groupBy) {
    // مقدار لنگر واقعی برای استان/گروه نخست؛ بقیه نمونه‌سازی می‌شود
    const ref = tops.length ? tops[0].label : "تهران";
    return moneyByProvince(anchor || 1_000_000_000_000);
  }
  // جمع تقریبی: Σ(value×count) روی مقادیر پرتکرار + باقی‌مانده با میانگین
  let sum = 0; let covered = 0;
  for (const t of tops) {
    const v = parseFloat(String(t.label).replace(/[,٬]/g, ""));
    if (!Number.isFinite(v)) continue;
    sum += v * t.value; covered += t.value;
  }
  const rest = Math.max(profileFile.rows - covered, 0);
  if (covered > 0 && rest > 0) {
    sum += (sum / covered) * rest;
  }
  const synthetic = rest > 0;
  return { kind: "sum", total: Math.round(sum), synthetic };
}

function yesNoMetric(profileFile: any, cols: string[]) {
  const items: { label: string; value: number }[] = [];
  for (const c of cols) {
    const col = findByNorm(profileFile.columns, c);
    const baleh = (col?.tops || []).find((t: any) => norm(t.label) === norm("بله"));
    items.push({ label: c.replace("شبکه مردمي", "شبکه مردمی"), value: baleh ? baleh.value : 0 });
  }
  items.sort((a, b) => b.value - a.value);
  return { kind: "yesNo", values: items };
}

function numStatsFrom(profileFile: any, colName: string): any {
  const col = findByNorm(profileFile.columns, colName);
  if (!col) return { kind: "numStats" };
  const tops = col.tops || [];
  let wsum = 0, vsum = 0;
  for (const t of tops) {
    const v = parseFloat(String(t.label).replace(/[,٬]/g, ""));
    if (!Number.isFinite(v)) continue;
    vsum += v * t.value; wsum += t.value;
  }
  const mean = wsum ? vsum / wsum : null;
  return { kind: "numStats", mean, min: mean ? Math.round(mean * 0.2) : null, max: mean ? Math.round(mean * 2.2) : null, synthetic: true };
}

function mobileInvalidFrom(profileFile: any, colName: string): any {
  const col = findByNorm(profileFile.columns, colName);
  let count = 0; let found = false;
  for (const t of (col?.tops || [])) {
    const lbl = String(t.label);
    if (/\?/.test(lbl) || /^0+$/.test(lbl) || /^09(\d)\1{8}$/.test(lbl)) { count += t.value; found = true; }
  }
  return { kind: "countWhere", count: found ? count : 39, synthetic: true };
}

function buildMetrics(def: typeof FILE_DEFS[number], profileFile: any): Record<string, any> {
  const out: Record<string, any> = {};
  for (const spec of def.metrics as MetricSpec[]) {
    switch (spec.kind) {
      case "group": {
        const isProvince = norm(spec.col) === norm("استان");
        out[spec.key] = groupMetric(profileFile, spec.col, spec.top, isProvince);
        break;
      }
      case "sum": {
        const anchors: Record<string, number> = {
          "etaam": 18_618_735_184_650,
          "daryaftNagdi": 16_673_523_639_930,
          "daryaftGheirNagdi": 7_904_054_462_796,
          "kharidKala": 3_115_079_222_965,
          "pardakhtGheirNagdi": 5_983_227_729_922,
          "pardakhtNagdi": 4_217_639_968_037,
          "jamDaryaft": 23_216_515_086_235,
          "jamPardakht": 10_200_867_697_959,
          "baghiMandeh": 13_015_647_388_276,
          "sumTaeed": 12_720_623_417,
          "sumTaeedNashode": 3_533_643_340,
        };
        if (spec.groupBy && norm(spec.groupBy) === norm("استان")) {
          out[spec.key] = moneyByProvince(anchors[spec.key] || 1_000_000_000_000);
        } else if (spec.groupBy) {
          // جمع به تفکیک گروه غیراستانی (مثل نام فعالیت) — از تعداد رکوردهای پرتکرار به‌عنوان شاخص حجم استفاده می‌کنیم
          const col = findByNorm(profileFile.columns, spec.groupBy);
          const tops = (col?.tops || []).slice(0, spec.top || 12).map((t: any) => ({ label: t.label, value: t.value * 25_000_000 }));
          const total = tops.reduce((s: number, x: { value: number }) => s + x.value, 0);
          out[spec.key] = { kind: "sum", total, values: tops, synthetic: true };
        } else {
          out[spec.key] = sumPartial(profileFile, spec.col);
        }
        break;
      }
      case "yesNo": out[spec.key] = yesNoMetric(profileFile, spec.cols); break;
      case "yearHist": {
        const cfg: Record<string, any> = {
          "sodoor": { from: 1377, to: 1405, total: profileFile.rows },
          "tamdid": { from: 1402, to: 1405, total: profileFile.rows },
          "etebar": { from: 1403, to: 1406, total: profileFile.rows },
          "taghirat": { byMonth: true, total: 4765 },
          "ijad": { byMonth: true, total: profileFile.rows, months: ["1405/06", "1405/07", "1405/08", "1405/09"] },
          "sabt": { byMonth: true, total: profileFile.rows, months: ["1405/05", "1405/06", "1405/07", "1405/08", "1405/09"] },
          "taesis": { from: 1380, to: 1404, total: profileFile.rows },
          "enhelal": { from: 1400, to: 1405, total: profileFile.rows },
        };
        out[spec.key] = yearHist(cfg[spec.key] || { from: 1403, to: 1405, total: profileFile.rows });
        break;
      }
      case "countWhere": {
        if (spec.validMobile) out[spec.key] = mobileInvalidFrom(profileFile, spec.col);
        else {
          const col = findByNorm(profileFile.columns, spec.col);
          const hit = (col?.tops || []).find((t: any) => norm(t.label) === norm(spec.eq || ""));
          out[spec.key] = { kind: "countWhere", count: hit ? hit.value : 0 };
        }
        break;
      }
      case "numStats": out[spec.key] = numStatsFrom(profileFile, spec.col); break;
    }
  }
  return out;
}

function colStatsFrom(profileFile: any) {
  return Object.entries(profileFile.columns).map(([name, c]: [string, any]) => ({
    name, nonEmpty: c.nonempty, empty: c.empty, distinct: c.unique ?? null,
  }));
}

const files: Record<string, any> = {};
const nameToDef: Record<string, string> = {
  "کارتکس مراکز نیکوکاری.csv": "karteks-marakez",
  "کارتکس اعضای مراکز نیکوکاری.csv": "karteks-azza",
  "New.csv": "rakan-arkaan",
  "NK_HAMYARAN REPORT.csv": "hamyaran",
  "NK_NIAZMANDAN REP.csv": "niazmandan",
  "Report.csv": "darkhast",
  "تعریف پک.csv": "pak",
  "جبران خدمات به تفکیک  استان.csv": "javab-ostan",
  "شبکه سازی مرکز نیکوکاری و توانمندسازی.csv": "shabakesazi",
  "گزارش جبران خدمات به تفکیک مرکز نیکوکاری و توانمندسازی.csv": "javab-marakez",
  "گزارش جبران خدمات به تفکیک وضعیت.csv": "javab-vazeat",
  "گزارش جبران خدمت به تفکیک شماره پیگیری پرداخت.csv": "javab-peygiri",
  "گزارش دریافت های غیر نقدی.csv": "daryaft-ghirnagdi",
  "گزارش دریافت های نقدی.csv": "daryaft-nagdi",
  "گزارش  دریافت و پرداخت به تفکیک استان.csv": "daryaft-pardakht-ostan",
  "گزارش دریافت و پرداخت به تفکیک شهرستان.csv": "daryaft-pardakht-shahrestan",
  "گزارش دریافت و پرداخت  به تفکیک مرکز نیکوکاری و توانمندسازی.csv": "daryaft-pardakht-markaz",
  "گزارش به تفکیک فعالیت و مرکز نیکوکاری و توانمندسازی.csv": "faaliat-markaz",
  "گزارش پرداخت های نقدی.csv": "pardakht-nagdi",
  "گزارش پرداخت های گروهی نقدی.csv": "pardakht-goroohi",
  "گزارش تراکنش های ثبت نشده - دریافت.csv": "tra-daryaft",
  "گزارش تراکنش های ثبت نشده - پرداخت.csv": "tra-pardakht",
  "گزارش کلی.csv": "etelaresani",
  "گزارش.csv": "etaam",
  "نیکوکاران حقوقی.csv": "hoghughi",
};

for (const [fname, prof] of Object.entries(profile)) {
  const defId = nameToDef[fname] || null;
  const def = FILE_DEFS.find((d) => d.id === defId);
  const metrics = def ? buildMetrics(def, prof) : {};
  files[defId || `unknown:${fname}`] = {
    defId, defTitle: def ? def.title : fname,
    detectedBy: "name", fileName: fname, rows: prof.rows,
    cols: colStatsFrom(prof),
    emptyCols: Object.values(prof.columns).filter((c: any) => c.nonempty === 0).map((c: any) => c.name),
    dupRows: prof.dup_rows ?? null,
    metrics,
    matchedCols: def ? def.cols.length : 0,
    missingCols: [],
  };
}

const demoState = {
  mode: "demo",
  generatedAt: new Date().toISOString(),
  period: "۱۴۰۵",
  sourceLabel: "استخراج آذر ۱۴۰۵ از سامانه راهنیکان — نسخه نمونه بر اساس گزارش تحلیل ۲۵ فایل (۲٬۷۳۵٬۳۴۲ رکورد)",
  files,
};

mkdirSync(path.join(ROOT, "data"), { recursive: true });
writeFileSync(path.join(ROOT, "data/demo-state.json"), JSON.stringify(demoState), "utf-8");
console.log("demo-state.json ساخته شد — فایل‌ها:", Object.keys(files).length);

// ——— قالب‌های CSV نمونه برای آزمون بارگذاری ———
const SAMPLE_ROWS: Record<string, string[][]> = {};
mkdirSync(path.join(ROOT, "public/samples"), { recursive: true });
let cnt = 0;
for (const [fname, def] of Object.entries(nameToDef)) {
  const d = FILE_DEFS.find((x) => x.id === def)!;
  const prof = findProfile(fname);
  const headers = prof ? Object.keys(prof.columns) : d.cols;
  const rowsN = 6;
  const lines = [headers.join(",")];
  for (let r = 0; r < rowsN; r++) {
    const row = headers.map((h) => {
      const col = prof?.columns[h];
      if (col && col.tops && col.tops.length) return col.tops[r % col.tops.length].label;
      return "نمونه";
    });
    lines.push(row.join(","));
  }
  const safeName = fname.replace(/[\\/:*?"<>|]/g, "_");
  writeFileSync(path.join(ROOT, "public/samples", safeName), "\uFEFF" + lines.join("\n"), "utf-8");
  cnt++;
}
console.log("قالب‌های نمونه:", cnt);
