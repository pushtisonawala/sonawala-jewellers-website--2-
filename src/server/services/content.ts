import { db } from "../db";
import { blockByKey, CONTENT_BLOCKS } from "@/lib/content";

export async function getContent(key: string): Promise<Record<string, string>> {
  const row = await db.contentBlock.findUnique({ where: { key } });
  return { ...blockByKey(key)?.defaults, ...(row?.fields as Record<string, string> | undefined) };
}
export async function saveContent(key: string, fields: Record<string, string>) {
  const block = blockByKey(key)!;
  const clean = Object.fromEntries(block.fields.map((f) => [f.name, fields[f.name] ?? block.defaults[f.name]]));
  await db.contentBlock.upsert({ where: { key }, create: { key, fields: clean, aiKnowledge: block.aiKnowledge }, update: { fields: clean } });
}
/** The only brand text the AI stylist may rely on. */
export async function brandKnowledge() {
  const rows = await db.contentBlock.findMany({ where: { aiKnowledge: true } });
  return rows.flatMap((r) => {
    const block = blockByKey(r.key);
    if (!block) return [];
    // jsonb does not keep key order, so the block's own field order is used.
    const text = block.fields.filter((f) => f.name !== "title").map((f) => (r.fields as Record<string, string>)[f.name] ?? "").join("\n");
    return [{ key: r.key, title: block.title, text }];
  });
}
