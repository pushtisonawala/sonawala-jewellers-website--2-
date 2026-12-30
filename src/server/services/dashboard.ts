import { db } from "../db";

const DAY = 86_400_000;
/** Midnight in Varanasi, as a UTC instant. */
function istMidnight(daysAgo = 0) {
  const ymd = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date(Date.now() - daysAgo * DAY));
  return new Date(`${ymd}T00:00:00+05:30`);
}
/** Money received less refunds processed, by the day each happened. */
async function net(from: Date, to: Date) {
  const [paid, back] = await Promise.all([
    db.order.aggregate({ where: { paidAt: { gte: from, lt: to } }, _sum: { total: true }, _count: true }),
    db.refund.aggregate({ where: { status: "PROCESSED", updatedAt: { gte: from, lt: to } }, _sum: { amount: true } }),
  ]);
  return { revenue: (paid._sum.total ?? 0) - (back._sum.amount ?? 0), orders: paid._count };
}
export async function overview() {
  const now = new Date();
  const weekAgoSameTime = new Date(now.getTime() - 7 * DAY);
  const [today, lastWeek, month, visits, held, open, days] = await Promise.all([
    net(istMidnight(), now), net(istMidnight(7), weekAgoSameTime), net(istMidnight(29), now),
    db.appointment.count({ where: { status: "REQUESTED" } }), db.order.count({ where: { status: "ON_HOLD" } }), db.order.count({ where: { status: { in: ["CONFIRMED", "PACKED"] } } }),
    Promise.all(Array.from({ length: 14 }, (_, i) => 13 - i).map(async (d) => ({ day: istMidnight(d), ...(await net(istMidnight(d), d ? istMidnight(d - 1) : now)) }))),
  ]);
  const change = lastWeek.revenue > 0 ? Math.round(((today.revenue - lastWeek.revenue) / lastWeek.revenue) * 100) : null;
  return { today, change, month, visits, held, open, days };
}
