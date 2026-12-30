import { z } from "zod";
import { cartOwner } from "@/server/auth";
import { route } from "@/server/http";
import { setQuantity } from "@/server/services/cart";

export const PATCH = route({ body: z.object({ quantity: z.number().int().min(0).max(5) }) }, async ({ params, body }) => setQuantity(await cartOwner(), params.id, body.quantity));
export const DELETE = route({}, async ({ params }) => setQuantity(await cartOwner(), params.id, 0));
