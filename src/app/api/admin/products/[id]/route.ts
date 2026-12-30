import { route } from "@/server/http";
import { deleteProduct, saveProduct, setProductStatus } from "@/server/services/products";
import { productSchema, statusSchema } from "@/lib/schemas";

export const PUT = route({ permission: "catalogue.manage", body: productSchema }, async ({ params, body, user }) => ({ id: (await saveProduct(params.id, body, user.id)).id }));
export const PATCH = route({ permission: "catalogue.manage", body: statusSchema }, ({ params, body, user }) => setProductStatus(params.id, body.status, user.id));
export const DELETE = route({ permission: "catalogue.manage" }, ({ params, user }) => deleteProduct(params.id, user.id));
