import { z } from "zod";
import { db } from "../db";

const schemas = {
  commerce: z.object({
    codEnabled: z.boolean().default(false),
    codMaxPaise: z.number().int().min(0).default(2_000_000),
  }),
  bullion: z.object({
    auto: z.boolean().default(true),
    // Duty and trade premium over the world price. The defaults match Varanasi's published rate on 30 December 2026.
    goldPercent: z.number().min(-10).max(60).default(17.4),
    silverPercent: z.number().min(-10).max(60).default(17.4),
  }),
  ai: z.object({
    enabled: z.boolean().default(true),
    dailyTokenBudget: z.number().int().min(0).default(2_000_000),
    extraGuidance: z.string().max(2000).default(""),
  }),
};
type Key = keyof typeof schemas;
export const settingSchemas = schemas;

export async function getSetting<K extends Key>(key: K): Promise<z.infer<(typeof schemas)[K]>> {
  const row = await db.setting.findUnique({ where: { key } });
  const parsed = schemas[key].safeParse(row?.value ?? {});
  return (parsed.success ? parsed.data : schemas[key].parse({})) as z.infer<(typeof schemas)[K]>;
}
export async function saveSetting<K extends Key>(key: K, value: z.infer<(typeof schemas)[K]>) {
  await db.setting.upsert({ where: { key }, create: { key, value }, update: { value } });
}
