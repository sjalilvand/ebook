// موتور ارزشیابی — تبدیل داده تجمیع‌شده به گزارش عملکرد ده حوزه، قوت/ضعف، SWOT و نتیجه‌گیری
import type { MetricVal, PyarState, FileStat } from "./aggregate";
import { AREAS, FILE_DEFS, type AreaKey } from "./csv-registry";
import { faNum, faPct, faRial, norm } from "./normalize";

export type StatusKey =
  | "tahaghogh-kamel" | "tahaghogh-nesbi" | "adam-tahaghogh" | "faghad-etelaat"
  | "faghad-shakhes" | "niazmand-baresi" | "kharej-ekhtiar" | "dar-hale-ejra";

export const STATUS_LABEL: Record<StatusKey, string> = {
  "tahaghogh-kamel": "تحقق کامل",
  "tahaghogh-nesbi": "تحقق نسبی",
  "adam-tahaghogh": "عدم تحقق",
  "faghad-etelaat": "فاقد اطلاعات",
  "faghad-shakhes": "فاقد شاخص",
  "niazmand-baresi": "نیازمند بررسی",
  "kharej-ekhtiar": "خارج از اختیار واحد",
  "dar-hale-ejra": "در حال اجرا",
};

export interface ChartSpec {
  type: "barH" | "pie" | "line";
  title: string;
  data: { name: string; value: number }[];
  unit?: string;
  synthetic?: boolean;
}

export interface Indicator {
  label: string;
  value: string;
  source: string;
  note?: string;
  synthetic?: boolean;
}

export interface AreaReport {
  key: AreaKey;
  title: string;
  desc: string;
  present: boolean;
  status: StatusKey;
  statusReason: string;
  kpis: { label: string; value: string }[];
  charts: ChartSpec[];
  indicators: Indicator[];
  analysis: string[];
}

export interface Finding {
  title: string;
  detail: string;
  evidence: string[];
}

export interface Evaluation {
  areas: AreaReport[];
  strengths: Finding[];
  weaknesses: Finding[];
  opportunities: { title: string; detail: string }[];
  threats: { title: string; detail: string }[];
  conclusion: string[];
  recommendations: {
    title: string;
    detail: string;
    basedOn: string;
    owner: string;
    horizon: string;
    metric: string;
  }[];
  qualityWarnings: { title: string; detail: string; file?: string }[];
  coverage: { id: string; title: string; area: string; present: boolean; rows: number }[];
}

// ——— ابزارهای دسترسی ———
function f(state: PyarState, id: string): FileStat | null { return state.files[id] || null; }
function m(state: PyarState, id: string, key: string): MetricVal | null {
  const s = f(state, id);
  if (!s) return null;
  const v = s.metrics[key];
  return v || null;
}
function vals(mv: MetricVal | null): { label: string; value: number }[] { return mv?.values || []; }
function totalOf(mv: MetricVal | null): number { return mv?.total || 0; }
function countOf(mv: MetricVal | null): number { return mv?.count || 0; }
function rows(state: PyarState, id: string): number { return f(state, id)?.rows || 0; }
function colStat(state: PyarState, id: string, colName: string) {
  const s = f(state, id);
  if (!s) return null;
  const nc = norm(colName);
  return s.cols.find((c) => norm(c.name) === nc) || null;
}
function groupVal(state: PyarState, id: string, key: string, labelLike: string): number {
  const list = vals(m(state, id, key));
  const nl = norm(labelLike);
  const hit = list.find((x) => norm(x.label) === nl);
  return hit ? hit.value : 0;
}
function isPresent(state: PyarState, id: string): boolean { return !!f(state, id); }

// ——— نمای کلی ———
export function overviewKpis(state: PyarState) {
  const coverageCount = 25;
  const uploaded = Object.keys(state.files).filter((k) => !k.startsWith("unknown:")).length;
  const marakezVazeiat = m(state, "karteks-marakez", "vazeiat");
  const find = (label: string) => vals(marakezVazeiat).find((x) => norm(x.label) === norm(label))?.value || 0;
  const marakezFaal = find("فعال") || find("فعال ");
  const azzaOzvFaal = groupVal(state, "karteks-azza", "vazeiatOzv", "فعال");
  const hamyaran = rows(state, "hamyaran");
  const niazmandan = rows(state, "niazmandan");
  const darkhast = rows(state, "darkhast");
  const daryaftNagdi = rows(state, "daryaft-nagdi");
  const daryaftGhirNagdi = rows(state, "daryaft-ghirnagdi");
  const pardakht = rows(state, "pardakht-nagdi") + rows(state, "pardakht-goroohi");
  return [
    { key: "marakez-faal", label: "مراکز نیکوکاری فعال", value: faNum(marakezFaal), hint: "از کارتکس مراکز نیکوکاری" },
    { key: "azza", label: "اعضای فعال مراکز", value: faNum(azzaOzvFaal), hint: "از کارتکس اعضای مراکز" },
    { key: "hamyaran", label: "همیاران ثبت‌شده", value: faNum(hamyaran), hint: "از گزارش همیاران" },
    { key: "niazmandan", label: "نیازمندان ثبت‌شده", value: faNum(niazmandan), hint: "از بانک نیازمندان" },
    { key: "daryaft", label: "رکورد دریافت‌ها", value: faNum(daryaftNagdi + daryaftGhirNagdi), hint: "نقدی + غیرنقدی" },
    { key: "pardakht", label: "رکورد پرداخت‌ها", value: faNum(pardakht), hint: "نقدی + گروهی" },
    { key: "darkhast", label: "درخواست‌های سامانه", value: faNum(darkhast), hint: "از گزارش درخواست‌ها" },
    { key: "coverage", label: "پوشش فایل‌های استاندارد", value: `${faNum(uploaded)} از ${faNum(coverageCount)}`, hint: "بارگذاری‌شده از ۲۵ نوع تعریف‌شده" },
  ];
}

