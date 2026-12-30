import { z } from "zod";
import { requirePermission } from "@/server/auth";
import { notFound } from "@/server/errors";
import { route } from "@/server/http";
import { audit } from "@/server/services/audit";
import { saveSetting, settingSchemas } from "@/server/services/settings";

export const PUT = route({ auth: true, body: z.record(z.string(), z.unknown()) }, async ({ params, body }) => {
  if (params.key !== "ai" && params.key !== "commerce") throw notFound("That setting");
  const user = await requirePermission(params.key === "ai" ? "ai.manage" : "promotions.manage");
  const value = settingSchemas[params.key].parse(body);
  await saveSetting(params.key, value as never);
  await audit(user.id, "setting.update", "Setting", params.key, value);
});
