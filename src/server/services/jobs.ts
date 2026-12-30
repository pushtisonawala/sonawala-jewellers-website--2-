import { db } from "../db";
import { log } from "../log";
import { purgeOldConversations } from "./ai";
import { deliverQueued } from "./notifications";
import { releaseExpiredOrders } from "./orders";
import { refreshIfStale } from "./rates";
import { refreshShipments } from "./shipping";

export const JOBS: Record<string, () => Promise<unknown>> = {
  /** Every 5 minutes. */
  frequent: async () => ({ rates: await refreshIfStale(), ordersReleased: await releaseExpiredOrders(), emailsSent: await deliverQueued(100) }),
  /** Every 30 to 60 minutes. */
  hourly: async () => ({ rates: await refreshIfStale(), shipments: await refreshShipments() }),
  /** Once a day. */
  daily: async () => ({
    conversations: (await purgeOldConversations()).count,
    sessions: (await db.session.deleteMany({ where: { expiresAt: { lt: new Date() } } })).count,
    guestCarts: (await db.cart.deleteMany({ where: { userId: null, updatedAt: { lt: new Date(Date.now() - 60 * 86_400_000) } } })).count,
    limits: (await db.rateLimit.deleteMany({ where: { windowStart: { lt: new Date(Date.now() - 86_400_000) } } })).count,
    resetLinks: (await db.passwordResetToken.deleteMany({ where: { expiresAt: { lt: new Date() } } })).count,
  }),
};

/** Runs the jobs inside the web server, for a host with one always-on instance. Each job is safe to run twice. */
export function startInProcessJobs() {
  const run = (name: string) => JOBS[name]().catch((error) => log.error("job.failed", { job: name, error }));
  const every = (name: string, minutes: number) =>
    setInterval(() => run(name), minutes * 60_000).unref();
  every("frequent", 5);
  every("hourly", 60);
  every("daily", 1440);
  void refreshIfStale();
  // A host that sleeps between visits may never reach the longer intervals, so clean up on waking too.
  setTimeout(() => void run("frequent").then(() => run("daily")), 20_000).unref();
  log.info("jobs.started");
}
