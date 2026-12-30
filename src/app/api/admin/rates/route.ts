import { route } from "@/server/http";
import { audit } from "@/server/services/audit";
import { setRates } from "@/server/services/rates";
import { ratesSchema } from "@/lib/schemas";

export const PUT = route({ permission: "rates.manage", body: ratesSchema }, async ({ body, user }) => {
  const r = await setRates(body, `set by ${user.name}`);
  await audit(user.id, "rates.set", "BullionRate", r.id, body);
});
