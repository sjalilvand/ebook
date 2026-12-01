// رجیستری ۲۵ فایل CSV استخراج‌شده از سامانه راهنیکان — تعریف نوع فایل، ستون‌ها و متریک‌ها
import { norm } from "./normalize";

export type AreaKey =
  | "tolid" | "keyfiat" | "azza" | "tashakkol" | "shabake"
  | "kheyren" | "khedmat" | "etelaat" | "salamat" | "yadgiri";

export interface AreaDef {
  key: AreaKey;
  title: string;
  desc: string;
}

export const AREAS: AreaDef[] = [
  { key: "tolid", title: "توسعه مراکز (توسعه کمی)", desc: "شناخت مناطق نیازمند، تأسیس، تمدید و وضعیت مراکز نیکوکاری" },
  { key: "keyfiat", title: "ارتقای کیفیت", desc: "نوع فعالیت مراکز، تخصص‌ها، مالکیت مکان و ویژگی‌های ساختاری" },
  { key: "azza", title: "اعضا و همیاران", desc: "سرمایه انسانی شبکه؛ ارکان مراکز، اعضا و همیاران" },
  { key: "tashakkol", title: "همکاری تشکل‌ها", desc: "تعامل با خیریه‌ها، مؤسسات و نیکوکاران حقوقی" },
  { key: "shabake", title: "شبکه‌سازی تخصصی و محلی", desc: "عضویت مراکز در شبکه‌های مردم‌محور تخصصی" },
  { key: "kheyren", title: "مشارکت خیرین", desc: "دریافت‌های نقدی و غیرنقدی، منابع مالی و جریان کمک‌های مردم" },
  { key: "khedmat", title: "هماهنگی خدمت", desc: "پیوند نیاز بررسی‌شده با ظرفیت؛ پرداخت‌ها، نیازمندان و اطعام" },
  { key: "etelaat", title: "اطلاعات شبکه", desc: "کیفیت ثبت اطلاعات، درخواست‌ها و تراکنش‌های ثبت‌نشده" },
  { key: "salamat", title: "سلامت و پاسخ‌گویی", desc: "جبران خدمات، وضعیت تأییدها و نظارت بر مراکز" },
  { key: "yadgiri", title: "یادگیری و بهبود", desc: "انتقال تجربه، آموزش و حمایت از اصلاح فعالیت‌ها" },
];

export type MetricSpec =
  | { kind: "group"; key: string; col: string; top?: number }
  | { kind: "sum"; key: string; col: string; groupBy?: string; top?: number }
  | { kind: "yesNo"; key: string; cols: string[] }
  | { kind: "yearHist"; key: string; col: string; byMonth?: boolean }
  | { kind: "countWhere"; key: string; col: string; eq?: string; validMobile?: boolean }
  | { kind: "numStats"; key: string; col: string };

export interface FileDef {
  id: string;
  title: string;
  group: string;
  area: AreaKey;
  match: string[];          // الگوهای نام فایل (نرمال‌شده)؛ تطبیق دقیق stem یا شامل
  cols: string[];           // ستون‌های شاخص برای تشخیص و کنترل کیفیت
  metrics: MetricSpec[];
  note?: string;
}

// ——— تعریف شبکه‌های تخصصی (فایل شبکه‌سازی) ———
export const SHABAKE_COLS = [
  "شبکه مردمي امر ازدواج", "شبکه مردمي زيارت", "شبکه مردمي وام قرض‌الحسنه",
  "شبکه مردمي امور فرهنگي و تحصيلي", "شبکه مردمي تأمين لوازم ضروري زندگي",
  "شبکه مردمي تأمين مسکن", "شبکه مردمي اشتغال و توانمندسازي",
  "شبکه مردمي ورزش و اوقات فراغت", "شبکه مردمي وکلاي نيکوکار", "بهداشت و درمان",
];

