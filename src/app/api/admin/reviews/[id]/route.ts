import { z } from "zod";
import { route } from "@/server/http";
import { moderateReview } from "@/server/services/reviews";

export const PATCH = route({ permission: "content.manage", body: z.object({ status: z.enum(["APPROVED", "REJECTED"]) }) }, ({ params, body, user }) => moderateReview(params.id, body.status, user.id));
