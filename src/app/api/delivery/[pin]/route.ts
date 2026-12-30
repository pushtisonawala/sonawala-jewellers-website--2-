import { route } from "@/server/http";
import { deliveryEstimate } from "@/server/services/shipping";
import { pincode } from "@/lib/schemas";

export const GET = route({ limit: [120, 60] }, ({ params }) => deliveryEstimate(pincode.parse(params.pin)));
