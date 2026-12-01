// مولد گزارش Word فصل دوم (گزارش عملکرد) — RTL کامل، پوشش R1 آینه‌ای با پالت GV-1
import {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, TableLayoutType,
  Header, Footer, PageNumber, NumberFormat, AlignmentType, HeadingLevel, WidthType,
  BorderStyle, ShadingType, SectionType, TableOfContents, PageBreak,
} from "docx";
import type { PyarState } from "./aggregate";
import { buildEvaluation, STATUS_LABEL, type Evaluation, type AreaReport, type StatusKey } from "./eval-engine";
import { faNum, faPct } from "./normalize";
import { FILE_DEFS, AREAS } from "./csv-registry";

// ——— پالت GV-1 (Official Red — نهادهای رسمی) از design-system ———
const P = {
  bg: "FAFAFA", primary: "1A1A1A", accent: "C0392B",
  cover: { titleColor: "1A1A1A", subtitleColor: "606060", metaColor: "707070", footerColor: "A0A0A0" },
  table: { headerBg: "C0392B", headerText: "FFFFFF", accentLine: "C0392B", innerLine: "DDD0D0", surface: "F8F0F0" },
};

const FONT = { ascii: "Vazirmatn", hAnsi: "Vazirmatn", eastAsia: "Vazirmatn", cs: "Vazirmatn" };

const NB = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" };
const noBorders = { top: NB, bottom: NB, left: NB, right: NB };
const allNoBorders = { top: NB, bottom: NB, left: NB, right: NB, insideHorizontal: NB, insideVertical: NB };

function r(text: string, opts: { size?: number; bold?: boolean; color?: string; italics?: boolean } = {}) {
  return new TextRun({
    text, rightToLeft: true, font: FONT,
    size: opts.size ?? 26, sizeComplexScript: opts.size ?? 26,
    bold: opts.bold, boldComplexScript: opts.bold,
    italics: opts.italics, color: opts.color ?? "000000",
  });
}

function para(text: string, opts: { size?: number; bold?: boolean; color?: string; italics?: boolean; align?: (typeof AlignmentType)[keyof typeof AlignmentType]; spacingBefore?: number; spacingAfter?: number; line?: number } = {}) {
  return new Paragraph({
    bidirectional: true,
    alignment: opts.align ?? AlignmentType.JUSTIFIED,
    spacing: { line: opts.line ?? 312, before: opts.spacingBefore ?? 0, after: opts.spacingAfter ?? 120 },
    children: [r(text, opts)],
  });
}

function body(text: string) {
  return para(text, { spacingAfter: 160 });
}

function heading(text: string, level: 1 | 2) {
  return new Paragraph({
    heading: level === 1 ? HeadingLevel.HEADING_1 : HeadingLevel.HEADING_2,
    bidirectional: true,
    spacing: { before: level === 1 ? 400 : 280, after: 160, line: 340 },
    children: [r(text, { size: level === 1 ? 32 : 28, bold: true, color: P.primary })],
  });
}

function bullet(text: string, opts: { bold?: boolean; marker?: string } = {}) {
  return new Paragraph({
    bidirectional: true,
    alignment: AlignmentType.JUSTIFIED,
    spacing: { line: 312, after: 80 },
    indent: { right: 340 },
    children: [
      r(`${opts.marker ?? "•"} `, { bold: true, color: P.accent }),
      r(text, { bold: opts.bold }),
    ],
  });
}

interface CellOpts { header?: boolean; width?: number; align?: (typeof AlignmentType)[keyof typeof AlignmentType]; fill?: string; bold?: boolean; size?: number }

function cell(text: string, opts: CellOpts = {}) {
  return new TableCell({
    width: opts.width ? { size: opts.width, type: WidthType.PERCENTAGE } : undefined,
    margins: { top: 60, bottom: 60, left: 100, right: 100 },
    shading: opts.header
      ? { type: ShadingType.CLEAR, fill: P.table.headerBg }
      : opts.fill ? { type: ShadingType.CLEAR, fill: opts.fill } : undefined,
    children: [new Paragraph({
      bidirectional: true,
      alignment: opts.align ?? AlignmentType.RIGHT,
      spacing: { line: 280 },
      children: [r(text, {
        size: opts.size ?? 21,
        bold: opts.header || opts.bold,
        color: opts.header ? P.table.headerText : "000000",
      })],
    })],
  });
}