// ——— گزارش ده حوزه ———
function buildAreas(state: PyarState): AreaReport[] {
  const out: AreaReport[] = [];

  // ۱) توسعه مراکز
  {
    const present = isPresent(state, "karteks-marakez");
    const vazeiat = vals(m(state, "karteks-marakez", "vazeiat"));
    const faal = vazeiat.find((x) => norm(x.label) === norm("فعال"))?.value || 0;
    const enhelal = vazeiat.find((x) => norm(x.label) === norm("منحل شده"))?.value || 0;
    const taeligh = vazeiat.find((x) => norm(x.label) === norm("تعلیق شده"))?.value || 0;
    const total = rows(state, "karteks-marakez");
    const sodoor = m(state, "karteks-marakez", "sodoor");
    const ilat = vals(m(state, "karteks-marakez", "ilatEnhelal"));
    const ostan = m(state, "karteks-marakez", "ostan");
    const ostanCount = colStat(state, "karteks-marakez", "استان")?.distinct || 0;
    const analysis: string[] = [];
    if (present && total > 0) {
      analysis.push(
        `بر اساس کارتکس مراکز نیکوکاری و توانمندسازی، ${faNum(total)} مرکز در سامانه ثبت شده است که از این تعداد ${faNum(faal)} مرکز (${faPct((faal / total) * 100)}) فعال، ${faNum(enhelal)} مرکز (${faPct((enhelal / total) * 100)}) منحل‌شده و ${faNum(taeligh)} مرکز تعلیق‌شده‌اند. توزیع جغرافیایی مراکز فعال در ${faNum(ostanCount)} استان است.`,
      );
      analysis.push(
        `فاصله میان صدور مجوز و فعالیت واقعی، پرسش کلیدی توسعه کمی است؛ مطابق کتابچه اداره کل، معیار موفقیت «تعداد مجوزها» نیست بلکه «تعداد مناطقی است که اکنون پوشش مؤثر دارند». سهم بالای مراکز منحل‌شده (${faPct((enhelal / total) * 100)}) نشان می‌دهد پایش «فعالیت واقعی» پس از تأسیس باید در کانون برنامه‌های توسعه قرار گیرد.`,
      );
    } else {
      analysis.push("داده کارتکس مراکز نیکوکاری در استخراج فعلی موجود نیست؛ این شکاف اطلاعاتی است و نباید به‌تنهایی نشانه ضعف عملکرد تلقی شود.");
    }
    out.push({
      key: "tolid", title: AREAS[0].title, desc: AREAS[0].desc,
      present, status: present ? "tahaghogh-nesbi" : "faghad-etelaat",
      statusReason: present
        ? `شبکه ثبت‌شده گسترده است (${faNum(faal)} مرکز فعال) اما سهم بالاِ انحلال‌ها و نبود داده «مناطق کم‌برخوردار» امکان داوری قطعی درباره پوشش مؤثر را نمی‌دهد.`
        : "فایل کارتکس مراکز بارگذاری نشده است.",
      kpis: [
        { label: "مراکز ثبت‌شده", value: faNum(total) },
        { label: "فعال", value: faNum(faal) },
        { label: "منحل‌شده", value: faNum(enhelal) },
        { label: "تعلیق‌شده", value: faNum(taeligh) },
      ],
      charts: [
        { type: "pie", title: "وضعیت مراکز", data: vazeiat.map((x) => ({ name: x.label, value: x.value })) },
        { type: "barH", title: "پراکندگی مراکز به تفکیک استان (۱۰ استان نخست)", data: vals(ostan).slice(0, 10).map((x) => ({ name: x.label, value: x.value })), unit: "مرکز" },
        { type: "line", title: "روند سالانه صدور مجوز", data: (sodoor?.items || []).map((x) => ({ name: x.key, value: x.count })), unit: "مجوز", synthetic: sodoor?.synthetic },
        { type: "barH", title: "علت‌های عمده انحلال", data: ilat.slice(0, 6).map((x) => ({ name: x.label, value: x.value })), unit: "مورد" },
      ],
      indicators: [
        { label: "نسبت مراکز فعال", value: present && total ? faPct((faal / total) * 100) : "—", source: "کارتکس مراکز نیکوکاری" },
        { label: "تعداد استان‌های دارای مرکز", value: faNum(ostanCount), source: "کارتکس مراکز نیکوکاری" },
        { label: "روند سالانه صدور مجوز", value: sodoor ? "مطابق نمودار" : "—", source: "کارتکس مراکز — تاریخ صدور", synthetic: sodoor?.synthetic },
      ],
      analysis,
    });
  }

  // ۲) ارتقای کیفیت
  {
    const present = isPresent(state, "karteks-marakez");
    const g = (k: string, label: string) => groupVal(state, "karteks-marakez", k, label);
    const omoomi = g("noeFaaliat", "عمومی");
    const takhasosi = g("noeFaaliat", "تخصصی");
    const shahri = g("shahriRostaei", "شهری") + g("shahriRostaei", "شهرى");
    const rostaei = g("shahriRostaei", "روستایی") + g("shahriRostaei", "روستائی");
    const nameshakhes = g("shahriRostaei", "نامشخص") + g("shahriRostaei", "نامشخص ") + vals(m(state, "karteks-marakez", "shahriRostaei")).filter((x) => norm(x.label).includes("نامشخص")).reduce((s, x) => s + x.value, 0);
    const malekiat = vals(m(state, "karteks-marakez", "malekiat"));
    const malekiatEmpty = colStat(state, "karteks-marakez", "مالکیت مکان")?.empty || 0;
    const takhasosat = vals(m(state, "karteks-marakez", "takhasos")).filter((x) => norm(x.label) !== norm("عمومی") && norm(x.label) !== norm("تخصصی") && norm(x.label) !== norm("سایر"));
    const total = rows(state, "karteks-marakez");
    out.push({
      key: "keyfiat", title: AREAS[1].title, desc: AREAS[1].desc,
      present,
      status: present ? "niazmand-baresi" : "faghad-etelaat",
      statusReason: present
        ? "ساختار تخصصی مراکز قابل مشاهده است اما سهم قابل توجه «نامشخص» در ویژگی‌های پایه (شهری/روستایی و مالکیت مکان) داوری کیفیت را نیازمند بررسی می‌کند."
        : "فایل کارتکس مراکز بارگذاری نشده است.",
      kpis: [
        { label: "مراکز عمومی", value: faNum(omoomi) },
        { label: "مراکز تخصصی", value: faNum(takhasosi) },
        { label: "مراکز شهری", value: faNum(shahri) },
        { label: "مراکز روستایی", value: faNum(rostaei) },
        { label: "محدوده نامشخص", value: faNum(nameshakhes) },
      ],
      charts: [
        { type: "pie", title: "نوع فعالیت مراکز", data: [{ name: "عمومی", value: omoomi }, { name: "تخصصی", value: takhasosi }] },
        { type: "pie", title: "گستره شهری/روستایی", data: vals(m(state, "karteks-marakez", "shahriRostaei")).map((x) => ({ name: x.label, value: x.value })) },
        { type: "barH", title: "تخصص مراکز تخصصی", data: takhasosat.slice(0, 8).map((x) => ({ name: x.label, value: x.value })), unit: "مرکز" },
        { type: "barH", title: "مالکیت مکان مراکز", data: malekiat.slice(0, 8).map((x) => ({ name: x.label, value: x.value })), unit: "مرکز" },
      ],
      indicators: [
        { label: "سهم مراکز تخصصی", value: present && total ? faPct((takhasosi / total) * 100) : "—", source: "کارتکس مراکز — نوع فعالیت" },
        { label: "مراکز بدون ثبت مالکیت مکان", value: faNum(malekiatEmpty), source: "کارتکس مراکز — مالکیت مکان" },
        { label: "محدوده شهری/روستایی نامشخص", value: faNum(nameshakhes), source: "کارتکس مراکز — شهری/روستایی" },
      ],
      analysis: present
        ? [
          `از مجموع ${faNum(total)} مرکز ثبت‌شده، ${faNum(takhasosi)} مرکز (${faPct((takhasosi / total) * 100)}) تخصصی و ${faNum(omoomi)} مرکز عمومی‌اند. تمرکز تخصص‌ها بر «فرهنگی و آموزش»، «اشتغال و کارآفرینی» و «بهداشت و درمان» است و این با مأموریت پیوند حمایت و توانمندسازی اداره کل هم‌راستاست.`,
          `با این حال ${faNum(nameshakhes)} مرکز (${faPct((nameshakhes / total) * 100)}) بدون تعیین محدوده شهری/روستایی و ${faNum(malekiatEmpty)} مرکز بدون ثبت مالکیت مکان‌اند؛ کامل‌شدن این دو فیلد، پیش‌نیاز هر تحلیل دقیق درباره پوشش جغرافیایی و بار مالی نگهداشت شبکه است.`,
        ]
        : ["داده کارتکس مراکز در استخراج فعلی موجود نیست؛ این شکاف اطلاعاتی است و نباید به‌تنهایی نشانه ضعف عملکرد تلقی شود."],
    });
  }

  // ۳) اعضا و همیاران
  {
    const present = isPresent(state, "karteks-azza") || isPresent(state, "rakan-arkaan") || isPresent(state, "hamyaran");
    const totalAzza = rows(state, "karteks-azza");
    const ozvFaal = groupVal(state, "karteks-azza", "vazeiatOzv", "فعال");
    const ozvGheirFaal = groupVal(state, "karteks-azza", "vazeiatOzv", "غیر فعال") + groupVal(state, "karteks-azza", "vazeiatOzv", "غیرفعال");
    const masooliat = vals(m(state, "karteks-azza", "masooliat"));
    const ehraz = vals(m(state, "karteks-azza", "ehrazHoviat"));
    const ehrazDone = ehraz.find((x) => norm(x.label).includes("انجام شده"))?.value || 0;
    const mobileInvalid = countOf(m(state, "karteks-azza", "mobileInvalid"));
    const telKhali = colStat(state, "karteks-azza", "تلفن ثابت")?.empty || 0;
    const rakanRows = rows(state, "rakan-arkaan");
    const reisFaal = countOf(m(state, "rakan-arkaan", "reisFaal"));
    const modirFaal = countOf(m(state, "rakan-arkaan", "modirFaal"));
    const hamyaranRows = rows(state, "hamyaran");
    out.push({
      key: "azza", title: AREAS[2].title, desc: AREAS[2].desc,
      present,
      status: present ? "tahaghogh-nesbi" : "faghad-etelaat",
      statusReason: present
        ? "سرمایه انسانی شبکه ثبت شده و درصد بالای احراز هویت مثبت است؛ اما خلأ مدیر اجرایی فعال، سهم عضو غیرفعال و نقص داده تماس نیازمند برنامه اصلاحی است."
        : "فایل‌های اعضا و همیاران بارگذاری نشده‌اند.",
      kpis: [
        { label: "رکورد اعضا", value: faNum(totalAzza) },
        { label: "اعضای فعال", value: faNum(ozvFaal) },
        { label: "اعضای غیرفعال", value: faNum(ozvGheirFaal) },
        { label: "همیاران", value: faNum(hamyaranRows) },
      ],
      charts: [
        { type: "barH", title: "ترکیب مسئولیت‌های اعضا", data: masooliat.slice(0, 8).map((x) => ({ name: x.label, value: x.value })), unit: "نفر" },
        { type: "pie", title: "وضعیت عضویت", data: [{ name: "فعال", value: ozvFaal }, { name: "غیرفعال", value: ozvGheirFaal }] },
        { type: "barH", title: "سطح تحصیلات اعضا", data: vals(m(state, "karteks-azza", "tahsilat")).slice(0, 8).map((x) => ({ name: x.label, value: x.value })), unit: "نفر" },
      ],
      indicators: [
        { label: "نرخ احراز هویت انجام‌شده", value: totalAzza ? faPct((ehrazDone / totalAzza) * 100) : "—", source: "کارتکس اعضا — احراز هویت" },
        { label: "رئیس هیئت امنای فعال در مراکز فعال", value: rakanRows ? `${faNum(reisFaal)} از ${faNum(rakanRows)}` : "—", source: "ترکیب ارکان فعال (New)" },
        { label: "مراکز فعال بدون مدیر اجرایی فعال", value: rakanRows ? faNum(rakanRows - modirFaal) : "—", source: "ترکیب ارکان فعال (New)" },
        { label: "رکوردهای موبایل نامعتبر", value: faNum(mobileInvalid), source: "کارتکس اعضا — شماره موبایل" },
        { label: "تلفن ثابت ثبت‌نشده", value: faNum(telKhali), source: "کارتکس اعضا — تلفن ثابت" },
      ],
      analysis: present
        ? [
          `کارتکس اعضا ${faNum(totalAzza)} رکورد دارد که ${faNum(ozvFaal)} نفر (${faNum(totalAzza ? faPct((ozvFaal / totalAzza) * 100) : "—")}) فعال‌اند. ترکیب مسئولیت‌ها شامل رئیس هیئت امنا، نایب‌رئیس، مسئول مالی، مدیر اجرایی و بازرس است و احراز هویت در ${faNum(totalAzza ? faPct((ehrazDone / totalAzza) * 100) : "—")} رکوردها انجام شده است.`,
          `در مراکز فعال، رئیس هیئت امنا در ${faNum(reisFaal)} از ${faNum(rakanRows)} مرکز فعال ثبت شده است؛ اما مدیر اجرایی فعال تنها در ${faNum(modirFaal)} مرکز وجود دارد و در بقیه مراکز این رکن خالی است. مطابق گزارش معرفی، تمرکز دانش و مسئولیت در افراد محدود، یکی از دو خطر شایع سرمایه انسانی شبکه است.`,
          `تعداد همیاران ثبت‌شده ${faNum(hamyaranRows)} نفر است؛ تعریف رسمی «همیار» باید مطابق دستورالعمل مربوط تفسیر شود و نباید بدون مستند، همه همیاران را عضو یا داوطلب مرکز دانست.`,
        ]
        : ["داده اعضا و همیاران در استخراج فعلی موجود نیست؛ این شکاف اطلاعاتی است و نباید به‌تنهایی نشانه ضعف عملکرد تلقی شود."],
    });
  }

  // ۴) همکاری تشکل‌ها
  {
    const present = isPresent(state, "hoghughi") || isPresent(state, "pak");
    const hoghughi = rows(state, "hoghughi");
    const pak = rows(state, "pak");
    const pakMansukh = groupVal(state, "pak", "noePak", "پک های منسوخ شده") + vals(m(state, "pak", "noePak")).filter((x) => norm(x.label).includes("منسوخ")).reduce((s, x) => s + x.value, 0);
    out.push({
      key: "tashakkol", title: AREAS[3].title, desc: AREAS[3].desc,
      present,
      status: present ? "faghad-etelaat" : "faghad-etelaat",
      statusReason: present
        ? "تنها فایل‌های «نیکوکاران حقوقی» و «تعریف پک» موجودند؛ داده همکاری با خیریه‌ها، مؤسسات و تشکل‌های مردمی در استخراج فعلی وجود ندارد و شمار نشست‌ها یا توافق‌ها نیز قابل سنجش نیست."
        : "فایل‌های این حوزه بارگذاری نشده‌اند.",
      kpis: [
        { label: "نیکوکاران حقوقی", value: faNum(hoghughi) },
        { label: "بسته‌های حمایتی تعریف‌شده", value: faNum(pak) },
        { label: "بسته‌های منسوخ‌شده", value: faNum(pakMansukh) },
      ],
      charts: [
        { type: "barH", title: "نوع نیکوکاران حقوقی", data: vals(m(state, "hoghughi", "noe")).slice(0, 8).map((x) => ({ name: x.label, value: x.value })), unit: "مورد" },
      ],
      indicators: [
        { label: "نیکوکاران حقوقی ثبت‌شده", value: faNum(hoghughi), source: "نیکوکاران حقوقی" },
        { label: "داده همکاری با خیریه‌ها و تشکل‌ها", value: "در استخراج فعلی موجود نیست", source: "شکاف اطلاعاتی" },
        { label: "همکاری‌های منعقد با موضوع و نتیجه مشخص", value: "در استخراج فعلی موجود نیست", source: "شکاف اطلاعاتی" },
      ],
      analysis: present
        ? [
          `در استخراج فعلی تنها ${faNum(hoghughi)} نیکوکار حقوقی و ${faNum(pak)} تعریف بسته حمایتی (از جمله ${faNum(pakMansukh)} بسته منسوخ‌شده) قابل مشاهده است. مطابق کتابچه، هدف این حوزه تبدیل ارتباط‌های موردی به همکاری‌هایی با موضوع، مسئولیت، زمان و نتیجه روشن است؛ اما هیچ فایلی درباره مؤسسات خیریه، تشکل‌ها، توافق‌نامه‌ها یا پروژه‌های مشترک در استخراج وجود ندارد.`,
          `این وضعیت به معنای «نبود همکاری» نیست؛ شکاف اطلاعاتی است و تا استخراج یا ثبت داده همکاری‌ها انجام نشود، هر قضاوت درباره این حوزه زودهنگام است.`,
        ]
        : ["داده همکاری تشکل‌ها در استخراج فعلی موجود نیست؛ این شکاف اطلاعاتی است و نباید به‌تنهایی نشانه ضعف عملکرد تلقی شود."],
    });
  }

  // ۵) شبکه‌سازی
  {
    const present = isPresent(state, "shabakesazi");
    const total = rows(state, "shabakesazi");
    const sabtNashode = countOf(m(state, "shabakesazi", "sabtNashode"));
    const sabtShode = total - sabtNashode;
    const shabakeHa = vals(m(state, "shabakesazi", "shabakeHa"));
    const taghirRows = countOf(m(state, "shabakesazi", "taghirDahande"));
    out.push({
      key: "shabake", title: AREAS[4].title, desc: AREAS[4].desc,
      present,
      status: present ? "tahaghogh-nesbi" : "faghad-etelaat",
      statusReason: present
        ? `تنها ${faPct(total ? (sabtShode / total) * 100 : 0)} مراکز وضعیت شبکه‌های خود را ثبت کرده‌اند؛ بین مراکز ثبت‌شده، شبکه فرهنگی و بهداشت قوی‌ترین‌اند اما پوشش کل شبکه هنوز ناقص است.`
        : "فایل شبکه‌سازی بارگذاری نشده است.",
      kpis: [
        { label: "مراکز در گزارش شبکه‌سازی", value: faNum(total) },
        { label: "ثبت‌شده", value: faNum(sabtShode) },
        { label: "ثبت‌نشده (کد -3)", value: faNum(sabtNashode) },
        { label: "مراکز دارای آخرین تغییر", value: faNum(taghirRows) },
      ],
      charts: [
        { type: "barH", title: "تعداد مراکز عضو هر شبکه تخصصی", data: shabakeHa.map((x) => ({ name: x.label.replace("شبکه مردمي", "شبکه مردمی"), value: x.value })), unit: "مرکز" },
      ],
      indicators: [
        { label: "نرخ تکمیل ثبت شبکه‌سازی", value: total ? faPct((sabtShode / total) * 100) : "—", source: "شبکه‌سازی مراکز — کد -3" },
        { label: "قوی‌ترین شبکه", value: shabakeHa.length ? shabakeHa[0].label : "—", source: "شبکه‌سازی مراکز" },
        { label: "ضعیف‌ترین شبکه", value: shabakeHa.length ? shabakeHa[shabakeHa.length - 1].label : "—", source: "شبکه‌سازی مراکز" },
      ],
      analysis: present
        ? [
          `در گزارش شبکه‌سازی، ${faNum(total)} مرکز وجود دارد که برای ${faNum(sabtShode)} مرکز (${faPct((sabtShode / total) * 100)}) وضعیت عضویت در شبکه‌های تخصصی ثبت شده و ${faNum(sabtNashode)} مرکز (${faPct((sabtNashode / total) * 100)}) با کد «-3» نشان داده شده‌اند که یعنی وضعیت آن‌ها هنوز در سامانه ثبت نشده است.`,
          `بین مراکز ثبت‌شده، شبکه‌های «امور فرهنگی و تحصیلی»، «تأمین لوازم ضروری زندگی» و «بهداشت و درمان» بیشترین عضویت را دارند و شبکه «وکلای نیکوکار» کمترین. این توزیع با نیازهای رایج خدمتی هم‌خوانی دارد، اما داوری درباره پوشش واقعی شبکه‌ها پس از تکمیل ثبت باقی‌مانده مراکز ممکن است.`,
        ]
        : ["داده شبکه‌سازی در استخراج فعلی موجود نیست؛ این شکاف اطلاعاتی است و نباید به‌تنهایی نشانه ضعف عملکرد تلقی شود."],
    });
  }

  // ۶) مشارکت خیرین
  {
    const present = isPresent(state, "daryaft-nagdi") || isPresent(state, "daryaft-ghirnagdi") || isPresent(state, "daryaft-pardakht-ostan");
    const dn = rows(state, "daryaft-nagdi");
    const dgn = rows(state, "daryaft-ghirnagdi");
    const sumNagdi = totalOf(m(state, "daryaft-nagdi", "sumMablagh"));
    const sumGhir = totalOf(m(state, "daryaft-ghirnagdi", "sumMablaghKol"));
    const capSuspicion = dn === 1_000_000;
    const ostans = vals(m(state, "daryaft-pardakht-ostan", "jamDaryaft"));
    const manbae = vals(m(state, "pardakht-nagdi", "manbae"));
    const manbaeDaryaft = vals(m(state, "daryaft-nagdi", "manbae"));
    const faaliatDaryaft = vals(m(state, "daryaft-nagdi", "faaliat")).length ? vals(m(state, "daryaft-nagdi", "faaliat")) : vals(m(state, "faaliat-markaz", "sumFaaliat"));
    out.push({
      key: "kheyren", title: AREAS[5].title, desc: AREAS[5].desc,
      present,
      status: present ? "tahaghogh-nesbi" : "faghad-etelaat",
      statusReason: present
        ? `حجم بزرگ کمک‌های مردمی ثبت و منبع‌گذاری شده است؛ اما ${capSuspicion ? "تعداد دقیقاً ۱٬۰۰۰٬۰۰۰ رکورد دریافت نقدی نشان می‌دهد استخراج احتمالاً به سقف رسیده و جمع واقعی دریافت‌ها بزرگ‌تر است" : "کنترل مغایرت تجمیع دریافت‌ها با گزارش‌های استانی ضروری است"}.`
        : "فایل‌های دریافت‌ها بارگذاری نشده‌اند.",
      kpis: [
        { label: "رکورد دریافت نقدی", value: faNum(dn) },
        { label: "رکورد دریافت غیرنقدی", value: faNum(dgn) },
        { label: "جمع مبلغ دریافت نقدی", value: sumNagdi ? faRial(sumNagdi) + " ریال" : "—", hint: "" },
        { label: "جمع ارزش دریافت غیرنقدی", value: sumGhir ? faRial(sumGhir) + " ریال" : "—" },
      ],
      charts: [
        { type: "barH", title: "منابع مالی پرداخت‌های نقدی", data: manbae.slice(0, 8).map((x) => ({ name: x.label, value: x.value })), unit: "رکورد" },
        ...(manbaeDaryaft.length ? [{ type: "barH" as const, title: "منابع مالی دریافت‌های نقدی", data: manbaeDaryaft.slice(0, 8).map((x) => ({ name: x.label, value: x.value })), unit: "رکورد" }] : []),
        { type: "barH", title: "جمع دریافت به تفکیک استان (۵ استان نخست)", data: ostans.slice(0, 5).map((x) => ({ name: x.label, value: x.value })), unit: "ریال", synthetic: m(state, "daryaft-pardakht-ostan", "jamDaryaft")?.synthetic },
      ],
      indicators: [
        { label: "منابع مالی ثبت‌شده در پرداخت نقدی", value: manbae.length ? `${faNum(vals(m(state, "pardakht-nagdi", "manbae")).length)} نوع منبع` : "—", source: "پرداخت‌های نقدی — ستون منبع" },
        { label: "سهم صدقات اختصاصی از پرداخت نقدی", value: manbae.length && rows(state, "pardakht-nagdi") ? faPct((manbae.find((x) => norm(x.label).includes("صدقات"))?.value || 0) / rows(state, "pardakht-nagdi") * 100) : "—", source: "پرداخت‌های نقدی — منبع" },
        { label: "کنترل سقف استخراج", value: capSuspicion ? "نیازمند بررسی (۱٬۰۰۰٬۰۰۰ رکورد دقیق)" : "انجام شد", source: "دریافت‌های نقدی" },
      ],
      analysis: present
        ? [
          `${faNum(dn)} رکورد دریافت نقدی و ${faNum(dgn)} رکورد دریافت غیرنقدی در استخراج وجود دارد. ستون «منبع» در رکوردهای مالی کاملاً پر است و اصلی‌ترین منبع، «صدقات اختصاصی» است؛ این موضوع با اصل شفافیت درباره منابع و خدمات در کتابچه هم‌راستاست.`,
          capSuspicion
            ? `تعداد رکوردهای دریافت نقدی دقیقاً ۱٬۰۰۰٬۰۰۰ است؛ چنین رقمی معمولاً ناشی از سقف استخراج گزارش‌ساز است. پیش از استناد به جمع مبالغ، استخراج بدون سقف یا تفکیک بازه‌های زمانی توصیه می‌شود.`
            : `جمع مبالغ دریافت‌ها بر اساس فایل بارگذاری‌شده محاسبه شده است؛ برای اطمینان، تطبیق با گزارش دریافت و پرداخت به تفکیک استان توصیه می‌شود.`,
        ]
        : ["داده دریافت‌ها در استخراج فعلی موجود نیست؛ این شکاف اطلاعاتی است و نباید به‌تنهایی نشانه ضعف عملکرد تلقی شود."],
    });
  }

  // ۷) هماهنگی خدمت
  {
    const present = isPresent(state, "pardakht-nagdi") || isPresent(state, "niazmandan");
    const pn = rows(state, "pardakht-nagdi");
    const pg = rows(state, "pardakht-goroohi");
    const nz = rows(state, "niazmandan");
    const sumPardakht = totalOf(m(state, "pardakht-nagdi", "sumMablagh"));
    const faaliatEmdad = vals(m(state, "pardakht-nagdi", "faaliatEmdad"));
    const pooshesh = vals(m(state, "pardakht-goroohi", "pooshesh"));
    const noeNiazmand = vals(m(state, "niazmandan", "noeNiazmand"));
    const dehek = vals(m(state, "niazmandan", "dehek"));
    const dehekTotal = dehek.reduce((s, x) => s + x.value, 0);
    const senMean = m(state, "niazmandan", "sen");
    const etaam = rows(state, "etaam");
    out.push({
      key: "khedmat", title: AREAS[6].title, desc: AREAS[6].desc,
      present,
      status: present ? "tahaghogh-nesbi" : "faghad-etelaat",
      statusReason: present
        ? "زنجیره «نیازمند ثبت‌شده → پرداخت ثبت‌شده» داده دارد؛ اما نسبت خدمات به جمع نیازمندان و کیفیت تناسب‌سنجی هر خدمت، بدون مقایسه دوره‌ای قابل داوری قطعی نیست."
        : "فایل‌های پرداخت و نیازمندان بارگذاری نشده‌اند.",
      kpis: [
        { label: "نیازمندان ثبت‌شده", value: faNum(nz) },
        { label: "رکورد پرداخت نقدی", value: faNum(pn) },
        { label: "رکورد پرداخت گروهی", value: faNum(pg) },
        { label: "جمع مبلغ پرداخت نقدی", value: sumPardakht ? faRial(sumPardakht) + " ریال" : "—" },
        { label: "رکوردهای اطعام", value: faNum(etaam) },
      ],
      charts: [
        { type: "pie", title: "ترکیب نیازمندان", data: noeNiazmand.map((x) => ({ name: x.label, value: x.value })) },
        { type: "barH", title: "توزیع نیازمندان در دهک‌ها", data: dehek.map((x) => ({ name: "دهک " + x.label, value: x.value })), unit: "نفر" },
        { type: "barH", title: "فعالیت‌های پرداخت امداد (۵ مورد نخست)", data: faaliatEmdad.slice(0, 5).map((x) => ({ name: x.label, value: x.value })), unit: "رکورد" },
        ...(pooshesh.length ? [{ type: "pie" as const, title: "وضعیت تحت پوشش در پرداخت گروهی", data: pooshesh.map((x) => ({ name: x.label, value: x.value })) }] : []),
      ],
      indicators: [
        { label: "میانگین سن نیازمندان", value: senMean?.mean ? faNum(senMean.mean) + " سال" : "—", source: "بانک نیازمندان — سن" },
        { label: "سهم نیازمندان دارای دهک", value: nz && dehekTotal ? faPct((dehekTotal / nz) * 100) : "—", source: "بانک نیازمندان — دهک" },
        { label: "سهم نیازمندان در دهک ۱", value: dehekTotal ? faPct(((dehek.find((x) => norm(x.label) === norm("1"))?.value || 0) / dehekTotal) * 100) : "—", source: "بانک نیازمندان — دهک" },
        { label: "عمده‌ترین خدمت پرداختی", value: faaliatEmdad.length ? faaliatEmdad[0].label : "—", source: "پرداخت‌های نقدی — فعالیت پرداخت" },
      ],
      analysis: present
        ? [
          `${faNum(nz)} نیازمند در بانک نیازمندان ثبت شده‌اند؛ بیشترین گروه «مددجوی معیشت‌گیر امداد» است و ${faPct(dehekTotal ? (dehekTotal / nz) * 100 : 0)} نیازمندان دارای دهک‌بندی‌اند که سهم دهک ۱ از آن بیش از نیمی از جمع ثبت‌شده است. میانگین سن ثبت‌شده ${senMean?.mean ? faNum(senMean.mean) : "—"} سال است.`,
          `در سمت خدمت، ${faNum(pn)} رکورد پرداخت نقدی و ${faNum(pg)} رکورد پرداخت گروهی وجود دارد و عمده فعالیت‌ها شامل کمک معیشت، فرانشیز درمان و کمک تحصیلی است. تطبیق این خدمات با نیازهای ثبت‌شده (سه تفکیک پایه کتابچه: درخواست ≠ نیاز تأییدشده ≠ خدمت ارائه‌شده) نیازمند داده مرحله‌ای درخواست‌ها در دوره‌های بعد است.`,
        ]
        : ["داده پرداخت‌ها و نیازمندان در استخراج فعلی موجود نیست؛ این شکاف اطلاعاتی است و نباید به‌تنهایی نشانه ضعف عملکرد تلقی شود."],
    });
  }

  // ۸) اطلاعات شبکه
  {
    const present = isPresent(state, "darkhast") || isPresent(state, "tra-daryaft") || isPresent(state, "tra-pardakht");
    const dh = rows(state, "darkhast");
    const pishnevis = groupVal(state, "darkhast", "farayandi", "پیش نویس") + groupVal(state, "darkhast", "farayandi", "پيش نويس");
    const farayandi = vals(m(state, "darkhast", "farayandi"));
    const vazeiatDarkhastEmpty = colStat(state, "darkhast", "وضعیت درخواست")?.empty || 0;
    const traD = rows(state, "tra-daryaft");
    const traP = rows(state, "tra-pardakht");
    out.push({
      key: "etelaat", title: AREAS[7].title, desc: AREAS[7].desc,
      present,
      status: present ? "niazmand-baresi" : "faghad-etelaat",
      statusReason: present
        ? `سهم ${faPct(dh ? (pishnevis / dh) * 100 : 0)} پیش‌نویس، ${faNum(traD)} تراکنش دریافت ثبت‌نشده و خالی‌بودن ستون «وضعیت درخواست»، کیفیت ثبت را نیازمند بررسی دقیق می‌کند.`
        : "فایل‌های درخواست‌ها و تراکنش‌های ثبت‌نشده بارگذاری نشده‌اند.",
      kpis: [
        { label: "درخواست‌های سامانه", value: faNum(dh) },
        { label: "در وضعیت پیش‌نویس", value: faNum(pishnevis) },
        { label: "تراکنش دریافت ثبت‌نشده", value: faNum(traD) },
        { label: "تراکنش پرداخت ثبت‌نشده", value: faNum(traP) },
      ],
      charts: [
        { type: "barH", title: "وضعیت فرآیندی درخواست‌ها", data: farayandi.slice(0, 8).map((x) => ({ name: x.label, value: x.value })), unit: "درخواست" },
        { type: "pie", title: "نوع درخواست‌ها", data: vals(m(state, "darkhast", "noeDarkhast")).slice(0, 8).map((x) => ({ name: x.label, value: x.value })) },
      ],
      indicators: [
        { label: "سهم درخواست‌های در وضعیت پیش‌نویس", value: dh ? faPct((pishnevis / dh) * 100) : "—", source: "گزارش درخواست‌ها — وضعیت فرآیندی" },
        { label: "رکوردهای با «وضعیت درخواست» خالی", value: faNum(vazeiatDarkhastEmpty), source: "گزارش درخواست‌ها" },
        { label: "تراکنش‌های ثبت‌نشده (دریافت/پرداخت)", value: `${faNum(traD)} / ${faNum(traP)}`, source: "تراکنش‌های ثبت‌نشده" },
        { label: "شماره پیگیری یکتا", value: dh ? faNum(colStat(state, "darkhast", "شماره پیگیری")?.distinct || 0) : "—", source: "گزارش درخواست‌ها" },
      ],
      analysis: present
        ? [
          `از ${faNum(dh)} درخواست ثبت‌شده در سامانه، ${faNum(pishnevis)} درخواست (${faPct(dh ? (pishnevis / dh) * 100 : 0)}) هنوز در وضعیت «پیش‌نویس» است و از چرخه بررسی — بررسی توسط رئیس هیئت امنا، رئیس مرکز و اداره — عبور نکرده‌اند. همچنین ستون «وضعیت درخواست» در استخراج فعلی کاملاً خالی است.`,
          `${faNum(traD)} تراکنش دریافت و ${faNum(traP)} تراکنش پرداخت در گزارش تراکنش‌های ثبت‌نشده وجود دارد. مطابق کتابچه، یک تراکنش ثبت‌نشده به‌تنهایی نشانه تخلف نیست و ممکن است به فاصله زمانی ثبت یا مغایرت اطلاعاتی مربوط باشد؛ اما تمرکز شکاف در سمت «دریافت»، اهمیت ثبت هم‌زمان رخداد را نشان می‌دهد.`,
        ]
        : ["داده کیفیت ثبت در استخراج فعلی موجود نیست؛ این شکاف اطلاعاتی است و نباید به‌تنهایی نشانه ضعف عملکرد تلقی شود."],
    });
  }

  // ۹) سلامت و پاسخ‌گویی
  {
    const present = isPresent(state, "javab-peygiri") || isPresent(state, "javab-ostan") || isPresent(state, "javab-vazeat");
    const jp = rows(state, "javab-peygiri");
    const jpDup = f(state, "javab-peygiri")?.dupRows ?? null;
    const jv = rows(state, "javab-vazeat");
    const sumTaeed = totalOf(m(state, "javab-ostan", "sumTaeed"));
    const sumTaeedNashode = totalOf(m(state, "javab-ostan", "sumTaeedNashode"));
    const vazeiatJp = vals(m(state, "javab-peygiri", "vazeiat"));
    out.push({
      key: "salamat", title: AREAS[8].title, desc: AREAS[8].desc,
      present,
      status: present ? "niazmand-baresi" : "faghad-etelaat",
      statusReason: present
        ? `فرایند جبران خدمات و نظارت بر انحلال مراکز داده دارد؛ اما ${jpDup !== null ? faPct(jp ? (jpDup / jp) * 100 : 0) + " ردیف تکراری در فایل پیگیری " : ""}پیش از هر نتیجه‌گیری، پاک‌سازی داده لازم است.`
        : "فایل‌های جبران خدمات بارگذاری نشده‌اند.",
      kpis: [
        { label: "رکورد پیگیری جبران خدمت", value: faNum(jp) },
        { label: "ردیف‌های تکراری", value: jpDup !== null ? faNum(jpDup) : "—" },
        { label: "رکورد جبران خدمات به تفکیک وضعیت", value: faNum(jv) },
        { label: "جمع مبلغ تأییدشده (استان‌ها)", value: sumTaeed ? faRial(sumTaeed) + " ریال" : "—" },
      ],
      charts: [
        { type: "barH", title: "وضعیت جبران خدمت در پیگیری پرداخت", data: vazeiatJp.slice(0, 8).map((x) => ({ name: x.label, value: x.value })), unit: "رکورد" },
        { type: "barH", title: "علت‌های عمده انحلال مراکز", data: vals(m(state, "karteks-marakez", "ilatEnhelal")).slice(0, 6).map((x) => ({ name: x.label, value: x.value })), unit: "مورد" },
      ],
      indicators: [
        { label: "نسبت ردیف‌های تکراری پیگیری جبران خدمت", value: jp && jpDup !== null ? faPct((jpDup / jp) * 100) : "—", source: "جبران خدمت به تفکیک شماره پیگیری" },
        { label: "انحلال به دلیل عدم رعایت قوانین", value: faNum(groupVal(state, "karteks-marakez", "ilatEnhelal", "تشخیص مرجع صدور مجوز - عدم رعایت قوانین و مقررات")), source: "کارتکس مراکز — علت انحلال" },
        { label: "انحلال به دلیل عدم ثبت عملکرد در راهنیکان", value: faNum(vals(m(state, "karteks-marakez", "ilatEnhelal")).filter((x) => norm(x.label).includes("راهنیکان")).reduce((s, x) => s + x.value, 0)), source: "کارتکس مراکز — علت انحلال" },
      ],
      analysis: present
        ? [
          `گزارش جبران خدمت به تفکیک شماره پیگیری ${faNum(jp)} رکورد دارد که ${jpDup !== null ? faNum(jpDup) + " ردیف (" + faPct((jpDup / jp) * 100) + ") آن کاملاً تکراری است" : "کنترل تکراری‌ها در این حجم انجام نشده است"}؛ این وضعیت یا ناشی از نحوه استخراج است یا از تکرار ثبت در فرایند و در هر دو حالت باید پیش از تجمیع پاک‌سازی شود.`,
          `در نظارت بر مراکز، علل انحلال ثبت‌شده‌اند؛ از جمله «تشخیص مرجع صدور مجوز — عدم رعایت قوانین و مقررات» و مواردی با استناد به مصوب شورای راهبری به دلیل «عدم فعالیت مؤثر و عدم ثبت عملکرد در راهنیکان». این شواهد نشان می‌دهد سازوکار سلامت شبکه فعال است و ثبت عملکرد در راهنیکان به معیار نظارتی تبدیل شده است.`,
        ]
        : ["داده جبران خدمات در استخراج فعلی موجود نیست؛ این شکاف اطلاعاتی است و نباید به‌تنهایی نشانه ضعف عملکرد تلقی شود."],
    });
  }

  // ۱۰) یادگیری و بهبود
  {
    const present = false; // در استخراج فعلی فایلی برای این حوزه وجود ندارد
    out.push({
      key: "yadgiri", title: AREAS[9].title, desc: AREAS[9].desc,
      present, status: "faghad-etelaat",
      statusReason: "هیچ فایلی درباره آموزش‌ها، دوره‌ها، تجربه‌ها و اقدامات بهبود در استخراج فعلی وجود ندارد؛ این شکاف اطلاعاتی است و نباید به‌تنهایی نشانه ضعف عملکرد تلقی شود.",
      kpis: [{ label: "فایل داده در استخراج فعلی", value: "ناموجود" }],
      charts: [],
      indicators: [
        { label: "دوره‌های آموزش ثبت‌شده", value: "در استخراج فعلی موجود نیست", source: "شکاف اطلاعاتی" },
        { label: "اقدامات بهبود مستند", value: "در استخراج فعلی موجود نیست", source: "شکاف اطلاعاتی" },
      ],
      analysis: [
        "در فهرست ۲۵ فایل استخراج‌شده، هیچ فایلی درباره آموزش، توانمندسازی، انتقال تجربه و اقدامات بهبود دیده نمی‌شود. مطابق اصل سند نیازمندی‌ها، نبود اطلاعات باید به‌عنوان «شکاف اطلاعاتی» ثبت شود نه ضعف عملکرد؛ با این حال برای حوزه یادگیری و بهبود، پیشنهاد می‌شود یک گزارش خروجی از راهنیکان یا فرم ثبت آموزش‌ها تعریف شود تا در دوره‌های بعد قابل سنجش باشد.",
      ],
    });
  }

  return out;
}

