import { z } from "zod";
import { ensureCartOwner } from "@/server/auth";
import { route } from "@/server/http";
import { addItem } from "@/server/services/cart";

export const POST = route({ body: z.object({ variantId: z.string().min(1).max(40), quantity: z.number().int().min(1).max(5).default(1) }), limit: [120, 60] }, async ({ body }) => ({
  count: await addItem(await ensureCartOwner(), body.variantId, body.quantity),
}));
