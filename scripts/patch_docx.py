# -*- coding: utf-8 -*-
"""پس‌پردازش فایل docx: حذف pgNumType خالی + درج فرمت شماره صفحه در فوترها (سازگاری WPS)"""
import re, sys, zipfile, shutil, io, os

def patch(path):
    tmp = path + ".patched"
    zin = zipfile.ZipFile(path, "r")
    doc = zin.read("word/document.xml").decode("utf-8")
    rels = zin.read("word/_rels/document.xml.rels").decode("utf-8")

    # حذف pgNumType خالی (سازگاری WPS)
    doc = doc.replace("<w:pgNumType/>", "")

    # ترتیب sectPrها و rId فوتر هر بخش
    sect_footers = []  # هر عضو: rId یا None
    for sect in re.finditer(r"<w:sectPr[ >].*?</w:sectPr>", doc, re.S):
        m = re.search(r'<w:footerReference w:type="default" r:id="(rId\d+)"', sect.group(0))
        sect_footers.append(m.group(1) if m else None)

    rid_to_target = dict(re.findall(r'Id="(rId\d+)"[^>]*Target="([^"]+)"', rels))

    # نقشه فایل فوتر → فرمت: بخش ۰=پوشش(بدون فوتر)، ۱=رومی، ۲+=عربی
    footer_fmt = {}
    for idx, rid in enumerate(sect_footers):
        if not rid:
            continue
        target = rid_to_target.get(rid, "")
        fname = "word/" + target.lstrip("/") if not target.startswith("word/") else target
        footer_fmt[fname] = "ROMAN" if idx == 1 else "arabic"

    changed = {}
    for fname, fmt in footer_fmt.items():
        try:
            xml = zin.read(fname).decode("utf-8")
        except KeyError:
            continue
        xml2 = re.sub(
            r"(<w:instrText[^>]*>)\s*PAGE\s*(</w:instrText>)",
            r"\1 PAGE \\* " + fmt + r" \\* MERGEFORMAT \2",
            xml,
        )
        if xml2 != xml:
            changed[fname] = xml2

    with zipfile.ZipFile(tmp, "w", zipfile.ZIP_DEFLATED) as zout:
        for item in zin.infolist():
            data = zin.read(item.filename)
            if item.filename == "word/document.xml":
                data = doc.encode("utf-8")
            elif item.filename in changed:
                data = changed[item.filename].encode("utf-8")
            zout.writestr(item, data)
    zin.close()
    shutil.move(tmp, path)
    print("patched:", path, "footers:", list(footer_fmt.keys()))

if __name__ == "__main__":
    patch(sys.argv[1])
