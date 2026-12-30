import { z } from "zod";
import { cartOwner } from "@/server/auth";
import { route } from "@/server/http";
import { applyCoupon } from "@/server/services/cart";

export const POST = route({ body: z.object({ code: z.string().trim().min(1, "Enter a code.").max(30) }), limit: [30, 600] }, async ({ body }) => applyCoupon(await cartOwner(), body.code));
export const DELETE = route({}, async () => applyCoupon(await cartOwner(), null));
