import { z } from "zod";
import { requirePermission } from "@/server/auth";
import { notFound } from "@/server/errors";
import { route } from "@/server/http";
import type { Permission } from "@/lib/permissions";
import { audit } from "@/server/services/audit";
import { saveSetting, settingSchemas } from "@/server/services/settings";

export const PUT = route({ auth: true, body: z.record(z.string(), z.unknown()) }, async ({ params, body }) => {
  if (params.key !== "ai" && params.key !== "commerce" && params.key !== "bullion") throw notFound("That setting");
  const user = await requirePermission({ ai: "ai.manage", commerce: "promotions.manage", bullion: "rates.manage" }[params.key] as Permission);
  const value = settingSchemas[params.key].parse(body);
  await saveSetting(params.key, value as never);
  await audit(user.id, "setting.update", "Setting", params.key, value);
});
