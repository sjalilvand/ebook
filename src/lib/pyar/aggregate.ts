// موتور تجمیع فایل‌های CSV — پارس streaming و محاسبه متریک‌ها بر اساس رجیستری
import { Readable } from "node:stream";
import { parse as csvParse } from "csv-parse";
import { norm, parseNum, parseJalaliDate, isValidMobile, toLatinDigits } from "./normalize";
import { detectFileDef, FILE_DEFS, type FileDef, type MetricSpec } from "./csv-registry";

export interface MetricVal {
  kind: "group" | "sum" | "yesNo" | "yearHist" | "countWhere" | "numStats";
  values?: { label: string; value: number }[];
  total?: number;
  items?: { key: string; count: number }[];
  count?: number;
  mean?: number;
  min?: number;
  max?: number;
  synthetic?: boolean;
}

export interface ColumnStat {
  name: string;
  nonEmpty: number;
  empty: number;
  distinct: number | null;
}

export interface FileStat {
  defId: string | null;
  defTitle: string | null;
  detectedBy: "name" | "cols" | "none";
  fileName: string;
  rows: number;
  cols: ColumnStat[];
  emptyCols: string[];
  dupRows: number | null;
  metrics: Record<string, MetricVal>;
  matchedCols: number;
  missingCols: string[];
}

export interface PyarState {
  mode: "demo" | "real";
  generatedAt: string;
  period: string;
  sourceLabel: string;
  files: Record<string, FileStat>;
}

const DISTINCT_CAP = 200_000;
const DUP_TRACK_CAP = 200_000;

const EMPTY = { group: 0, sum: 0, yesNo: 0, yearHist: 0, countWhere: 0, numStats: 0 } as const;

function emptyMetric(kind: MetricVal["kind"]): MetricVal {
  switch (kind) {
    case "group": return { kind, values: [] };
    case "sum": return { kind, total: 0, values: [] };
    case "yesNo": return { kind, values: [] };
    case "yearHist": return { kind, items: [] };
    case "countWhere": return { kind, count: 0 };
    case "numStats": return { kind, mean: null as unknown as number, min: null as unknown as number, max: null as unknown as number };
  }
}

interface Acc {
  spec: MetricSpec;
  m: MetricVal;
  groups?: Map<string, { label: string; value: number }>;
  hist?: Map<string, number>;
  stats?: { sum: number; min: number; max: number; n: number };
  colIdx?: number[];
}

function newAcc(spec: MetricSpec, colIdx: number[]): Acc {
  const acc: Acc = { spec, m: emptyMetric(spec.kind), colIdx };
  if (spec.kind === "group" || spec.kind === "sum") acc.groups = new Map();
  if (spec.kind === "yearHist") acc.hist = new Map();
  if (spec.kind === "numStats") acc.stats = { sum: 0, min: Infinity, max: -Infinity, n: 0 };
  return acc;
}

