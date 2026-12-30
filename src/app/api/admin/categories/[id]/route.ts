import { db } from "@/server/db";
import { route } from "@/server/http";
import { audit } from "@/server/services/audit";
import { categorySchema } from "@/lib/schemas";

export const PUT = route({ permission: "catalogue.manage", body: categorySchema }, async ({ params, body, user }) => {
  await db.category.update({ where: { id: params.id }, data: body });
  await audit(user.id, "category.update", "Category", params.id);
});
export const DELETE = route({ permission: "catalogue.manage" }, async ({ params, user }) => {
  await db.category.delete({ where: { id: params.id } });
  await audit(user.id, "category.delete", "Category", params.id);
});
