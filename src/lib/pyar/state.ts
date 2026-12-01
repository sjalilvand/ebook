// مدیریت وضعیت داده سامانه — بارگذاری واقعی یا داده نمونه
import { promises as fs } from "node:fs";
import path from "node:path";
import type { PyarState } from "./aggregate";

// در حالت standalone (اجرای .next/standalone/server.js) مسیر جاری به پوشه
// .next/standalone تغییر می‌کند. برای اینکه داده‌های واقعی بین اجراها و
// بین buildهای بعدی از بین نروند، پوشه داده به ریشه پروژه اشاره می‌کند.
// در صورت نیاز می‌توان مسیر دلخواه با متغیر محیطی PYAR_DATA_DIR تعیین کرد.
function resolveDataDir(): string {
  if (process.env.PYAR_DATA_DIR && process.env.PYAR_DATA_DIR.trim()) {
    return process.env.PYAR_DATA_DIR.trim();
  }
  const cwd = process.cwd();
  if (path.basename(cwd) === "standalone" && path.basename(path.dirname(cwd)) === ".next") {
    return path.join(cwd, "..", "..", "data");
  }
  return path.join(cwd, "data");
}

const DATA_DIR = resolveDataDir();
const STATE_FILE = path.join(DATA_DIR, "state.json");
const DEMO_FILE = path.join(DATA_DIR, "demo-state.json");

export async function readStateFile(): Promise<PyarState | null> {
  try {
    const raw = await fs.readFile(STATE_FILE, "utf-8");
    return JSON.parse(raw) as PyarState;
  } catch {
    return null;
  }
}

export async function writeState(state: PyarState): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(STATE_FILE, JSON.stringify(state), "utf-8");
}

export async function resetState(): Promise<void> {
  try { await fs.unlink(STATE_FILE); } catch { /* نداشته بودن فایل مشکلی نیست */ }
}

export async function readDemoState(): Promise<PyarState | null> {
  try {
    const raw = await fs.readFile(DEMO_FILE, "utf-8");
    return JSON.parse(raw) as PyarState;
  } catch {
    return null;
  }
}

export async function getActiveState(): Promise<PyarState | null> {
  const real = await readStateFile();
  if (real) return real;
  return readDemoState();
}
