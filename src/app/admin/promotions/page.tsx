import { redirect } from "next/navigation";
import { ActionButton } from "@/components/api-form";
import { AdminPage, Panel, small } from "@/components/admin/parts";
import { CommerceForm, CouponForm } from "@/components/admin/simple-forms";
import { btn, cx } from "@/components/ui";
import { can, getUser } from "@/server/auth";
import { db } from "@/server/db";
import { getSetting } from "@/server/services/settings";
import { inr } from "@/lib/format";

export default async function Promotions() {
  if (!can(await getUser(), "promotions.manage")) redirect("/admin");
  const [coupons, commerce, given] = await Promise.all([db.coupon.findMany({ orderBy: { createdAt: "desc" }, include: { _count: { select: { redemptions: true } } } }), getSetting("commerce"), db.couponRedemption.groupBy({ by: ["couponId"], _sum: { amount: true } })]);
  const box = "rounded-md border border-line bg-low p-3";
  return (
    <AdminPage title="Promotions" text="Coupons and payment options">
      <Panel title="Coupons">
        {coupons.map((c) => <details key={c.id} className={box}><summary className="cursor-pointer text-title-md"><span className="font-mono">{c.code}</span> <span className="text-label-sm text-muted">{c.description} • used {c._count.redemptions} times • {inr(given.find((g) => g.couponId === c.id)?._sum.amount ?? 0)} given{!c.isActive && " • off"}</span></summary><div className="mt-3 flex flex-col gap-2"><CouponForm row={c} /><ActionButton url={`/api/admin/coupons/${c.id}`} method="DELETE" confirm={`Delete ${c.code} and its usage record?`} className={cx(btn.danger, small)}>Delete</ActionButton></div></details>)}
        <details className={box}><summary className="cursor-pointer text-title-md">Create a coupon</summary><div className="mt-3"><CouponForm /></div></details>
      </Panel>
      <Panel title="Cash on Delivery" className="max-w-lg"><CommerceForm {...commerce} /></Panel>
    </AdminPage>
  );
}