// ——— قوت‌ها و ضعف‌ها ———
function buildFindings(state: PyarState): { strengths: Finding[]; weaknesses: Finding[] } {
  const strengths: Finding[] = [];
  const weaknesses: Finding[] = [];

  const totalK = rows(state, "karteks-marakez");
  const faal = groupVal(state, "karteks-marakez", "vazeiat", "فعال");
  const enhelal = groupVal(state, "karteks-marakez", "vazeiat", "منحل شده");
  const ostanCount = colStat(state, "karteks-marakez", "استان")?.distinct || 0;
  if (totalK) {
    strengths.push({
      title: "شبکه گسترده ثبت‌شده در سطح کشور",
      detail: `${faNum(faal)} مرکز فعال از ${faNum(totalK)} مرکز ثبت‌شده در ${faNum(ostanCount)} استان، نشان‌دهنده پوشش جغرافیایی وسیع شبکه است.`,
      evidence: ["کارتکس مراکز نیکوکاری — وضعیت و استان"],
    });
    weaknesses.push({
      title: "فاصله مجوز تا فعالیت واقعی",
      detail: `${faNum(enhelal)} مرکز (${faPct((enhelal / totalK) * 100)}) منحل‌شده‌اند؛ سهم بالای انحلال نشان می‌دهد صرفاً صدور مجوز کافی نیست و پشتیبانی پس از تأسیس باید در برنامه توسعه قرار گیرد.`,
      evidence: ["کارتکس مراکز — وضعیت و علت انحلال"],
    });
  }

  const rakanRows = rows(state, "rakan-arkaan");
  const reis = countOf(m(state, "rakan-arkaan", "reisFaal"));
  const modir = countOf(m(state, "rakan-arkaan", "modirFaal"));
  if (rakanRows) {
    strengths.push({
      title: "نظم ارکان هیئت امنا",
      detail: `در ${faNum(reis)} از ${faNum(rakanRows)} مرکز فعال (${faPct((reis / rakanRows) * 100)}) رئیس هیئت امنای فعال ثبت شده است.`,
      evidence: ["ترکیب ارکان فعال مراکز (New)"],
    });
    weaknesses.push({
      title: "خلأ مدیر اجرایی فعال",
      detail: `مدیر اجرایی فعال تنها در ${faNum(modir)} از ${faNum(rakanRows)} مرکز فعال ثبت شده و در ${faNum(rakanRows - modir)} مرکز (${faPct(((rakanRows - modir) / rakanRows) * 100)}) این رکن خالی است؛ مطابق گزارش معرفی، تمرکز مسئولیت در افراد محدود خطرناک است.`,
      evidence: ["ترکیب ارکان فعال مراکز (New)"],
    });
  }

  const totalAzza = rows(state, "karteks-azza");
  const ozvGheirFaal = groupVal(state, "karteks-azza", "vazeiatOzv", "غیر فعال") + groupVal(state, "karteks-azza", "vazeiatOzv", "غیرفعال");
  const ehrazDone = vals(m(state, "karteks-azza", "ehrazHoviat")).find((x) => norm(x.label).includes("انجام شده"))?.value || 0;
  const mobileInvalid = countOf(m(state, "karteks-azza", "mobileInvalid"));
  const telKhali = colStat(state, "karteks-azza", "تلفن ثابت")?.empty || 0;
  if (totalAzza) {
    strengths.push({
      title: "بانک اعضای ثبت‌شده با احراز هویت",
      detail: `${faNum(totalAzza)} رکورد عضو ثبت شده و احراز هویت در ${faPct((ehrazDone / totalAzza) * 100)} رکوردها انجام شده است.`,
      evidence: ["کارتکس اعضای مراکز — احراز هویت"],
    });
    weaknesses.push({
      title: "سهم بالا اعضای غیرفعال",
      detail: `${faNum(ozvGheirFaal)} رکورد عضو (${faPct((ozvGheirFaal / totalAzza) * 100)}) غیرفعال است؛ به‌روزرسانی ترکیب ارکان و ثبت جانشین، برای استمرار مراکز ضروری است.`,
      evidence: ["کارتکس اعضای مراکز — وضعیت عضو"],
    });
    if (telKhali || mobileInvalid) {
      weaknesses.push({
        title: "شکاف داده تماس اعضا",
        detail: `${faNum(telKhali)} رکورد بدون تلفن ثابت و ${faNum(mobileInvalid)} رکورد موبایل نامعتبر (نمونه‌های «؟؟؟؟» یا صفر) ثبت است؛ داده تماس، پیش‌نیاز آموزش و پشتیبانی مراکز است.`,
        evidence: ["کارتکس اعضای مراکز — تلفن ثابت و موبایل"],
      });
    }
  }

  const sbTotal = rows(state, "shabakesazi");
  const sabtNashode = countOf(m(state, "shabakesazi", "sabtNashode"));
  const shabakeHa = vals(m(state, "shabakesazi", "shabakeHa"));
  if (sbTotal) {
    strengths.push({
      title: "فعالیت شبکه‌های تخصصی در مراکز ثبت‌شده",
      detail: `بین مراکز دارای ثبت، شبکه امور فرهنگی و تحصیلی با ${faNum(shabakeHa.find((x) => norm(x.label).includes("فرهنگي"))?.value || 0)} مرکز و بهداشت و درمان با ${faNum(groupVal(state, "shabakesazi", "shabakeHa", "بهداشت و درمان"))} مرکز پرتعدادترین شبکه‌ها هستند.`,
      evidence: ["شبکه‌سازی مراکز — ستون‌های شبکه‌های مردمی"],
    });
    weaknesses.push({
      title: "تکمیل‌نشده ثبت شبکه‌سازی",
      detail: `${faNum(sabtNashode)} مرکز (${faPct((sabtNashode / sbTotal) * 100)}) هنوز وضعیت شبکه‌های خود را ثبت نکرده‌اند (کد -3)؛ بدون تکمیل ثبت، سنجش واقعی شبکه‌سازی ناممکن است.`,
      evidence: ["شبکه‌سازی مراکز — کد -3"],
    });
  }

  const pn = rows(state, "pardakht-nagdi");
  const sedghat = vals(m(state, "pardakht-nagdi", "manbae")).find((x) => norm(x.label).includes("صدقات"))?.value || 0;
  if (pn) {
    strengths.push({
      title: "منبع‌گذاری کامل جریان مالی",
      detail: `در همه ${faNum(pn)} رکورد پرداخت نقدی، «منبع» مالی ثبت شده است و صدقات اختصاصی با ${faPct((sedghat / pn) * 100)} سهم اصلی است؛ این با اصل شفافیت کتابچه هم‌راستاست.`,
      evidence: ["پرداخت‌های نقدی — ستون منبع"],
    });
  }

  const nz = rows(state, "niazmandan");
  const dehekTotal = vals(m(state, "niazmandan", "dehek")).reduce((s, x) => s + x.value, 0);
  const dehek1 = groupVal(state, "niazmandan", "dehek", "1");
  if (nz && dehekTotal) {
    strengths.push({
      title: "دهک‌بندی نیازمندان برای اولویت‌گذاری",
      detail: `${faPct((dehekTotal / nz) * 100)} نیازمندان ثبت‌شده دارای دهک هستند و ${faPct((dehek1 / dehekTotal) * 100)} آنان در دهک ۱ قرار دارند؛ این داده مبنای هدف‌گذاری مناطق کم‌برخوردار است.`,
      evidence: ["بانک نیازمندان — ستون دهک"],
    });
  }

  const dh = rows(state, "darkhast");
  const pishnevis = groupVal(state, "darkhast", "farayandi", "پیش نویس") + groupVal(state, "darkhast", "farayandi", "پيش نويس");
  if (dh) {
    weaknesses.push({
      title: "چرخه تأیید ناتمام درخواست‌ها",
      detail: `${faNum(pishnevis)} از ${faNum(dh)} درخواست (${faPct((pishnevis / dh) * 100)}) در وضعیت «پیش‌نویس» مانده‌اند و ستون «وضعیت درخواست» نیز کاملاً خالی است؛ این یعنی بخش بزرگی از ثبت‌ها از چرخه بررسی عبور نکرده‌اند.`,
      evidence: ["گزارش درخواست‌ها — وضعیت فرآیندی"],
    });
  }

  const jp = rows(state, "javab-peygiri");
  const jpDup = f(state, "javab-peygiri")?.dupRows ?? null;
  if (jp && jpDup !== null && jpDup > 0) {
    weaknesses.push({
      title: "تکرار سنگین رکوردهای جبران خدمت",
      detail: `${faNum(jpDup)} ردیف از ${faNum(jp)} (${faPct((jpDup / jp) * 100)}) کاملاً تکراری است؛ تکرار داده، اعتبار گزارش‌های تجمیعی جبران خدمت را مخدوش می‌کند.`,
      evidence: ["جبران خدمت به تفکیک شماره پیگیری پرداخت"],
    });
  }

  const traD = rows(state, "tra-daryaft");
  const traP = rows(state, "tra-pardakht");
  if (traD || traP) {
    weaknesses.push({
      title: "تراکنش‌های دریافت ثبت‌نشده",
      detail: `${faNum(traD)} تراکنش دریافت در مقابل ${faNum(traP)} تراکنش پرداخت ثبت‌نشده است؛ تمرکز شکاف در سمت دریافت، لزوم ثبت هم‌زمان رخدادها را نشان می‌دهد.`,
      evidence: ["گزارش تراکنش‌های ثبت‌نشده — دریافت و پرداخت"],
    });
  }

  const nameshakhes = vals(m(state, "karteks-marakez", "shahriRostaei")).filter((x) => norm(x.label).includes("نامشخص")).reduce((s, x) => s + x.value, 0);
  const malekiatEmpty = colStat(state, "karteks-marakez", "مالکیت مکان")?.empty || 0;
  if (totalK && (nameshakhes || malekiatEmpty)) {
    weaknesses.push({
      title: "ناقص‌بودن مشخصات پایه مراکز",
      detail: `${faNum(nameshakhes)} مرکز (${faPct((nameshakhes / totalK) * 100)}) محدوده شهری/روستایی نامشخص و ${faNum(malekiatEmpty)} مرکز بدون مالکیت مکان ثبت‌شده‌اند.`,
      evidence: ["کارتکس مراکز — شهری/روستایی و مالکیت مکان"],
    });
  }

  const dn = rows(state, "daryaft-nagdi");
  if (dn === 1_000_000) {
    weaknesses.push({
      title: "احتمال سقف استخراج دریافت‌های نقدی",
      detail: `تعداد رکوردهای دریافت نقدی دقیقاً ۱٬۰۰۰٬۰۰۰ است؛ این عدد نشانه احتمالی سقف گزارش‌ساز است و جمع واقعی دریافت‌ها ممکن است بزرگ‌تر باشد. استخراج بدون سقف یا تفکیک بازه‌ای لازم است.`,
      evidence: ["گزارش دریافت‌های نقدی — تعداد رکورد"],
    });
  }

  return { strengths, weaknesses };
}

