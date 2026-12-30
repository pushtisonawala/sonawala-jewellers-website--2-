import { db } from "@/server/db";
import { route } from "@/server/http";
import { audit } from "@/server/services/audit";
import { categorySchema } from "@/lib/schemas";

export const POST = route({ permission: "catalogue.manage", body: categorySchema }, async ({ body, user }) => {
  const row = await db.category.create({ data: body });
  await audit(user.id, "category.create", "Category", row.id);
});
