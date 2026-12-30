import { cartOwner } from "@/server/auth";
import { route } from "@/server/http";
import { findCart, quoteCart } from "@/server/services/cart";

export const GET = route({}, async () => quoteCart(await findCart(await cartOwner())));
