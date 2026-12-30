import { db } from "@/server/db";
import { route } from "@/server/http";
import { audit } from "@/server/services/audit";
import { couponSchema } from "@/lib/schemas";

export const POST = route({ permission: "promotions.manage", body: couponSchema }, async ({ body, user }) => {
  const row = await db.coupon.create({ data: body });
  await audit(user.id, "coupon.create", "Coupon", row.id);
});
