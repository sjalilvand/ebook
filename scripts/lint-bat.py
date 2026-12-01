#!/usr/bin/env python3
"""بررسی استاتیک فایل‌های bat ویندوز — چون cmd در لینوکس در دسترس نیست.

بررسی‌ها:
 1) خط‌ endingها باید CRLF باشند و CR دوبله وجود نداشته باشد
 2) محتوا فقط ASCII باشد (امن برای همه codepageها)
 3) در متن echo نباید کاراکترهای | & < > بدون نقل‌قول بیاید
 4) داخل بلوک‌های پرانتزی، متن echo نباید ) داشته باشد (بستن زودرس بلوک)
 5) تراز پرانتزها
"""
import re
import sys
from pathlib import Path


def lint(path: str) -> list[str]:
    raw = Path(path).read_bytes()
    issues: list[str] = []

    if b"\r\n" not in raw:
        issues.append("no CRLF line endings")
    if b"\r\r" in raw:
        issues.append("double CR found")
    if b"\n" in raw.replace(b"\r\n", b""):
        issues.append("bare LF found outside CRLF")

    try:
        text = raw.decode("ascii")
    except UnicodeDecodeError as e:
        issues.append(f"non-ASCII content: {e}")
        text = raw.decode("ascii", errors="replace")

    depth = 0
    for i, line in enumerate(text.split("\r\n"), 1):
        s = line.rstrip()

        # حذف متن داخل نقل‌قول‌ها برای بررسی کاراکترهای عملگر
        unquoted = re.sub(r'"[^"]*"', '""', s)

        m = re.match(r"^(\s*)echo\.?(\s.*)?$", s, flags=re.I)
        if m:
            body = m.group(2) or ""
            body = re.sub(r"\^\|", "", body)      # کاراکتر escape شده مشکلی ندارد
            body = re.sub(r"\^&", "", body)
            body = re.sub(r"\^>", "", body)
            body = re.sub(r"\^<", "", body)
            body = re.sub(r"\^\)", "", body)
            body_uq = re.sub(r'"[^"]*"', '""', body)
            for ch in "|&<>":
                if ch in body_uq:
                    issues.append(f"line {i}: unquoted {ch!r} in echo body: {s.strip()[:70]!r}")
            if depth > 0 and ")" in body_uq:
                issues.append(f"line {i}: ')' inside echo body within a paren block: {s.strip()[:70]!r}")

        # تراز پرانتز (فقط خارج از نقل‌قول)
        parens = re.sub(r'"[^"]*"', '""', unquoted)
        # پرانتز داخل for /f ... in ('cmd') تایپ متداول است و تراز دارد
        depth += parens.count("(") - parens.count(")")
        if depth < 0:
            issues.append(f"line {i}: unexpected ')' closing a block")

    if depth != 0:
        issues.append(f"unbalanced parentheses, final depth = {depth}")

    return issues


def main() -> None:
    failed = False
    for p in sys.argv[1:]:
        issues = lint(p)
        status = "OK" if not issues else "FAIL"
        print(f"[{status}] {p}")
        for it in issues:
            print(f"   - {it}")
            failed = True
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