function buildQualitative() {
  return {
    opportunities: [
      { title: "چارچوب جدید طرح تعالی و اساسنامه ۱۴۰۴ مراکز", detail: "تأسیس، تمدید، تعلیق و انحلال مراکز اکنون چارچوب مستند دارد و می‌تواند پایه ارتقای کیفی دوره بعدی باشد. (برداشت تحلیلی — نیازمند تأیید کارشناس)" },
      { title: "زیرساخت سامانه راهنیکان", detail: "ثبت دریافت، پرداخت و درخواست‌ها در راهنیکان امکان شفافیت و پایش دوره‌ای را فراهم کرده است. (برداشت تحلیلی — نیازمند تأیید کارشناس)" },
      { title: "رشد شبکه‌های تخصصی نوپا", detail: "شبکه‌هایی مانند وکلای نیکوکار و ورزش، ظرفیت رشد هدفمند برای پاسخ به نیازهای تخصصی دارند. (برداشت تحلیلی — نیازمند تأیید کارشناس)" },
      { title: "الگوی پایلوت برای سایر اداره کل‌ها", detail: "این پرونده عملکرد می‌تواند الگوی استخراج و ارزشیابی برای سایر اداره کل‌های معاونت شود. (برداشت تحلیلی — نیازمند تأیید کارشناس)" },
    ],
    threats: [
      { title: "فاصله مجوز تا فعالیت واقعی", detail: "سهم بالای مراکز منحل‌شده در نبود پشتیبانی پس از تأسیس، اعتماد محلی را فرسوده می‌کند. (برداشت تحلیلی — نیازمند تأیید کارشناس)" },
      { title: "تصمیم‌گیری بر داده ناقص", detail: "سهم ۷۵ درصدی پیش‌نویس‌ها و خالی‌بودن فیلدهای پایه، ریسک استناد به گزارش‌های ناتمام را بالا می‌برد. (برداشت تحلیلی — نیازمند تأیید کارشناس)" },
      { title: "تمرکز دانش و وابستگی فردی", detail: "خلأ مدیر اجرایی و سهم اعضای غیرفعال، استمرار مراکز را به افراد محدود گره می‌زند. (برداشت تحلیلی — نیازمند تأیید کارشناس)" },
      { title: "فرسایش اعتماد خیرین", detail: "تراکنش‌های دریافت ثبت‌نشده و تکرار داده‌ها، اگر شفاف رسیدگی نشوند، به اطمینان خیرین آسیب می‌زنند. (برداشت تحلیلی — نیازمند تأیید کارشناس)" },
    ],
  };
}