/** جدول RTL با ردیف هدر تکرارشو */
function rtlTable(headers: string[], rows: string[][], widths: number[], zebra = true) {
  return new Table({
    visuallyRightToLeft: true,
    width: { size: 100, type: WidthType.PERCENTAGE },
    layout: TableLayoutType.FIXED,
    borders: {
      top: { style: BorderStyle.SINGLE, size: 4, color: P.table.accentLine },
      bottom: { style: BorderStyle.SINGLE, size: 4, color: P.table.accentLine },
      left: NB, right: NB,
      insideHorizontal: { style: BorderStyle.SINGLE, size: 2, color: P.table.innerLine },
      insideVertical: NB,
    },
    rows: [
      new TableRow({
        tableHeader: true, cantSplit: true,
        children: headers.map((h, i) => cell(h, { header: true, width: widths[i], align: AlignmentType.CENTER })),
      }),
      ...rows.map((row, ri) => new TableRow({
        cantSplit: true,
        children: row.map((c, i) => cell(c, {
          width: widths[i],
          fill: zebra && ri % 2 === 0 ? P.table.surface : undefined,
        })),
      })),
    ],
  });
}

function tableCaption(text: string) {
  return new Paragraph({
    bidirectional: true, keepNext: true,
    spacing: { before: 200, after: 100, line: 312 },
    children: [r(text, { size: 22, bold: true, color: P.primary })],
  });
}

// ——— محاسبه چیدمان عنوان پوشش (نسخه فارسی estimateTextWidth) ———
function estimateWidthFa(text: string, pt: number): number {
  let w = 0;
  for (const ch of text) w += ch === " " ? pt * 6 : pt * 11.5;
  return w;
}

function splitLinesFa(title: string, maxWidthTwips: number, pt: number): string[] {
  const words = title.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const candidate = cur ? cur + " " + w : w;
    if (estimateWidthFa(candidate, pt) <= maxWidthTwips || !cur) cur = candidate;
    else { lines.push(cur); cur = w; }
  }
  if (cur) lines.push(cur);
  if (lines.length > 1 && lines[lines.length - 1].split(" ").length === 1 && lines[lines.length - 1].length <= 6) {
    const last = lines.pop()!;
    lines[lines.length - 1] += " " + last;
  }
  return lines;
}

function calcTitleLayoutFa(title: string, maxWidthTwips: number, preferredPt = 34, minPt = 24) {
  let pt = preferredPt;
  let lines = splitLinesFa(title, maxWidthTwips, pt);
  while (pt > minPt && lines.length > 3) { pt -= 2; lines = splitLinesFa(title, maxWidthTwips, pt); }
  return { titlePt: pt, titleLines: lines };
}

function calcCoverSpacing(params: { titleLineCount: number; titlePt: number; hasSubtitle: boolean; hasEnglishLabel: boolean; metaLineCount: number; fixedHeight?: number }) {
  // فونت‌های فارسی ارتفاع خط بلندتری دارند؛ حاشیه امنیت بزرگ‌تر ضروری است
  const SAFETY = 2400;
  const usable = 16838 - SAFETY;
  const titleH = params.titleLineCount * (params.titlePt * 26 + 200);
  const subH = params.hasSubtitle ? (12 * 26 + 700) : 0;
  const engH = params.hasEnglishLabel ? (9 * 26 + 700) : 0;
  const metaH = params.metaLineCount * (12 * 26 + 120);
  const implicit = 3 * 350;
  const content = titleH + subH + engH + metaH + (params.fixedHeight ?? 400) + implicit;
  const remaining = Math.max(usable - content, 400);
  const FOOTER_MIN = 800;
  const rawTop = Math.floor(remaining * 0.42);
  const rawBottom = Math.floor(remaining * 0.42);
  const bottomSpacing = Math.min(Math.max(rawBottom, FOOTER_MIN), 4200);
  const topSpacing = Math.min(Math.max(rawTop - Math.max(0, FOOTER_MIN - rawBottom), 400), 4200);
  return { topSpacing, bottomSpacing };
}