export async function aggregateFile(file: File, filename: string): Promise<FileStat> {
  // بارگذاری کامل در حافظه (بزرگ‌ترین فایل استخراج ~۹۵ مگابایت است) + تشخیص دستی جداکننده
  const bufAll = Buffer.from(await file.arrayBuffer());
  let buf = bufAll;
  if (buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf) buf = buf.subarray(3);

  const firstLineEnd = buf.indexOf(0x0a);
  const firstLine = buf.subarray(0, firstLineEnd > 0 ? firstLineEnd : Math.min(buf.length, 4096)).toString("latin1");
  const delimiter = [",", ";", "\t", "|"]
    .map((d) => ({ d, n: firstLine.split(d).length - 1 }))
    .sort((a, b) => b.n - a.n)[0].d;

  const parser = csvParse({
    delimiter,
    skip_empty_lines: true,
    relax_column_count: true,
  });

  Readable.from(buf).pipe(parser);

  let header: string[] | null = null;
  let colNorm: string[] = [];
  let colIdx: Map<string, number> = new Map();
  let rows = 0;
  const colStats: ColumnStat[] = [];
  let distinctSets: (Set<string> | null)[] = [];
  let dupSet: Set<string> | null = new Set();
  let dupRows: number | null = 0;

  const accs: Acc[] = [];
  let def: FileDef | null = null;
  let detectedBy: FileStat["detectedBy"] = "none";

  const onHeader = (cols: string[]) => {
    header = cols.map((c) => String(c).replace(/^\uFEFF/, ""));
    colNorm = header.map(norm);
    colNorm.forEach((c, i) => { if (!colIdx.has(c)) colIdx.set(c, i); });
    colStats.push(...header.map((c) => ({ name: c, nonEmpty: 0, empty: 0, distinct: null as number | null })));
    distinctSets = header.map(() => new Set<string>());
    const det = detectFileDef(filename, header);
    def = det.def;
    detectedBy = det.by;
    if (def) {
      for (const spec of def.metrics) {
        const idxs = spec.kind === "yesNo"
          ? spec.cols.map((c) => colIdx.get(norm(c)) ?? -1)
          : [colIdx.get(norm(spec.col)) ?? -1];
        accs.push(newAcc(spec, idxs));
      }
    }
  };

  for await (const raw of parser) {
    const row = raw as string[];
    if (!header) { onHeader(row); continue; }
    rows++;

    for (let i = 0; i < row.length && i < colStats.length; i++) {
      const v = row[i] ?? "";
      if (v === "") colStats[i].empty++;
      else {
        colStats[i].nonEmpty++;
        const ds = distinctSets[i];
        if (ds) {
          if (ds.size < DISTINCT_CAP) ds.add(v);
          else { distinctSets[i] = null; }
        }
      }
    }

    if (dupSet) {
      const key = row.join("\u001f");
      if (dupSet.size < DUP_TRACK_CAP) {
        if (dupSet.has(key)) dupRows!++;
        else dupSet.add(key);
      } else { dupSet = null; dupRows = null; }
    }

    for (const acc of accs) {
      const spec = acc.spec;
      switch (spec.kind) {
        case "group": {
          const i = acc.colIdx![0];
          if (i < 0) break;
          const v = row[i] ?? "";
          if (v === "") break;
          const k = norm(v);
          const g = acc.groups!.get(k);
          if (g) g.value++;
          else acc.groups!.set(k, { label: v, value: 1 });
          break;
        }
        case "sum": {
          const i = acc.colIdx![0];
          if (i < 0) break;
          const n = parseNum(row[i] ?? "");
          if (n === null) break;
          acc.m.total = (acc.m.total || 0) + n;
          if (spec.groupBy) {
            const gi = colIdx.get(norm(spec.groupBy));
            if (gi !== undefined && gi >= 0) {
              const gv = row[gi] ?? "";
              if (gv !== "") {
                const k = norm(gv);
                const g = acc.groups!.get(k);
                if (g) g.value += n;
                else acc.groups!.set(k, { label: gv, value: n });
              }
            }
          }
          break;
        }
        case "yesNo": {
          spec.cols.forEach((_, j) => {
            const i = acc.colIdx![j];
            if (i < 0) return;
            const v = norm(row[i] ?? "");
            if (v === norm("بله")) {
              const label = spec.cols[j];
              const g = acc.groups!.get(norm(label));
              if (g) g.value++;
              else acc.groups!.set(norm(label), { label, value: 1 });
            }
          });
          break;
        }
        case "yearHist": {
          const i = acc.colIdx![0];
          if (i < 0) break;
          const d = parseJalaliDate(row[i] ?? "");
          if (!d) break;
          const key = spec.byMonth ? `${d.year}/${String(d.month).padStart(2, "0")}` : String(d.year);
          acc.hist!.set(key, (acc.hist!.get(key) || 0) + 1);
          break;
        }
        case "countWhere": {
          const i = acc.colIdx![0];
          if (i < 0) break;
          const v = row[i] ?? "";
          if (spec.validMobile) {
            if (v !== "" && !isValidMobile(v)) acc.m.count = (acc.m.count || 0) + 1;
          } else if (spec.eq && norm(v) === norm(spec.eq)) {
            acc.m.count = (acc.m.count || 0) + 1;
          }
          break;
        }
        case "numStats": {
          const i = acc.colIdx![0];
          if (i < 0) break;
          const n = parseNum(row[i] ?? "");
          if (n === null) break;
          const s = acc.stats!;
          s.sum += n; s.n++; if (n < s.min) s.min = n; if (n > s.max) s.max = n;
          break;
        }
      }
    }
  }

  // جمع‌بندی متریک‌ها
  const metrics: Record<string, MetricVal> = {};
  for (const acc of accs) {
    const spec = acc.spec;
    if (acc.groups) {
      const arr = [...acc.groups.values()].sort((a, b) => b.value - a.value);
      const top = "top" in spec && spec.top ? spec.top : undefined;
      acc.m.values = top ? arr.slice(0, top) : arr;
      if (top && arr.length > top) {
        const rest = arr.slice(top).reduce((s, x) => s + x.value, 0);
        if (rest > 0) acc.m.values.push({ label: "سایر", value: rest });
      }
    }
    if (acc.hist) {
      acc.m.items = [...acc.hist.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([key, count]) => ({ key, count }));
    }
    if (acc.stats) {
      const s = acc.stats;
      if (s.n > 0) { acc.m.mean = s.sum / s.n; acc.m.min = s.min; acc.m.max = s.max; }
    }
    metrics[spec.key] = acc.m;
  }

  const defCols = def ? def.cols.map(norm) : [];
  const matched = defCols.filter((c) => colIdx.has(c)).length;
  const missing = defCols.filter((c) => !colIdx.has(c));

  return {
    defId: def ? def.id : null,
    defTitle: def ? def.title : null,
    detectedBy,
    fileName: filename,
    rows,
    cols: colStats.map((c, i) => ({ ...c, distinct: distinctSets[i] ? (distinctSets[i] as Set<string>).size : null })),
    emptyCols: colStats.filter((c) => c.nonEmpty === 0).map((c) => c.name),
    dupRows,
    metrics,
    matchedCols: matched,
    missingCols: missing,
  };
}

/** وضعیت فایل برای هر یک از ۲۵ نوع تعریف‌شده */
export function coverageOf(state: PyarState) {
  return FILE_DEFS.map((def) => {
    const stat = state.files[def.id];
    return {
      def,
      present: !!stat,
      rows: stat?.rows ?? 0,
      fileName: stat?.fileName ?? null,
      detectedBy: stat?.detectedBy ?? null,
    };
  });
}
