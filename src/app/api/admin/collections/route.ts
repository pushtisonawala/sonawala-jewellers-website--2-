import { db } from "@/server/db";
import { route } from "@/server/http";
import { audit } from "@/server/services/audit";
import { collectionSchema } from "@/lib/schemas";

export const POST = route({ permission: "catalogue.manage", body: collectionSchema }, async ({ body, user }) => {
  const row = await db.collection.create({ data: body });
  await audit(user.id, "collection.create", "Collection", row.id);
});
