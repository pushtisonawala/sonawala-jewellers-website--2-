import { route } from "@/server/http";
import { audit } from "@/server/services/audit";
import { setRatesByHand } from "@/server/services/rates";
import { ratesSchema } from "@/lib/schemas";

export const PUT = route({ permission: "rates.manage", body: ratesSchema }, async ({ body, user }) => {
  const { row, learned } = await setRatesByHand(body, user.name);
  await audit(user.id, "rates.set", "BullionRate", row.id, { ...body, learned });
  return { learned };
});
