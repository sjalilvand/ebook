// مدیریت وضعیت داده سامانه — بارگذاری واقعی یا داده نمونه
import { promises as fs } from "node:fs";
import path from "node:path";
import type { PyarState } from "./aggregate";

const DATA_DIR = path.join(process.cwd(), "data");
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