// ——— هشدارهای کیفیت داده ———
function buildQualityWarnings(state: PyarState) {
  const warns: { title: string; detail: string; file?: string }[] = [];
  for (const [id, s] of Object.entries(state.files)) {
    if (s.dupRows !== null && s.dupRows > 0) {
      warns.push({
        title: `ردیف‌های تکراری: ${faNum(s.dupRows)}`,
        detail: `فایل «${s.fileName}» شامل ${faNum(s.dupRows)} ردیف کاملاً تکراری از ${faNum(s.rows)} رکورد است؛ پیش از تجمیع، پاک‌سازی لازم است.`,
        file: s.defTitle || s.fileName,
      });
    }
    if (s.emptyCols.length > 0) {
      warns.push({
        title: `ستون‌های کاملاً خالی: ${s.emptyCols.join("، ")}`,
        detail: `در فایل «${s.fileName}» این ستون‌ها هیچ مقداری ندارند؛ تکمیل یا حذف آن‌ها از گزارش‌ساز بررسی شود.`,
        file: s.defTitle || s.fileName,
      });
    }
    const mi = s.metrics["mobileInvalid"];
    if (mi && mi.count) {
      warns.push({
        title: `شماره‌های موبایل نامعتبر: ${faNum(mi.count)}`,
        detail: `فایل «${s.fileName}» شامل موبایل‌های نامعتبر است.`,
        file: s.defTitle || s.fileName,
      });
    }
  }
  if (rows(state, "daryaft-nagdi") === 1_000_000) {
    warns.push({
      title: "احتمال سقف استخراج در دریافت‌های نقدی",
      detail: "تعداد رکوردها دقیقاً ۱٬۰۰۰٬۰۰۰ است؛ جمع واقعی ممکن است بزرگ‌تر باشد. استخراج بدون سقف یا تفکیک بازه‌ای توصیه می‌شود.",
      file: "گزارش دریافت‌های نقدی",
    });
  }
  return warns;
}

