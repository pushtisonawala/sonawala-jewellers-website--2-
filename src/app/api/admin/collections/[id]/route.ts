import { db } from "@/server/db";
import { route } from "@/server/http";
import { audit } from "@/server/services/audit";
import { collectionSchema } from "@/lib/schemas";

export const PUT = route({ permission: "catalogue.manage", body: collectionSchema }, async ({ params, body, user }) => {
  await db.collection.update({ where: { id: params.id }, data: body });
  await audit(user.id, "collection.update", "Collection", params.id);
});
export const DELETE = route({ permission: "catalogue.manage" }, async ({ params, user }) => {
  await db.collection.delete({ where: { id: params.id } });
  await audit(user.id, "collection.delete", "Collection", params.id);
});
