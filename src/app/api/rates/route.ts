import { route } from "@/server/http";
import { currentRates } from "@/server/services/rates";

export const GET = route({ limit: [120, 60] }, async () => {
  const { gold24k, gold22k, gold18k, silver925, createdAt } = await currentRates();
  return { gold24k, gold22k, gold18k, silver925, updatedAt: createdAt, checkedAt: new Date() };
});
