import { z } from "zod";
import { route } from "@/server/http";
import { listProducts } from "@/server/services/catalogue";
import { PRICE_BANDS } from "@/lib/brand";
import { hasIntent, parseShoppingQuery } from "@/lib/query-parser";

const query = z.object({
  q: z.string().max(200).optional(), craft: z.string().max(80).optional(), category: z.string().max(80).optional(), collection: z.string().max(80).optional(), occasion: z.string().max(40).optional(),
  gemstone: z.string().max(60).optional(), price: z.enum(["all", "under5k", "5kto30k", "above30k"]).optional(), sort: z.enum(["featured", "low", "high", "new"]).optional(),
});

export const GET = route({ limit: [240, 60] }, async ({ query: params }) => {
  const f = query.parse(Object.fromEntries(params));
  const band = PRICE_BANDS.find((b) => b.value === f.price);
  const intent = f.q ? parseShoppingQuery(f.q) : undefined;
  const products = await listProducts({ ...f, min: band?.min, max: band?.max, intent: intent && hasIntent(intent) ? intent : undefined });
  return { products, understood: intent ?? null };
});