export const FILE_DEFS: FileDef[] = [
  {
    id: "karteks-marakez", title: "کارتکس مراکز نیکوکاری و توانمندسازی", group: "پرونده مراکز", area: "tolid",
    match: ["کارتکس مراکز نیکوکاری"],
    cols: ["استان", "اداره", "مرکز نيکوکاري و توانمندسازي", "نوع فعاليت", "تخصص", "گستره فعاليت",
      "شهري/روستايي", "مالکيت مکان", "شماره مجوز", "وضعيت", "خانه امداد", "تعداد روز تعليق",
      "علت انحلال", "تاريخ انحلال", "تاريخ صدور", "تاريخ تمديد", "تاريخ اعتبار", "کد مرکز نيکوکاري و توانمندسازي"],
    metrics: [
      { kind: "group", key: "vazeiat", col: "وضعيت" },
      { kind: "group", key: "ostan", col: "استان", top: 12 },
      { kind: "group", key: "noeFaaliat", col: "نوع فعاليت" },
      { kind: "group", key: "takhasos", col: "تخصص" },
      { kind: "group", key: "gostare", col: "گستره فعاليت" },
      { kind: "group", key: "shahriRostaei", col: "شهري/روستايي" },
      { kind: "group", key: "malekiat", col: "مالکيت مکان", top: 8 },
      { kind: "group", key: "ilatEnhelal", col: "علت انحلال", top: 8 },
      { kind: "group", key: "khaneEmdad", col: "خانه امداد" },
      { kind: "yearHist", key: "sodoor", col: "تاريخ صدور" },
      { kind: "yearHist", key: "tamdid", col: "تاريخ تمديد" },
      { kind: "yearHist", key: "etebar", col: "تاريخ اعتبار" },
    ],
  },
  {
    id: "karteks-azza", title: "کارتکس اعضای مراکز نیکوکاری", group: "پرونده مراکز", area: "azza",
    match: ["کارتکس اعضای مراکز نیکوکاری"],
    cols: ["استان", "اداره", "نام مرکز نيکوکاري و توانمندسازي", "وضعيت مرکز نيکوکاري و توانمندسازي",
      "وضعيت عضو", "شماره مجوز", "کد ملي", "مسئوليت", "شماره موبايل", "جنسيت", "سن",
      "آخرين مقطع تحصيلي", "شغل", "احراز هويت", "در قيد حيات"],
    metrics: [
      { kind: "group", key: "masooliat", col: "مسئوليت" },
      { kind: "group", key: "vazeiatOzv", col: "وضعيت عضو" },
      { kind: "group", key: "vazeiatMarkaz", col: "وضعيت مرکز نيکوکاري و توانمندسازي" },
      { kind: "group", key: "ostan", col: "استان", top: 12 },
      { kind: "group", key: "tahsilat", col: "آخرين مقطع تحصيلي" },
      { kind: "group", key: "shoghl", col: "شغل", top: 8 },
      { kind: "group", key: "jensiat", col: "جنسيت" },
      { kind: "group", key: "ehrazHoviat", col: "احراز هويت" },
      { kind: "group", key: "gheytHayat", col: "در قيد حيات" },
      { kind: "countWhere", key: "mobileInvalid", col: "شماره موبايل", validMobile: true },
    ],
  },
  {
    id: "rakan-arkaan", title: "ترکیب ارکان فعال مراکز (New)", group: "پرونده مراکز", area: "azza",
    match: ["new"],
    cols: ["استان", "اداره", "مرکز نيکوکاري و توانمندسازي", "شماره مجوز", "وضعيت مرکز نيکوکاري و توانمندسازي",
      "رئيس هيات امنا فعال", "نايب رئيس فعال", "مدير اجرايي فعال", "مسئول مالي فعال", "عضو فعال",
      "بازرس فعال", "مجموع اعضاي فعال", "مجموع اعضاي غير فعال"],
    metrics: [
      { kind: "group", key: "ostan", col: "استان", top: 12 },
      { kind: "sum", key: "sumOzvFaal", col: "مجموع اعضاي فعال" },
      { kind: "sum", key: "sumOzvGheirFaal", col: "مجموع اعضاي غير فعال" },
      { kind: "countWhere", key: "reisFaal", col: "رئيس هيات امنا فعال", eq: "1" },
      { kind: "countWhere", key: "naebFaal", col: "نايب رئيس فعال", eq: "1" },
      { kind: "countWhere", key: "modirFaal", col: "مدير اجرايي فعال", eq: "1" },
      { kind: "countWhere", key: "maliFaal", col: "مسئول مالي فعال", eq: "1" },
      { kind: "countWhere", key: "bazrasFaal", col: "بازرس فعال", eq: "1" },
    ],
    note: "ردیف‌ها برابر مراکز فعال هستند.",
  },
  {
    id: "hamyaran", title: "گزارش همیاران مراکز", group: "سرمایه انسانی", area: "azza",
    match: ["nk_hamyaranreport"],
    cols: ["کدملي", "شماره موبايل", "نام", "نام خانوادگي", "تاريخ تولد", "جنسيت",
      "استان", "شهرستان", "نام مرکز", "شناسه مرکز", "وضعيت"],
    metrics: [
      { kind: "group", key: "ostan", col: "استان", top: 12 },
      { kind: "group", key: "jensiat", col: "جنسيت" },
      { kind: "group", key: "vazeiat", col: "وضعيت" },
    ],
    note: "مطابق کتابچه، تعریف رسمی «همیار» باید مطابق دستورالعمل مربوط تفسیر شود.",
  },
  {
    id: "niazmandan", title: "بانک نیازمندان", group: "خدمت‌رسانی", area: "khedmat",
    match: ["nk_niazmandanrep"],
    cols: ["استان", "اداره", "نام مرکز نيکوکاري و توانمندسازي", "شماره مجوز مرکز نيکوکاري و توانمندسازي",
      "کد ملي", "نام", "نام خانوادگي", "گروه نيازمندي", "موبايل", "وضعيت حيات", "جنسيت", "سن", "دهک", "نوع نيازمند"],
    metrics: [
      { kind: "group", key: "noeNiazmand", col: "نوع نيازمند" },
      { kind: "group", key: "dehek", col: "دهک" },
      { kind: "group", key: "jensiat", col: "جنسيت" },
      { kind: "group", key: "hayat", col: "وضعيت حيات" },
      { kind: "group", key: "goroohNiazmandi", col: "گروه نيازمندي", top: 8 },
      { kind: "group", key: "ostan", col: "استان", top: 12 },
      { kind: "numStats", key: "sen", col: "سن" },
    ],
    note: "ستون «شرح» در فایل استخراج کاملاً خالی است.",
  },
  {
    id: "darkhast", title: "گزارش درخواست‌های سامانه", group: "کیفیت ثبت", area: "etelaat",
    match: ["report"],
    cols: ["شماره پيگيري", "نام مرکز نيکوکاري و توانمندسازي", "شهرستان", "استان", "نوع درخواست",
      "کدملي", "ايجادکننده", "تاريخ ايجاد", "وضعيت درخواست", "وضعيت فرآيندي"],
    metrics: [
      { kind: "group", key: "noeDarkhast", col: "نوع درخواست", top: 10 },
      { kind: "group", key: "farayandi", col: "وضعيت فرآيندي", top: 10 },
      { kind: "group", key: "ostan", col: "استان", top: 12 },
      { kind: "yearHist", key: "ijad", col: "تاريخ ايجاد", byMonth: true },
    ],
    note: "ستون «وضعیت درخواست» در استخراج فعلی کاملاً خالی است.",
  },
  {
    id: "pak", title: "تعریف بسته‌های حمایتی (پک)", group: "خدمت‌رسانی", area: "tashakkol",
    match: ["تعریف پک"],
    cols: ["نوع پک", "فعاليت", "منبع مالي", "اقلام"],
    metrics: [
      { kind: "group", key: "noePak", col: "نوع پک" },
      { kind: "group", key: "faaliat", col: "فعاليت" },
      { kind: "group", key: "manbae", col: "منبع مالي" },
    ],
  },
  {
    id: "javab-ostan", title: "جبران خدمات به تفکیک استان", group: "جبران خدمات", area: "salamat",
    match: ["جبران خدمات به تفکیک استان"],
    cols: ["استان", "سال", "ماه", "تعداد مرکز نيکوکاري و توانمندسازي تاييد شده",
      "تعداد مرکز نيکوکاري و توانمندسازي تاييد نشده", "تعداد مرکز نيکوکاري و توانمندسازي در دست بررسي",
      "جمع مبالغ تاييد شده", "جمع مبالغ تاييد نشده"],
    metrics: [
      { kind: "sum", key: "sumTaeed", col: "جمع مبالغ تاييد شده", groupBy: "استان" },
      { kind: "sum", key: "sumTaeedNashode", col: "جمع مبالغ تاييد نشده", groupBy: "استان" },
      { kind: "sum", key: "cntTaeed", col: "تعداد مرکز نيکوکاري و توانمندسازي تاييد شده" },
      { kind: "sum", key: "cntTaeedNashode", col: "تعداد مرکز نيکوکاري و توانمندسازي تاييد نشده" },
      { kind: "sum", key: "cntDarHal", col: "تعداد مرکز نيکوکاري و توانمندسازي در دست بررسي" },
    ],
  },
  {
    id: "shabakesazi", title: "شبکه‌سازی مراکز نیکوکاری و توانمندسازی", group: "شبکه‌سازی", area: "shabake",
    match: ["شبکه سازی مرکز نیکوکاری"],
    cols: ["استان", "شهر ستان", "مرکز", "شماره مجوز", "آخرين تغيير دهنده", "تاريخ آخرين تغيير", ...SHABAKE_COLS],
    metrics: [
      { kind: "yesNo", key: "shabakeHa", cols: SHABAKE_COLS },
      { kind: "group", key: "ostan", col: "استان", top: 12 },
      { kind: "countWhere", key: "sabtNashode", col: "شبکه مردمي امر ازدواج", eq: "-3" },
      { kind: "countWhere", key: "taghirDahande", col: "آخرين تغيير دهنده" },
      { kind: "yearHist", key: "taghirat", col: "تاريخ آخرين تغيير" },
    ],
    note: "کد «-3» به معنای ثبت‌نشده بودن وضعیت شبکه در راهنیکان است.",
  },
  {
    id: "javab-marakez", title: "جبران خدمات به تفکیک مرکز", group: "جبران خدمات", area: "salamat",
    match: ["گزارش جبران خدمات به تفکیک مرکز"],
    cols: ["کد استان", "اداره", "نام مرکز نيکوکاري و توانمندسازي", "سال", "ماه",
      "وضعيت جبران خدمت", "مبلغ جبران خدمت", "شماره حساب تنخواه", "کد درخواست"],
    metrics: [
      { kind: "group", key: "vazeiat", col: "وضعيت جبران خدمت" },
      { kind: "sum", key: "sumMablagh", col: "مبلغ جبران خدمت" },
    ],
  },
  {
    id: "javab-vazeat", title: "جبران خدمات به تفکیک وضعیت", group: "جبران خدمات", area: "salamat",
    match: ["گزارش جبران خدمات به تفکیک وضعیت"],
    cols: ["استان", "نام اداره", "سال", "ماه", "تعداد  مرکز نيکوکاري و توانمندسازي تاييد شده",
      "تعداد  مرکز نيکوکاري و توانمندسازي تاييد نشده", "تعداد  مرکز نيکوکاري و توانمندسازي در دست بررسي",
      "جمع مبالغ تاييد شده", "جمع مبالغ تاييد نشده"],
    metrics: [
      { kind: "group", key: "sal", col: "سال" },
      { kind: "sum", key: "sumTaeed", col: "جمع مبالغ تاييد شده" },
      { kind: "sum", key: "sumTaeedNashode", col: "جمع مبالغ تاييد نشده" },
    ],
  },
  {
    id: "javab-peygiri", title: "جبران خدمت به تفکیک شماره پیگیری پرداخت", group: "جبران خدمات", area: "salamat",
    match: ["گزارش جبران خدمت به تفکیک شماره پیگیری"],
    cols: ["اداره", "استان", "شماره مجوز", "ضريب جبران خدمت", "وضعيت جبران خدمت",
      "جبران خدمت", "مبلغ جبران خدمت", "نوع درخواست", "کد رهگيري"],
    metrics: [
      { kind: "group", key: "vazeiat", col: "وضعيت جبران خدمت" },
      { kind: "group", key: "noeDarkhast", col: "نوع درخواست", top: 8 },
      { kind: "sum", key: "sumMablagh", col: "مبلغ جبران خدمت" },
    ],
    note: "این فایل در استخراج فعلی دارای ردیف‌های تکراری فراوان است.",
  },
  {
    id: "daryaft-ghirnagdi", title: "گزارش دریافت‌های غیرنقدی", group: "جریان مالی", area: "kheyren",
    match: ["گزارش دریافت های غیر نقدی"],
    cols: ["گروه فعايت", "کد رهگيري", "استان", "اداره", "مرکز", "شماره مجوز", "کالا",
      "مبلغ", "تعداد", "مبلغ کل", "منبع", "فعاليت دريافت", "کد ملي", "نام", "نام خانوادگي"],
    metrics: [
      { kind: "sum", key: "sumMablaghKol", col: "مبلغ کل" },
      { kind: "sum", key: "sumTedad", col: "تعداد" },
      { kind: "group", key: "manbae", col: "منبع", top: 8 },
      { kind: "group", key: "faaliat", col: "فعاليت دريافت", top: 10 },
      { kind: "group", key: "kala", col: "کالا", top: 8 },
      { kind: "group", key: "ostan", col: "استان", top: 12 },
    ],
  },
  {
    id: "daryaft-nagdi", title: "گزارش دریافت‌های نقدی", group: "جریان مالی", area: "kheyren",
    match: ["گزارش دریافت های نقدی"],
    cols: ["گروه فعاليت", "کد رهگيري", "استان", "اداره", "مرکز", "شماره مجوز", "مبلغ",
      "منبع", "فعاليت دريافت", "کد ملي", "نام", "نام خانوادگي", "نحوه پرداخت"],
    metrics: [
      { kind: "sum", key: "sumMablagh", col: "مبلغ" },
      { kind: "group", key: "manbae", col: "منبع", top: 10 },
      { kind: "group", key: "faaliat", col: "فعاليت دريافت", top: 10 },
      { kind: "group", key: "nahve", col: "نحوه پرداخت", top: 8 },
      { kind: "group", key: "ostan", col: "استان", top: 12 },
    ],
    note: "تعداد رکوردها در استخراج فعلی دقیقاً ۱٬۰۰۰٬۰۰۰ است؛ احتمال وجود سقف استخراج و مغایرت تجمیع بررسی شود.",
  },
  {
    id: "daryaft-pardakht-ostan", title: "دریافت و پرداخت به تفکیک استان", group: "جریان مالی", area: "kheyren",
    match: ["گزارش دریافت و پرداخت به تفکیک استان"],
    cols: ["استان", "اطعام -غذاي گرم(ريال)", "دريافت نقدي(ريال)", "دريافت غير نقدي(ريال)",
      "خريد کالا(ريال)", "جمع خريد کالا و دريافت غيرنقدي", "پرداخت غيرنقدي (ريال)",
      "پرداخت نقدي (ريال)", "جمع دريافت", "جمع پرداخت", "باقي مانده"],
    metrics: [
      { kind: "sum", key: "etaam", col: "اطعام -غذاي گرم(ريال)", groupBy: "استان" },
      { kind: "sum", key: "daryaftNagdi", col: "دريافت نقدي(ريال)", groupBy: "استان" },
      { kind: "sum", key: "daryaftGheirNagdi", col: "دريافت غير نقدي(ريال)", groupBy: "استان" },
      { kind: "sum", key: "kharidKala", col: "خريد کالا(ريال)", groupBy: "استان" },
      { kind: "sum", key: "pardakhtGheirNagdi", col: "پرداخت غيرنقدي (ريال)", groupBy: "استان" },
      { kind: "sum", key: "pardakhtNagdi", col: "پرداخت نقدي (ريال)", groupBy: "استان" },
      { kind: "sum", key: "jamDaryaft", col: "جمع دريافت", groupBy: "استان" },
      { kind: "sum", key: "jamPardakht", col: "جمع پرداخت", groupBy: "استان" },
      { kind: "sum", key: "baghiMandeh", col: "باقي مانده", groupBy: "استان" },
    ],
  },
  {
    id: "daryaft-pardakht-shahrestan", title: "دریافت و پرداخت به تفکیک شهرستان", group: "جریان مالی", area: "kheyren",
    match: ["گزارش دریافت و پرداخت به تفکیک شهرستان"],
    cols: ["استان", "اداره شهرستان", "اطعام -غذاي گرم(ريال)", "دريافت نقدي(ريال)", "دريافت غير نقدي(ريال)",
      "خريد کالا(ريال)", "پرداخت غيرنقدي  (ريال)", "پرداخت نقدي  (ريال)", "جمع دريافت", "جمع پرداخت", "باقي مانده"],
    metrics: [
      { kind: "sum", key: "jamDaryaft", col: "جمع دريافت", groupBy: "اداره شهرستان", top: 12 },
      { kind: "sum", key: "jamPardakht", col: "جمع پرداخت", groupBy: "اداره شهرستان", top: 12 },
    ],
  },
  {
    id: "daryaft-pardakht-markaz", title: "دریافت و پرداخت به تفکیک مرکز نیکوکاری", group: "جریان مالی", area: "kheyren",
    match: ["گزارش دریافت و پرداخت به تفکیک مرکز"],
    cols: ["استان", "اداره شهرستان", "نام مرکز نيکوکاري", "شناسه مرکز", "اطعام -غذاي گرم(ريال)",
      "دريافت نقدي(ريال)", "دريافت غير نقدي(ريال)", "خريد کالا(ريال)", "پرداخت نقدي  (ريال)",
      "پرداخت غيرنقدي  (ريال)", "جمع دريافت", "جمع پرداخت", "باقي مانده"],
    metrics: [
      { kind: "sum", key: "jamDaryaft", col: "جمع دريافت" },
      { kind: "sum", key: "jamPardakht", col: "جمع پرداخت" },
      { kind: "group", key: "ostan", col: "استان", top: 12 },
    ],
  },
  {
    id: "faaliat-markaz", title: "گزارش به تفکیک فعالیت و مرکز", group: "جریان مالی", area: "kheyren",
    match: ["گزارش به تفکیک فعالیت و مرکز"],
    cols: ["استان", "اداره شهرستان", "نام مرکز نيکوکاري", "نام فعاليت", "شماره مجوز",
      "کالا/نقدي", "نوع نيازمند", "مبلغ کل", "دريافت/پرداخت"],
    metrics: [
      { kind: "sum", key: "sumFaaliat", col: "مبلغ کل", groupBy: "نام فعاليت", top: 12 },
      { kind: "group", key: "noeNiazmand", col: "نوع نيازمند" },
      { kind: "group", key: "kalNagdi", col: "کالا/نقدي" },
      { kind: "group", key: "daryaftPardakht", col: "دريافت/پرداخت" },
    ],
  },
  {
    id: "pardakht-nagdi", title: "گزارش پرداخت‌های نقدی", group: "جریان مالی", area: "khedmat",
    match: ["گزارش پرداخت های نقدی"],
    cols: ["گروه فعاليت", "کد رهگيري", "استان", "اداره", "مرکز", "شماره مجوز", "مبلغ",
      "منبع", "فعاليت دريافت", "فعاليت پرداخت امداد", "فعاليت پرداخت راهنيکان",
      "کد ملي", "نام", "نام خانوادگي", "وضعيت تحت پوشش"],
    metrics: [
      { kind: "sum", key: "sumMablagh", col: "مبلغ" },
      { kind: "group", key: "faaliatEmdad", col: "فعاليت پرداخت امداد", top: 10 },
      { kind: "group", key: "faaliatRahnikan", col: "فعاليت پرداخت راهنيکان", top: 10 },
      { kind: "group", key: "manbae", col: "منبع", top: 10 },
      { kind: "group", key: "goroohFaaliat", col: "گروه فعاليت" },
      { kind: "group", key: "ostan", col: "استان", top: 12 },
    ],
  },
  {
    id: "pardakht-goroohi", title: "گزارش پرداخت‌های گروهی نقدی", group: "جریان مالی", area: "khedmat",
    match: ["گزارش پرداخت های گروهی نقدی"],
    cols: ["کد رهگيري", "استان", "اداره", "مرکز", "شماره مجوز", "مبلغ", "منبع",
      "فعاليت دريافت", "فعاليت پرداخت امداد", "فعاليت پرداخت راهنيکان", "کد ملي",
      "نام", "نام خانوادگي", "وضعيت تحت پوشش", "گروه فعاليت"],
    metrics: [
      { kind: "sum", key: "sumMablagh", col: "مبلغ" },
      { kind: "group", key: "faaliatEmdad", col: "فعاليت پرداخت امداد", top: 10 },
      { kind: "group", key: "faaliatRahnikan", col: "فعاليت پرداخت راهنيکان", top: 10 },
      { kind: "group", key: "pooshesh", col: "وضعيت تحت پوشش" },
      { kind: "group", key: "goroohFaaliat", col: "گروه فعاليت" },
    ],
  },
  {
    id: "tra-daryaft", title: "تراکنش‌های ثبت‌نشده — دریافت", group: "کیفیت ثبت", area: "etelaat",
    match: ["گزارش تراکنش های ثبت نشده دریافت"],
    cols: ["استان", "اداره", "نام مرکز نيکوکاري و توانمندسازي", "شماره سند", "دريافت/پرداخت",
      "مبلغ", "شناسه سند", "کد رهگيري تراکنش", "تاريخ ثبت", "وضعيت مرکز"],
    metrics: [
      { kind: "sum", key: "sumMablagh", col: "مبلغ" },
      { kind: "group", key: "ostan", col: "استان", top: 12 },
    ],
    note: "یک تراکنش ثبت‌نشده به‌تنهایی نشانه تخلف نیست؛ ممکن است به فاصله زمانی ثبت یا مغایرت اطلاعاتی مربوط باشد.",
  },
  {
    id: "tra-pardakht", title: "تراکنش‌های ثبت‌نشده — پرداخت", group: "کیفیت ثبت", area: "etelaat",
    match: ["گزارش تراکنش های ثبت نشده پرداخت"],
    cols: ["استان", "اداره", "نام مرکز نيکوکاري و توانمندسازي", "شماره سند", "دريافت/پرداخت",
      "مبلغ", "شناسه سند", "کد رهگيري تراکنش", "تاريخ ثبت", "وضعيت مرکز"],
    metrics: [
      { kind: "sum", key: "sumMablagh", col: "مبلغ" },
      { kind: "group", key: "ostan", col: "استان", top: 12 },
    ],
  },
  {
    id: "etelaresani", title: "گزارش کلی اعضای مراکز", group: "پرونده مراکز", area: "etelaat",
    match: ["گزارش کلی"],
    cols: ["استان", "شهرستان", "مرکز نيکوکاري و توانمندسازي", "کدملي", "ثبت کننده", "تاريخ ثبت",
      "کد مرکز", "مسئوليت", "نام", "نام خانوادگي", "شماره همراه", "تاريخ تولد", "سن", "جنسيت"],
    metrics: [
      { kind: "group", key: "masooliat", col: "مسئوليت" },
      { kind: "group", key: "jensiat", col: "جنسيت" },
      { kind: "group", key: "ostan", col: "استان", top: 12 },
      { kind: "yearHist", key: "sabt", col: "تاريخ ثبت", byMonth: true },
    ],
  },
  {
    id: "etaam", title: "گزارش اطعام و آشپزخانه‌ها", group: "خدمت‌رسانی", area: "khedmat",
    match: ["گزارش"],
    cols: ["کد رهگيري", "استان", "اداره", "مرکز", "شماره مجوز", "تاريخ ثبت", "تعداد آشپزخانه",
      "تعداد ميز افطاري", "تعداد غذا", "مبلغ غذا", "تعداد افطاري", "مبلغ افطاري", "کالا", "مبلغ"],
    metrics: [
      { kind: "sum", key: "tedadAzpazkhaneh", col: "تعداد آشپزخانه" },
      { kind: "sum", key: "tedadGhaza", col: "تعداد غذا" },
      { kind: "sum", key: "mablaghGhaza", col: "مبلغ غذا" },
      { kind: "sum", key: "tedadAftari", col: "تعداد افطاري" },
      { kind: "sum", key: "mablaghAftari", col: "مبلغ افطاري" },
      { kind: "group", key: "ostan", col: "استان", top: 12 },
      { kind: "yearHist", key: "sabt", col: "تاريخ ثبت", byMonth: true },
    ],
  },
  {
    id: "hoghughi", title: "نیکوکاران حقوقی", group: "تشکل‌ها", area: "tashakkol",
    match: ["نیکوکاران حقوقی"],
    cols: ["استان", "شهرستان", "نام مرکز", "شماره مجوز", "نام", "شناسه ملي شرکت", "شماره موبايل",
      "تاريخ تأسيس", "شماره کد اقتصادي", "کد ملي مدير عامل", "نوع", "شماره حساب", "شماره شبا", "آدرس"],
    metrics: [
      { kind: "group", key: "noe", col: "نوع", top: 10 },
      { kind: "group", key: "ostan", col: "استان", top: 12 },
      { kind: "yearHist", key: "taesis", col: "تاريخ تأسيس" },
    ],
  },
];

