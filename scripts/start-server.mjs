// اجرای سرور production به شکل cross-platform (سازگار با ویندوز و لینوکس)
// جایگزین دستور «NODE_ENV=production bun .next/standalone/server.js»
import { spawn } from "node:child_process";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const serverJs = path.join(root, ".next", "standalone", "server.js");

if (!fs.existsSync(serverJs)) {
  console.error("[start] فایل سرور یافت نشد: .next/standalone/server.js");
  console.error("[start] ابتدا یک‌بار دستور npm run build را اجرا کنید.");
  process.exit(1);
}

const port = process.env.PORT || "3000";
const host = process.env.HOST_BIND || "0.0.0.0";

console.log(`[start] running production server on http://localhost:${port}`);
const child = spawn(process.execPath, [serverJs], {
  cwd: root,
  stdio: "inherit",
  env: {
    ...process.env,
    NODE_ENV: "production",
    PORT: String(port),
    HOSTNAME: host,
  },
});

child.on("exit", (code) => process.exit(code ?? 0));
