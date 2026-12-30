import { db } from "@/server/db";
import { route } from "@/server/http";
import { deliverSoon, queueStoreEmail } from "@/server/services/notifications";
import { contactSchema } from "@/lib/schemas";

export const POST = route({ body: contactSchema, limit: [6, 3600] }, async ({ body }) => {
  await db.contactMessage.create({ data: body });
  await queueStoreEmail(`Enquiry from ${body.name}`, `${body.message}\n\n${body.name}\n${body.email}${body.phone ? `\n${body.phone}` : ""}`);
  void deliverSoon();
});