/** پوشش R1 آینه‌ای RTL — تک‌جدول 16838 با allNoBorders */
function buildCoverR1RTL(config: { title: string; subtitle: string; englishLabel: string; metaLines: string[]; footerRight: string }) {
  const padR = 1200, padL = 800;
  const availableWidth = 11906 - padR - padL - 300;
  const { titlePt, titleLines } = calcTitleLayoutFa(config.title, availableWidth, 34, 24);
  const spacing = calcCoverSpacing({
    titleLineCount: titleLines.length, titlePt,
    hasSubtitle: !!config.subtitle, hasEnglishLabel: !!config.englishLabel,
    metaLineCount: config.metaLines.length, fixedHeight: 400,
  });
  const accentRight = { style: BorderStyle.SINGLE, size: 8, color: P.accent, space: 12 };
  const children: (Paragraph | Table)[] = [];

  children.push(new Paragraph({ spacing: { before: spacing.topSpacing } }));

  if (config.englishLabel) {
    children.push(new Paragraph({
      alignment: AlignmentType.RIGHT,
      indent: { right: padR, left: padL }, spacing: { after: 500 },
      border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: P.accent, space: 8 } },
      children: [new TextRun({ text: config.englishLabel.split("").join("  "), size: 18, color: P.accent, font: { ascii: "Arial" }, characterSpacing: 40 })],
    }));
  }

  for (let i = 0; i < titleLines.length; i++) {
    children.push(new Paragraph({
      bidirectional: true, alignment: AlignmentType.RIGHT,
      indent: { right: padR },
      spacing: { after: i < titleLines.length - 1 ? 100 : 300, line: Math.ceil(titlePt * 23), lineRule: "atLeast" as const },
      children: [r(titleLines[i], { size: titlePt * 2, bold: true, color: P.cover.titleColor })],
    }));
  }

  children.push(new Paragraph({
    bidirectional: true, alignment: AlignmentType.RIGHT,
    indent: { right: padR }, spacing: { after: 800, line: 400, lineRule: "atLeast" as const },
    children: [r(config.subtitle, { size: 24, color: P.cover.subtitleColor })],
  }));

  for (const line of config.metaLines) {
    children.push(new Paragraph({
      bidirectional: true, alignment: AlignmentType.RIGHT,
      indent: { right: padR + 200 }, spacing: { after: 80, line: 400, lineRule: "atLeast" as const },
      border: { right: accentRight },
      children: [r(line, { size: 24, color: P.cover.metaColor })],
    }));
  }

  children.push(new Paragraph({ spacing: { before: spacing.bottomSpacing } }));

  children.push(new Paragraph({
    bidirectional: true, alignment: AlignmentType.RIGHT,
    indent: { right: padR, left: padL },
    border: { top: { style: BorderStyle.SINGLE, size: 2, color: P.accent, space: 8 } },
    spacing: { before: 200, line: 360, lineRule: "atLeast" as const },
    children: [
      r(config.footerRight, { size: 16, color: P.cover.footerColor }),
      new TextRun({ text: "                                   ", size: 16 }),
      r("سامانه هوشمند مشارکت‌یار", { size: 16, color: P.cover.footerColor }),
    ],
  }));

  return [new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    layout: TableLayoutType.FIXED,
    borders: allNoBorders,
    rows: [new TableRow({
      height: { value: 16838, rule: "exact" },
      children: [new TableCell({
        shading: { type: ShadingType.CLEAR, fill: P.bg }, borders: noBorders, verticalAlign: "top",
        children,
      })],
    })],
  })];
}

