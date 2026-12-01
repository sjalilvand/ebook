// نرمال‌سازی متن فارسی و اعداد — برای تطبیق ستون‌ها و مقادیر بین فایل‌های CSV
export function norm(s: string | undefined | null): string {
  if (s === undefined || s === null) return "";
  return String(s)
    .replace(/\u200c/g, "")
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/ى/g, "ی")
    .replace(/ة/g, "ه")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ی")
    .replace(/[\u064B-\u065F\u0670]/g, "")
    .replace(/\s+/g, "")
    .trim();
}

const FA_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
const AR_DIGITS = "٠١٢٣٤٥٦٧٨٩";

export function toLatinDigits(s: string): string {
  let out = "";
  for (const ch of s) {
    const fi = FA_DIGITS.indexOf(ch);
    const ai = AR_DIGITS.indexOf(ch);
    out += fi >= 0 ? String(fi) : ai >= 0 ? String(ai) : ch;
  }
  return out;
}

/** تبدیل متن به عدد؛ پشتیبانی از کاما فارسی/لاتین و ارقام فارسی */
export function parseNum(v: string | undefined | null): number | null {
  if (v === undefined || v === null) return null;
  let s = toLatinDigits(String(v)).trim();
  if (!s || s === "-") return null;
  s = s.replace(/[,٬\s]/g, "");
  if (!/^-?\d+(\.\d+)?$/.test(s)) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

/** سال و ماه شمسی از رشته تاریخ مانند 1405/08/06 یا 1405/08/06 11:40 */
export function parseJalaliDate(v: string | undefined | null): { year: number; month: number } | null {
  if (!v) return null;
  const s = toLatinDigits(String(v)).trim();
  const m = s.match(/(\d{4})\/(\d{1,2})/);
  if (!m) return null;
  return { year: Number(m[1]), month: Number(m[2]) };
}

export function isValidMobile(v: string | undefined | null): boolean {
  if (!v) return false;
  const s = toLatinDigits(String(v)).trim();
  return /^09\d{9}$/.test(s);
}

const faFmt = new Intl.NumberFormat("fa-IR", { maximumFractionDigits: 0 });
const faFmt1 = new Intl.NumberFormat("fa-IR", { maximumFractionDigits: 1 });

export function faNum(n: number | null | undefined): string {
  if (n === null || n === undefined || !Number.isFinite(n)) return "—";
  return faFmt.format(Math.round(n));
}

export function faPct(n: number): string {
  return faFmt1.format(n) + "٪";
}

export function faRial(n: number | null | undefined): string {
  if (n === null || n === undefined || !Number.isFinite(n)) return "—";
  return faFmt.format(Math.round(n));
}
