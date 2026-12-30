import { db } from "@/server/db";
import { cartOwner } from "@/server/auth";
import { route } from "@/server/http";
import { placeOrder } from "@/server/services/orders";
import { checkoutSchema } from "@/lib/schemas";

export const POST = route({ body: checkoutSchema, limit: [20, 600] }, async ({ user, body }) => {
  const placed = await placeOrder(await cartOwner(), user, body);
  if (user && body.saveAddress && body.address) {
    const same = await db.address.findFirst({ where: { userId: user.id, line1: body.address.line1, pincode: body.address.pincode } });
    if (!same) await db.address.create({ data: { ...body.address, fullName: body.name, phone: body.phone, userId: user.id, isDefault: !(await db.address.count({ where: { userId: user.id } })) } });
  }
  return placed;
});
