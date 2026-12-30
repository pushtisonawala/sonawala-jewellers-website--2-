import { route } from "@/server/http";
import { saveProduct } from "@/server/services/products";
import { productSchema } from "@/lib/schemas";

export const POST = route({ permission: "catalogue.manage", body: productSchema }, async ({ body, user }) => ({ id: (await saveProduct(null, body, user.id)).id }));