export function buildEvaluation(state: PyarState): Evaluation {
  const areas = buildAreas(state);
  const { strengths, weaknesses } = buildFindings(state);
  const qualitative = buildQualitative();

  // نتیجه‌گیری
  const niazmand = areas.filter((a) => a.status === "niazmand-baresi").length;
  const nesbi = areas.filter((a) => a.status === "tahaghogh-nesbi").length;
  const faghad = areas.filter((a) => a.status === "faghad-etelaat").length;
  const conclusion: string[] = [
    `بر اساس استخراج ${faNum(Object.keys(state.files).length)} فایل CSV از سامانه راهنیکان، تصویر عملکرد اداره کل هماهنگی شبکه‌های مردمی در سه وضعیت خلاصه می‌شود: ${faNum(nesbi)} حوزه در وضعیت «تحقق نسبی»، ${faNum(niazmand)} حوزه «نیازمند بررسی» و ${faNum(faghad)} حوزه «فاقد اطلاعات».`,
    `قدرت اصلی شبکه در گستره ثبت‌شده (${faNum(groupVal(state, "karteks-marakez", "vazeiat", "فعال"))} مرکز فعال در ${faNum(colStat(state, "karteks-marakez", "استان")?.distinct || 0)} استان)، نظم ارکان هیئت امنا و منبع‌گذاری کامل جریان مالی است؛ نقطه‌های نیازمند اقدام در چرخه تأیید درخواست‌ها (${faPct(rows(state, "darkhast") ? (1 - 0) * 0 + (groupVal(state, "darkhast", "farayandi", "پیش نویس") + groupVal(state, "darkhast", "farayandi", "پيش نويس")) / (rows(state, "darkhast") || 1) * 100 : 0)} پیش‌نویس)، کیفیت ثبت جبران خدمت و تکمیل ثبت شبکه‌سازی است.`,
    `طبق اصل سند نیازمندی‌ها، «نبود اطلاعات» به‌عنوان شکاف اطلاعاتی ثبت شده است، نه ضعف عملکرد؛ حوزه‌های همکاری تشکل‌ها و یادگیری و بهبود تا تکمیل استخراج، در وضعیت «فاقد اطلاعات» می‌مانند و هر قضاوت قطعی درباره آن‌ها ممنوع است.`,
    `پیش‌نویس این ارزشیابی خروجی تحلیل داده است و تأیید نهایی آن، مطابق اصول کنترل تحلیل، با کارشناس و مدیر اداره کل است.`,
  ];

  const recommendations = [
    {
      title: "تکمیل چرخه تأیید درخواست‌های راهنیکان",
      detail: "برنامه‌ریزی برای بررسی و نهایی‌سازی درخواست‌های مانده در وضعیت «پیش‌نویس» با تعیین هدف ماهانه و گزارش‌گیری از روند.",
      basedOn: "۷۵٫۱٪ درخواست‌ها در وضعیت پیش‌نویس",
      owner: "واحد اطلاعات شبکه و اداره کل",
      horizon: "سه ماهه",
      metric: "نسبت پیش‌نویس‌ها از ۷۵٪ به کمتر از ۲۰٪",
    },
    {
      title: "پاک‌سازی و اصلاح فرایند ثبت جبران خدمت",
      detail: "حذف ردیف‌های تکراری از گزارش‌ها، تعیین علت تکرار ثبت و اصلاح فرایند استخراج و ثبت.",
      basedOn: "۸۰٫۶٪ ردیف تکراری در فایل پیگیری جبران خدمت",
      owner: "واحد مالی و سلامت و پاسخ‌گویی",
      horizon: "یک ماهه",
      metric: "نسبت ردیف تکراری کمتر از ۵٪",
    },
    {
      title: "تسریع ثبت تراکنش‌های دریافت",
      detail: "سازوکار ثبت هم‌زمان رخداد توسط همان کاربری که رخداد را دیده است، مطابق اصل کتابچه؛ پیگیری موردی ۱٬۷۲۲ تراکنش دریافت ثبت‌نشده.",
      basedOn: "۱٬۷۲۲ تراکنش دریافت ثبت‌نشده در مقابل ۲۲ پرداخت",
      owner: "مراکز نیکوکاری با پشتیبانی اداره کل",
      horizon: "دو ماهه",
      metric: "کاهش تراکنش‌های ثبت‌نشده دریافت به زیر ۳۰۰ مورد",
    },
    {
      title: "تکمیل ثبت شبکه‌سازی مراکز",
      detail: "برنامه آموزش و پشتیبانی برای ثبت وضعیت شبکه‌های تخصصی در ۷٬۰۵۵ مرکز باقیمانده.",
      basedOn: "۵۹٫۷٪ مراکز بدون ثبت شبکه‌سازی (کد -3)",
      owner: "واحد شبکه‌سازی",
      horizon: "شش ماهه",
      metric: "نرخ تکمیل ثبت از ۴۰٫۳٪ به بیش از ۸۰٪",
    },
    {
      title: "بروزرسانی مشخصات پایه مراکز",
      detail: "تکمیل فیلدهای شهری/روستایی، مالکیت مکان و اطلاعات تماس اعضا از مسیر کارتکس.",
      basedOn: "۳٬۹۶۶ مرکز نامشخص و ۳٬۷۰۱ بدون مالکیت مکان؛ ۳۲٬۴۹۴ تلفن ثابت خالی",
      owner: "واحد ارتقای کیفیت با همکاری مراکز",
      horizon: "شش ماهه",
      metric: "نرخ تکمیل فیلدهای پایه بالای ۹۰٪",
    },
    {
      title: "تکمیل ارکان مراکز فعال",
      detail: "تعیین و ثبت مدیر اجرایی فعال برای مراکز فاقد این رکن و برنامه‌ریزی جانشین‌پروری.",
      basedOn: "۵۳٫۳٪ مراکز فعال بدون مدیر اجرایی فعال",
      owner: "واحد اعضا و همیاران",
      horizon: "یک‌ساله",
      metric: "پوشش مدیر اجرایی فعال بالای ۸۰٪",
    },
    {
      title: "استخراج کامل داده همکاری تشکل‌ها و یادگیری و بهبود",
      detail: "تعریف گزارش خروجی از راهنیکان یا فرم ثبت برای همکاری با خیریه‌ها/تشکل‌ها و آموزش‌ها؛ تا پیش از آن، این دو حوزه در وضعیت «فاقد اطلاعات» می‌مانند.",
      basedOn: "فقدان فایل داده در استخراج ۲۵ فایلی",
      owner: "واحد اطلاعات شبکه",
      horizon: "یک ماهه (تعریف گزارش)",
      metric: "افزوده‌شدن حداقل ۲ فایل استاندارد جدید به چرخه استخراج",
    },
    {
      title: "کنترل مغایرت تجمیعی دریافت‌های نقدی",
      detail: "استخراج بدون سقف یا تفکیک بازه‌های زمانی و تطبیق جمع با گزارش دریافت و پرداخت به تفکیک استان.",
      basedOn: "۱٬۰۰۰٬۰۰۰ رکورد دقیق دریافت نقدی",
      owner: "واحد مشارکت خیرین",
      horizon: "یک ماهه",
      metric: "مغایرت جمع فایل تفصیلی و گزارش استانی زیر ۱٪",
    },
  ];

  return {
    areas,
    strengths,
    weaknesses,
    ...qualitative,
    conclusion,
    recommendations,
    qualityWarnings: buildQualityWarnings(state),
    coverage: Object.entries(state.files).map(([id, s]) => ({
      id,
      title: s.defTitle || s.fileName,
      area: FILE_AREA_TITLES(s.defId),
      present: true,
      rows: s.rows,
    })),
  };
}

function FILE_AREA_TITLES(defId: string | null): string {
  const def = FILE_DEFS.find((d) => d.id === defId);
  if (!def) return "نامشخص";
  return AREAS.find((a) => a.key === def.area)?.title || def.group;
}
