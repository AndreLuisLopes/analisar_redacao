import { promises as fs } from "fs";
import path from "path";
import type { PromptSettings } from "./types";

const filePath = path.join(process.cwd(), "data", "settings.json");

export async function getSettings(): Promise<PromptSettings> {
  const raw = await fs.readFile(filePath, "utf8");
  return JSON.parse(raw) as PromptSettings;
}

export async function saveSettings(prompt: string): Promise<PromptSettings> {
  const settings = { prompt, updatedAt: new Date().toISOString() };
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, JSON.stringify(settings, null, 2), "utf8");
  return settings;
}
