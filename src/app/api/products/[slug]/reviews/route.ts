import { route } from "@/server/http";
import { submitReview } from "@/server/services/reviews";
import { reviewSchema } from "@/lib/schemas";

export const POST = route({ auth: true, body: reviewSchema, limit: [10, 3600] }, ({ params, user, body }) => submitReview(params.slug, user.id, body));