/** تشخیص نوع فایل بر اساس نام؛ در صورت عدم تطابق، بر اساس شباهت ستون‌ها */
export function detectFileDef(filename: string, headerCols: string[]): { def: FileDef | null; by: "name" | "cols" | "none" } {
  const stem = norm(filename).replace(/\.csv$/, "").toLowerCase();
  let best: { def: FileDef; len: number } | null = null;
  for (const def of FILE_DEFS) {
    for (const p of def.match) {
      const np = norm(p).toLowerCase();
      const exact = stem === np || stem === np + "csv";
      const starts = stem.startsWith(np);
      const includes = stem.includes(np);
      if (exact || starts || includes) {
        const len = np.length + (exact ? 100 : starts ? 50 : 0);
        if (!best || len > best.len) best = { def, len };
      }
    }
  }
  if (best) return { def: best.def, by: "name" };
  // شباهت ستون‌ها
  const set = new Set(headerCols.map(norm));
  let bestScore = 0; let bestDef: FileDef | null = null;
  for (const def of FILE_DEFS) {
    const dset = new Set(def.cols.map(norm));
    let inter = 0;
    for (const c of set) if (dset.has(c)) inter++;
    const union = set.size + dset.size - inter;
    const score = union ? inter / union : 0;
    if (score > bestScore) { bestScore = score; bestDef = def; }
  }
  if (bestDef && bestScore >= 0.5) return { def: bestDef, by: "cols" };
  return { def: null, by: "none" };
}
