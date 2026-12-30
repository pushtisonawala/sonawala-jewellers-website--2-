import { db } from "@/server/db";
import { route } from "@/server/http";
import { audit } from "@/server/services/audit";
import { couponSchema } from "@/lib/schemas";

export const PUT = route({ permission: "promotions.manage", body: couponSchema }, async ({ params, body, user }) => {
  await db.coupon.update({ where: { id: params.id }, data: body });
  await audit(user.id, "coupon.update", "Coupon", params.id);
});
export const DELETE = route({ permission: "promotions.manage" }, async ({ params, user }) => {
  await db.coupon.delete({ where: { id: params.id } });
  await audit(user.id, "coupon.delete", "Coupon", params.id);
});
