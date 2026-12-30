import { z } from "zod";
import { notFound } from "@/server/errors";
import { route } from "@/server/http";
import { audit } from "@/server/services/audit";
import { saveContent } from "@/server/services/content";
import { blockByKey } from "@/lib/content";

export const PUT = route({ permission: "content.manage", body: z.record(z.string(), z.string().trim().min(1, "Every field needs some text.").max(5000)) }, async ({ params, body, user }) => {
  if (!blockByKey(params.key)) throw notFound("That content");
  await saveContent(params.key, body);
  await audit(user.id, "content.update", "ContentBlock", params.key);
});
