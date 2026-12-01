# -*- coding: utf-8 -*-
"""Parse the uploaded CSV-analysis report txt into a compact JSON profile (per-column top values)."""
import re, json, io

SRC = "/home/z/my-project/upload/گزارش-جامع-تحلیل-CSV.txt"
OUT = "/home/z/my-project/scripts/csv_profile.json"

def to_num(s):
    fa = "۰۱۲۳۴۵۶۷۸۹"
    s = s.translate(str.maketrans(fa, "0123456789")).replace("٬", "").replace(",", "")
    m = re.match(r"[\d.]+", s)
    return float(m.group()) if m else None

def parse_tops(line):
    m = re.search(r"نمونه پرتکرار:\s*(.*)$", line)
    if not m:
        return []
    out = []
    body = m.group(1)
    # values like: NAME (123) separated by "،" — but NAME itself may contain "،"? rarely; split on ")\s*,\s*" pattern pairs
    for pair in re.finditer(r"\(([\d٬,]+)\)", body):
        count = int(to_num(pair.group(1)))
        start = body.rfind("(", 0, pair.start())
        # find label start: after previous ")" or beginning
        prev = body.rfind(")", 0, pair.start())
        label = body[prev+1:pair.start()] if prev > -1 else body[:pair.start()]
        label = label.strip(" ،,،")
        if label:
            out.append({"label": label, "value": count})
    return out

text = io.open(SRC, "r", encoding="utf-8-sig").read()

files = {}
ov = re.findall(r"^\s*(\d+)\.\s+(.+?\.csv)\s*\|\s*([۰-۹\d٬,]+)\s*رکورد\s*\|\s*([۰-۹\d٬,]+)\s*ستون", text, re.M)
for idx, name, rows, cols in ov:
    files[name] = {"rows": int(to_num(rows)), "cols": int(to_num(cols)), "columns": {}}

sec = re.split(r"\n(\d+)\.\s+فایل:\s*", text)
for i in range(1, len(sec), 2):
    header = sec[i + 1]
    fname = header.split("\n")[0].strip()
    if fname not in files:
        continue
    for line in header.split("\n"):
        line = line.strip()
        if not line.startswith("•"):
            continue
        parts = line[1:].split("|")
        cname = parts[0].strip()
        mtype = ""
        for p in parts[1:]:
            if "نوع:" in p:
                mtype = p.split("نوع:")[1].strip()
        mne = re.search(r"مقدار غیرخالی:\s*([۰-۹\d٬,]+)", line)
        mempty = re.search(r"خالی:\s*([۰-۹\d٬,]+)", line)
        mu = re.search(r"یکتا:\s*([۰-۹\d٬,]+)", line)
        files[fname]["columns"][cname] = {
            "type": mtype,
            "nonempty": int(to_num(mne.group(1))) if mne else 0,
            "empty": int(to_num(mempty.group(1))) if mempty else 0,
            "unique": int(to_num(mu.group(1))) if mu else None,
            "tops": parse_tops(line),
        }

order = []
sec2 = re.split(r"\n\d+\.\s+فایل:\s*", text)
for chunk in sec2[1:]:
    order.append(chunk.split("\n")[0].strip())
all_dup = re.findall(r"ردیف‌های کاملاً تکراری:\s*([۰-۹\d٬,]+)", text)
all_size = re.findall(r"حجم:\s*([\d.]+)\s*KB", text)
for j, fn in enumerate(order):
    if fn in files:
        files[fn]["dup_rows"] = int(to_num(all_dup[j])) if j < len(all_dup) else 0
        files[fn]["size_kb"] = float(all_size[j]) if j < len(all_size) else 0

json.dump(files, io.open(OUT, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("files:", len(files), "total rows:", sum(f["rows"] for f in files.values()))
# sanity
k = files["کارتکس مراکز نیکوکاری.csv"]["columns"]["وضعيت"]
print("sample tops وضعیت:", k["tops"])
