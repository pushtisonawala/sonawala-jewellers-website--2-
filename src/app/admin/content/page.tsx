import { redirect } from "next/navigation";
import { ActionButton } from "@/components/api-form";
import { AdminPage, Panel, small } from "@/components/admin/parts";
import { ContentForm } from "@/components/admin/simple-forms";
import { btn, cx } from "@/components/ui";
import { can, getUser } from "@/server/auth";
import { db } from "@/server/db";
import { getContent } from "@/server/services/content";
import { CONTENT_BLOCKS } from "@/lib/content";

export default async function ContentAdmin() {
  if (!can(await getUser(), "content.manage")) redirect("/admin");
  const [values, reviews] = await Promise.all([Promise.all(CONTENT_BLOCKS.map((b) => getContent(b.key))), db.review.findMany({ where: { status: "PENDING" }, orderBy: { createdAt: "asc" }, include: { product: { select: { name: true } }, user: { select: { name: true } } } })]);
  return (
    <AdminPage title="Content & Reviews" text="Homepage banner, promises, heritage and policy pages">
      <Panel title="Pages and Banners"><p className="text-body-md text-muted">The AI stylist answers brand, care and policy questions only from the blocks marked below, so keep them accurate.</p>{CONTENT_BLOCKS.map((b, i) => <details key={b.key} className="rounded-md border border-line bg-low p-3"><summary className="cursor-pointer text-title-md">{b.title} {b.aiKnowledge && <span className="text-label-sm text-gold">Used by the stylist</span>}</summary><div className="mt-3"><ContentForm blockKey={b.key} values={values[i]} /></div></details>)}</Panel>
      <Panel title="Reviews Waiting">{reviews.length ? reviews.map((r) => <article key={r.id} className="flex items-start justify-between gap-3 rounded-md border border-line bg-low p-3"><div><p className="text-title-md">{r.product.name} • {r.rating}/5</p><p className="text-body-md">{r.body}</p><p className="text-label-sm text-muted">{r.user.name}{r.isVerified && " • verified purchase"}</p></div><div className="flex shrink-0 gap-1"><ActionButton url={`/api/admin/reviews/${r.id}`} method="PATCH" body={{ status: "APPROVED" }} className={cx(btn.primary, small)}>Approve</ActionButton><ActionButton url={`/api/admin/reviews/${r.id}`} method="PATCH" body={{ status: "REJECTED" }} className={cx(btn.quiet, small)}>Reject</ActionButton></div></article>) : <p className="text-body-md text-muted">No reviews are waiting.</p>}</Panel>
    </AdminPage>
  );
}