function statusColor(s: StatusKey): string {
  if (s === "tahaghogh-kamel") return "1F7A33";
  if (s === "tahaghogh-nesbi") return "8A6D1D";
  if (s === "niazmand-baresi") return "8A5A00";
  if (s === "faghad-etelaat") return "606060";
  return "9B2C2C";
}

// ——— ساخت سند ———
export async function buildReportDocx(state: PyarState, evaluation: Evaluation, opts: { demoMode: boolean }): Promise<Buffer> {
  const demo = opts.demoMode;
  const mark = demo ? "▲ " : "";
  const totalRows = Object.values(state.files).reduce((s, f) => s + f.rows, 0);
  const fileCount = Object.keys(state.files).length;

  const children: (Paragraph | Table)[] = [];

  // ─── خلاصه مدیریتی ───
  children.push(heading("خلاصه مدیریتی", 1));
  for (const c of evaluation.conclusion) children.push(body(c));
  children.push(tableCaption("جدول ۱ — شاخص‌های کلیدی استخراج داده"));
  children.push(rtlTable(
    ["شاخص", "مقدار", "منبع"],
    [
      ["تعداد فایل‌های استخراج‌شده", faNum(fileCount), "گزارش تحلیل فایل‌های CSV"],
      ["مجموع رکوردهای تحلیل‌شده", faNum(totalRows), "مجموع رکوردهای ۲۵ فایل"],
      ["مراکز فعال", evaluation.areas[0].kpis.find((k) => k.label === "فعال")?.value ?? "—", "کارتکس مراکز نیکوکاری"],
      ["اعضای فعال مراکز", evaluation.areas[2].kpis.find((k) => k.label === "اعضای فعال")?.value ?? "—", "کارتکس اعضای مراکز"],
      ["نیازمندان ثبت‌شده", evaluation.areas[6].kpis.find((k) => k.label === "نیازمندان ثبت‌شده")?.value ?? "—", "بانک نیازمندان"],
      ["درخواست‌های سامانه", evaluation.areas[7].kpis.find((k) => k.label === "درخواست‌های سامانه")?.value ?? "—", "گزارش درخواست‌ها"],
    ],
    [34, 22, 44],
  ));
  if (demo) {
    children.push(new Paragraph({
      bidirectional: true, spacing: { before: 120, after: 160, line: 312 },
      children: [r("▲ مقادیر نشانه‌دار بر پایه آمار گزارش تحلیل استخراج برآورد یا جزئاً شبیه‌سازی شده‌اند؛ پس از بارگذاری فایل‌های کامل CSV در سامانه، همه مقادیر دقیق محاسبه می‌شوند.", { size: 20, italics: true, color: "8A5A00" })],
    }));
  }

  // ─── مقدمه ───
  children.push(heading("مقدمه، هدف و دامنه گزارش", 1));
  children.push(body("این گزارش، فصل دوم کتابچه جامع اداره کل هماهنگی شبکه‌های مردمی در معاونت مشارکت‌های مردمی کمیته امداد امام خمینی (ره) است. در فصل نخست، معرفی، مأموریت، ساختار ارتباطی چهارسطحی و ده حوزه کاری این اداره کل مستند شد؛ فصل حاضر بر پایه داده واقعی استخراج‌شده از سامانه راهنیکان، عملکرد واقعی همان ده حوزه را بر اساس شاخص، مقدار تحقق‌یافته، مستند و تحلیل بررسی می‌کند."));
  children.push(body(`مبنای این گزارش، ${faNum(fileCount)} فایل CSV استخراج‌شده از بانک اطلاعاتی سامانه راهنیکان است که مجموعاً ${faNum(totalRows)} رکورد را در موضوعات پرونده مراکز، اعضا و همیاران، نیازمندان، جریان مالی دریافت و پرداخت، جبران خدمات، شبکه‌سازی و کیفیت ثبت در بر می‌گیرد. دوره گزارش، سال ۱۴۰۵ و استخراج مربوط به آذر ۱۴۰۵ است.`));
  children.push(body("دامنه گزارش توصیفی-تحلیلی است؛ هدف آن پاسخ به سه پرسش است: چه داده‌ای از عملکرد موجود است؟ عملکرد واقعی ده حوزه کاری در آن چه تصویری دارد؟ و شکاف‌های اطلاعاتی و اجرایی کدام‌اند. این گزارش جایگزین گزارش معرفی نیست و مکمل آن است."));

  // ─── منابع داده و روش ───
  children.push(heading("منابع داده و روش کنترل کیفیت", 1));
  children.push(body("استخراج داده مطابق فرایند استاندارد سند نیازمندی‌ها انجام شده است: انتخاب منبع (راهنیکان)، تعیین دوره، دریافت خروجی CSV، شناسایی ستون‌ها، پیش‌نمایش، تطبیق ستون‌ها با فیلدهای استاندارد، تشخیص داده ناقص، تشخیص رکورد تکراری، تشخیص مغایرت آماری و ثبت منبع داده. هیچ داده خامی بدون ثبت منبع وارد گزارش نشده است."));
  children.push(body("بر اساس اصل «تفکیک نبود اطلاعات از ضعف عملکرد»، حوزه‌هایی که فایل داده آن‌ها در استخراج موجود نیست، در وضعیت «فاقد اطلاعات» ثبت شده‌اند و هر قضاوت قطعی درباره آن‌ها ممنوع است. همچنین مقادیر برآوردی یا شبیه‌سازی‌شده در نسخه نمونه با نشانه ▲ تفکیک شده‌اند و پس از بارگذاری فایل کامل، دقیق محاسبه می‌شوند."));
  const warns = evaluation.qualityWarnings;
  children.push(body(`در کنترل کیفیت، ${faNum(warns.length)} نکته مغایرت یا نقص شناسایی شد؛ از جمله ردیف‌های تکراری در فایل پیگیری جبران خدمت، ستون‌های کاملاً خالی، شماره‌های تماس نامعتبر و احتمال سقف استخراج در دریافت‌های نقدی. فهرست کامل این موارد در متن حوزه‌ها و بخش ارزشیابی آمده است.`));

  // ─── گزارش عملکرد ده حوزه ───
  children.push(heading("گزارش عملکرد ده حوزه کاری", 1));
  children.push(body("ده حوزه کاری اداره کل بر اساس کتابچه معرفی، چارچوب این گزارش است. برای هر حوزه، شاخص‌ها از فایل‌های داده استخراج و جدول شاخص/مقدار/مستند به همراه تحلیل ارائه می‌شود."));
  for (const area of evaluation.areas) {
    const idx = evaluation.areas.indexOf(area) + 1;
    children.push(heading(`۳-${faNum(idx).replace(/[۰-۹]/g, (d) => "۰۱۲۳۴۵۶۷۸۹"["۰۱۲۳۴۵۶۷۸۹".indexOf(d)])} ${area.title}`, 2));
    children.push(para(area.desc, { italics: true, color: "505050", spacingAfter: 100 }));
    for (const a of area.analysis) children.push(body(a));
    if (area.kpis.length) {
      children.push(tableCaption(`جدول — شاخص‌های کلیدی ${area.title}`));
      children.push(rtlTable(
        ["شاخص", "مقدار", "مستند / منبع داده"],
        area.indicators.map((ind) => [
          ind.label,
          (ind.synthetic && demo ? mark : "") + ind.value,
          ind.source,
        ]),
        [32, 26, 42],
      ));
    }
  }

  // ─── ارزشیابی ───
  children.push(heading("ارزشیابی عملکرد", 1));
  children.push(heading("تطبیق وظایف ده حوزه با عملکرد واقعی", 2));
  children.push(body("مطابق چارچوب سند نیازمندی‌ها، وضعیت هر حوزه از میان حالت‌های «تحقق کامل، تحقق نسبی، عدم تحقق، فاقد اطلاعات، فاقد شاخص، نیازمند بررسی، خارج از اختیار واحد و در حال اجرا» تعیین شده است."));
  children.push(tableCaption("جدول — تطبیق وظایف ده حوزه با عملکرد واقعی"));
  children.push(rtlTable(
    ["حوزه کاری", "وضعیت", "دلیل / شاخص کلیدی"],
    evaluation.areas.map((a, i) => [
      `${faNum(i + 1)}. ${a.title}`,
      STATUS_LABEL[a.status],
      a.statusReason,
    ]),
    [30, 16, 54],
  ));

  children.push(heading("نقاط قوت مستند", 2));
  evaluation.strengths.forEach((s, i) => {
    children.push(para(`${faNum(i + 1)}. ${s.title}`, { bold: true, spacingBefore: 120 }));
    children.push(body(s.detail));
    children.push(new Paragraph({
      bidirectional: true, indent: { right: 340 }, spacing: { after: 120, line: 312 },
      children: [r("مستند: " + s.evidence.join("؛ "), { size: 20, italics: true, color: "505050" })],
    }));
  });

  children.push(heading("نقاط ضعف مستند", 2));
  evaluation.weaknesses.forEach((w, i) => {
    children.push(para(`${faNum(i + 1)}. ${w.title}`, { bold: true, spacingBefore: 120 }));
    children.push(body(w.detail));
    children.push(new Paragraph({
      bidirectional: true, indent: { right: 340 }, spacing: { after: 120, line: 312 },
      children: [r("مستند: " + w.evidence.join("؛ "), { size: 20, italics: true, color: "505050" })],
    }));
  });

  children.push(heading("تحلیل SWOT", 2));
  children.push(body("ماتریس زیر جمع‌بندی چهار محور تحلیل است. عناصر قوت و ضعف از داده واقعی استخراج‌شده و عناصر فرصت و تهدید، برداشت تحلیلی برای بررسی کارشناس‌اند."));
  children.push(tableCaption("جدول — ماتریس SWOT اداره کل هماهنگی شبکه‌های مردمی"));
  const swotCell = (title: string, items: string[], fill: string) => new TableCell({
    width: { size: 50, type: WidthType.PERCENTAGE },
    margins: { top: 80, bottom: 80, left: 120, right: 120 },
    shading: { type: ShadingType.CLEAR, fill },
    children: [
      new Paragraph({ bidirectional: true, spacing: { after: 80, line: 300 }, children: [r(title, { bold: true, size: 22 })] }),
      ...items.map((t) => new Paragraph({ bidirectional: true, spacing: { after: 60, line: 290 }, children: [r("• " + t, { size: 20 })] })),
    ],
  });
  children.push(new Table({
    visuallyRightToLeft: true,
    width: { size: 100, type: WidthType.PERCENTAGE },
    layout: TableLayoutType.FIXED,
    borders: {
      top: { style: BorderStyle.SINGLE, size: 4, color: P.table.accentLine },
      bottom: { style: BorderStyle.SINGLE, size: 4, color: P.table.accentLine },
      left: NB, right: NB,
      insideHorizontal: { style: BorderStyle.SINGLE, size: 2, color: P.table.innerLine },
      insideVertical: { style: BorderStyle.SINGLE, size: 2, color: P.table.innerLine },
    },
    rows: [
      new TableRow({
        cantSplit: false,
        children: [
          swotCell("نقاط قوت (داخلی، مستند به داده)", evaluation.strengths.slice(0, 4).map((s) => s.title), "F8F0F0"),
          swotCell("نقاط ضعف (داخلی، مستند به داده)", evaluation.weaknesses.slice(0, 4).map((w) => w.title), "FBF3E6"),
        ],
      }),
      new TableRow({
        children: [
          swotCell("فرصت‌ها (بیرونی — برداشت تحلیلی)", evaluation.opportunities.map((o) => o.title), "F0F5F0"),
          swotCell("تهدیدها (بیرونی — برداشت تحلیلی)", evaluation.threats.map((t) => t.title), "F8F0F0"),
        ],
      }),
    ],
  }));

  // ─── نتیجه‌گیری ───
  children.push(heading("نتیجه‌گیری", 1));
  children.push(body("جمع‌بندی نهایی، پاسخ به هدف گزارش است: عملکرد اداره کل بر اساس داده موجود، در حوزه‌های ساختن شبکه و نظم مالی قابل مشاهده و مستند است؛ در حوزه‌های کیفیت ثبت و سلامت داده، نیازمند اقدام اصلاحی مشخص است؛ و در حوزه‌های همکاری تشکل‌ها و یادگیری و بهبود، تا تکمیل استخراج داده «فاقد اطلاعات» است. تحلیل‌های این گزارش پیش‌نویس تحلیلی‌اند و تأیید نهایی با کارشناس و مدیر اداره کل است."));

  // ─── پیشنهادها ───
  children.push(heading("پیشنهادهای توسعه و برنامه اقدام", 1));
  children.push(body("پیشنهادهای زیر مستقیماً از یافته‌های داده‌محور گزارش استخراج شده و برای تبدیل به برنامه اجرایی، نیاز به تصویب مدیران مربوط دارد. برای هر پیشنهاد، مبنا، مسئول پیشنهادی، بازه زمانی و شاخص سنجش تعیین شده است."));
  children.push(tableCaption("جدول — پیشنهادهای توسعه بر اساس یافته‌ها"));
  children.push(rtlTable(
    ["پیشنهاد", "مبنای داده‌ای", "مسئول پیشنهادی", "بازه", "شاخص سنجش"],
    evaluation.recommendations.map((rec) => [rec.title, rec.basedOn, rec.owner, rec.horizon, rec.metric]),
    [24, 24, 18, 12, 22],
  ));

  // ─── ضمیمه الف ───
  children.push(heading("ضمیمه الف — فهرست فایل‌های استخراج‌شده", 1));
  children.push(body("فهرست کامل فایل‌های CSV مبنای این گزارش به همراه حجم داده هر فایل:"));
  children.push(tableCaption("جدول — ۲۵ فایل استخراج‌شده از سامانه راهنیکان"));
  const areaTitleOf = (defId: string | null) => {
    const def = FILE_DEFS.find((d) => d.id === defId);
    return def ? (AREAS.find((a) => a.key === def.area)?.title || def.group) : "—";
  };
  children.push(rtlTable(
    ["نام فایل", "رکورد", "حوزه کاری مرتبط"],
    Object.values(state.files)
      .sort((a, b) => b.rows - a.rows)
      .map((f) => [f.defTitle || f.fileName, faNum(f.rows), areaTitleOf(f.defId)]),
    [52, 16, 32],
  ));

  // ─── ضمیمه ب ───
  children.push(heading("ضمیمه ب — یادداشت کنترل تحلیل", 1));
  [
    "هیچ عددی بدون منبع در این گزارش تولید نشده است؛ هر مقدار به فایل و ستون داده متصل است.",
    "تفاوت میان «داده قطعی» و «برداشت تحلیلی» رعایت شده و عناصر فرصت و تهدید، برداشت تحلیلی برای بررسی کارشناس‌اند.",
    "نبود اطلاعات به‌عنوان شکاف اطلاعاتی ثبت شده است، نه ضعف عملکرد.",
    "خروجی این گزارش، پیش‌نویس تحلیلی است و تأیید نهایی با کارشناس و مدیر اداره کل است.",
    "در نسخه نمونه، مقادیر نشانه‌دار ▲ بر پایه گزارش تحلیل برآورد شده‌اند و پس از بارگذاری فایل‌های کامل، دقیق محاسبه می‌شوند.",
    "دسترسی به داده‌های محرمانه تابع مجوزهای کاربر است و این سند فقط برای سطوح مجاز معاونت قابل انتشار است.",
  ].forEach((t) => children.push(bullet(t, { marker: "○" })));

  // ——— سند سه‌بخشی: پوشش / فهرست / متن ———
  const pgSize = { width: 11906, height: 16838 };
  const pgMargin = { top: 1440, bottom: 1440, left: 1417, right: 1701 };

  const pageFooter = () => new Footer({
    children: [new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [new TextRun({ children: [PageNumber.CURRENT], size: 18, color: "808080", font: FONT })],
    })],
  });

  const doc = new Document({
    features: { updateFields: true },
    styles: {
      default: {
        document: {
          run: { font: FONT, size: 26, color: "000000" },
          paragraph: { spacing: { line: 312 } },
        },
        heading1: { run: { font: FONT, size: 32, bold: true, color: P.primary }, paragraph: { spacing: { before: 400, after: 160, line: 340 } } },
        heading2: { run: { font: FONT, size: 28, bold: true, color: P.primary }, paragraph: { spacing: { before: 280, after: 140, line: 340 } } },
      },
    },
    sections: [
      { // بخش ۱ — پوشش
        properties: { page: { size: pgSize, margin: { top: 0, bottom: 0, left: 0, right: 0 } } },
        children: buildCoverR1RTL({
          title: "گزارش عملکرد اداره کل هماهنگی شبکه‌های مردمی",
          subtitle: "فصل دوم کتابچه جامع اداره کل | معاونت مشارکت‌های مردمی کمیته امداد امام خمینی (ره)",
          englishLabel: "PERFORMANCE REPORT 1405",
          metaLines: [
            "دوره گزارش: سال ۱۴۰۵",
            "منبع داده: ۲۵ فایل CSV استخراج‌شده از سامانه راهنیکان",
            `مجموع رکورد تحلیل‌شده: ${faNum(totalRows)}`,
            "وضعیت سند: پیش‌نویس تحلیلی — نیازمند تأیید کارشناس" + (demo ? " (نسخه نمونه)" : ""),
            "تاریخ تدوین: آذر ۱۴۰۵ | نسخه ۱٫۰",
          ],
          footerRight: "معاونت مشارکت‌های مردمی | کمیته امداد امام خمینی (ره)",
        }),
      },
      { // بخش ۲ — فهرست مطالب (شماره رومی)
        properties: {
          type: SectionType.NEXT_PAGE,
          page: { size: pgSize, margin: pgMargin, pageNumbers: { start: 1, formatType: NumberFormat.UPPER_ROMAN } },
        },
        footers: { default: pageFooter() },
        children: [
          new Paragraph({
            alignment: AlignmentType.CENTER, bidirectional: true,
            spacing: { before: 480, after: 360, line: 340 },
            children: [r("فهرست مطالب", { size: 32, bold: true })],
          }),
          new TableOfContents("فهرست مطالب", { hyperlink: true, headingStyleRange: "1-2" }),
          new Paragraph({
            bidirectional: true, spacing: { before: 200, line: 312 },
            children: [r("یادآوری: این فهرست با کد فیلد ساخته شده است؛ برای به‌روزرسانی شماره صفحه‌ها پس از ویرایش، روی فهرست راست‌کلیک و گزینه «به‌روزرسانی فیلد» را انتخاب کنید.", { italics: true, size: 18, color: "888888" })],
          }),
          // جداکننده بین فهرست و متن توسط SectionType.NEXT_PAGE بخش بعدی تأمین می‌شود؛ PageBreak اضافی صفحه خالی می‌سازد
        ],
      },
      { // بخش ۳ — متن اصلی (شماره از ۱)
        properties: {
          type: SectionType.NEXT_PAGE,
          page: { size: pgSize, margin: pgMargin, pageNumbers: { start: 1, formatType: NumberFormat.DECIMAL } },
        },
        headers: {
          default: new Header({
            children: [new Paragraph({
              bidirectional: true, alignment: AlignmentType.CENTER,
              children: [r("گزارش عملکرد اداره کل هماهنگی شبکه‌های مردمی — فصل دوم کتابچه جامع", { size: 18, color: "808080" })],
            })],
          }),
        },
        footers: { default: pageFooter() },
        children,
      },
    ],
  });

  return Packer.toBuffer(doc);
}

export async function generateWordFromState(state: PyarState): Promise<{ buffer: Buffer; demoMode: boolean }> {
  const evaluation = buildEvaluation(state);
  const demoMode = state.mode === "demo";
  const buffer = await buildReportDocx(state, evaluation, { demoMode });
  return { buffer, demoMode };
}
