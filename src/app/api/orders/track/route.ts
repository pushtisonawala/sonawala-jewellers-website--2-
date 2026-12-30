import { z } from "zod";
import { route } from "@/server/http";
import { findOrderByContact } from "@/server/services/orders";

export const POST = route({ body: z.object({ number: z.string().trim().min(3, "Enter your order number.").max(30), contact: z.string().trim().min(5, "Enter the email or mobile used on the order.").max(200) }), limit: [15, 600] }, ({ body }) =>
  findOrderByContact(body.number, body.contact),
);
