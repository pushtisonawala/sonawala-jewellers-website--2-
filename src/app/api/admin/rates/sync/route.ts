import { route } from "@/server/http";
import { audit } from "@/server/services/audit";
import { syncRates } from "@/server/services/rates";

export const POST = route({ permission: "rates.manage", limit: [10, 600] }, async ({ user }) => {
  const r = await syncRates();
  await audit(user.id, "rates.sync", "BullionRate", r.id);
});
