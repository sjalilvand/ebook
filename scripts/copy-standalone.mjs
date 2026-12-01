// کپی فایل‌های static و public به پوشه standalone
// جایگزین cross-platform دستور «cp -r» (سازگار با ویندوز و لینوکس)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const srcStatic = path.join(root, ".next", "static");
const dstStatic = path.join(root, ".next", "standalone", ".next", "static");
const srcPublic = path.join(root, "public");
const dstPublic = path.join(root, ".next", "standalone", "public");

function copyRecursive(src, dst) {
  if (!fs.existsSync(src)) {
    console.warn(`[copy-standalone] missing source: ${src}`);
    return;
  }
  fs.mkdirSync(dst, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dst, entry.name);
    if (entry.isDirectory()) copyRecursive(s, d);
    else fs.copyFileSync(s, d);
  }
}

copyRecursive(srcStatic, dstStatic);
copyRecursive(srcPublic, dstPublic);
console.log("[copy-standalone] static + public copied into .next/standalone");
