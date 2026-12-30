import { route } from "@/server/http";
import { verifyCheckoutPayment } from "@/server/services/orders";
import { verifySchema } from "@/lib/schemas";

export const POST = route({ body: verifySchema, limit: [60, 600] }, ({ body }) => verifyCheckoutPayment(body));
