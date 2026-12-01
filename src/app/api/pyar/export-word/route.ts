import { getActiveState } from "@/lib/pyar/state";
import { generateWordFromState } from "@/lib/pyar/word-export";
import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";

export const runtime = "nodejs";
export const maxDuration = 120;

const run = promisify(execFile);

export async function GET() {
  const state = await getActiveState();
  if (!state) {
    return new Response(JSON.stringify({ error: "no-state" }), { status: 503 });
  }
  try {
    const { buffer, demoMode } = await generateWordFromState(state);
    const tmp = path.join(os.tmpdir(), `pyar-report-${Date.now()}.docx`);
    await fs.writeFile(tmp, buffer);

    // پس‌پردازش: فهرست مطالب + فوترها (در صورت در دسترس بودن python)
    const scripts = path.join(process.cwd(), "scripts");
    const tocScript = [
      path.join(scripts, "add_toc_placeholders.py"),
      path.join(process.cwd(), "skills", "docx", "scripts", "add_toc_placeholders.py"),
    ].find((p) => existsSync(p));
    try {
      if (tocScript) {
        await run("python3", [tocScript, tmp, "--auto"], { cwd: path.dirname(tocScript), timeout: 60_000 });
      }
      await run("python3", [path.join(scripts, "patch_docx.py"), tmp], { cwd: scripts, timeout: 60_000 });
    } catch (err) {
      // پس‌پردازش اختیاری است؛ فایل بدون آن نیز قابل استفاده است
      console.error("docx postprocess failed:", err);
    }

    const final = await fs.readFile(tmp);
    await fs.unlink(tmp).catch(() => {});

    const suffix = demoMode ? "-نمونه" : "";
    const filename = encodeURIComponent(`گزارش-عملکرد-فصل-دوم${suffix}.docx`);
    return new Response(new Uint8Array(final), {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "Content-Disposition": `attachment; filename*=UTF-8''${filename}`,
        "Cache-Control": "no-store",
      },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : String(e) }), {
      status: 500,
      headers: { "Content-Type": "application/json; charset=utf-8" },
    });
  }
}
