import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ActionButton } from "@/components/api-form";
import { AdminPage, Panel, Table, mono } from "@/components/admin/parts";
import { PhotoManager, ProductForm } from "@/components/admin/product-form";
import { btn, cx } from "@/components/ui";
import { can, getUser } from "@/server/auth";
import { db } from "@/server/db";
import { currentRates } from "@/server/services/rates";
import { fmtDateTime } from "@/lib/format";

export default async function EditProduct({ params }: { params: Promise<{ id: string }> }) {
  if (!can(await getUser(), "catalogue.manage")) redirect("/admin");
  const { id } = await params;
  const isNew = id === "new";
  const [p, categories, collections, rates] = await Promise.all([
    isNew ? null : db.product.findUnique({ where: { id }, include: { collections: { select: { id: true } }, gemstones: true, attributes: { orderBy: { sortOrder: "asc" } }, images: { orderBy: { sortOrder: "asc" } }, variants: { where: { isActive: true }, orderBy: { sortOrder: "asc" }, include: { movements: { orderBy: { createdAt: "desc" }, take: 8 } } } } }),
    db.category.findMany({ orderBy: { sortOrder: "asc" } }), db.collection.findMany({ orderBy: { sortOrder: "asc" } }), currentRates(),
  ]);
  if (!isNew && !p) notFound();
  const url = `/api/admin/products/${id}`, b = "px-4 py-2 text-label-md";
  const moves = p?.variants.flatMap((v) => v.movements.map((m) => ({ ...m, label: v.label }))).sort((a, z) => z.createdAt.getTime() - a.createdAt.getTime()).slice(0, 12) ?? [];
  return (
    <AdminPage title={p?.name ?? "Add New Piece"} text={p ? `${p.sku} • ${p.status.toLowerCase()}` : "Saved as a draft. Add photos next, then publish."}
      action={p && <div className="flex flex-wrap gap-2">
        {p.status === "PUBLISHED" && <Link href={`/products/${p.slug}`} className={cx(btn.quiet, b)}>View</Link>}
        {p.status !== "PUBLISHED" && <ActionButton url={url} method="PATCH" body={{ status: "PUBLISHED" }} className={cx(btn.primary, b)}>Publish</ActionButton>}
        {p.status === "PUBLISHED" && <ActionButton url={url} method="PATCH" body={{ status: "DRAFT" }} className={cx(btn.outline, b)}>Unpublish</ActionButton>}
        {p.status !== "ARCHIVED" && <ActionButton url={url} method="PATCH" body={{ status: "ARCHIVED" }} confirm="Archive this piece? It leaves the storefront but stays in past orders." className={cx(btn.quiet, b)}>Archive</ActionButton>}
        <ActionButton url={url} method="DELETE" redirect="/admin/products" confirm={`Delete ${p.name} permanently? This cannot be undone.`} className={cx(btn.danger, b)}>Delete</ActionButton>
      </div>}>
      <div className="grid items-start gap-4 lg:grid-cols-12 lg:gap-6">
        <div className="lg:col-span-8"><ProductForm key={p?.updatedAt.toISOString() ?? "new"} product={p} categories={categories} collections={collections} rates={rates} /></div>
        <div className="flex flex-col gap-4 lg:col-span-4">
          <Panel title="Photos">{p ? <PhotoManager productId={p.id} images={p.images} /> : <p className="text-body-md text-muted">Save the piece first, then add photos here.</p>}</Panel>
          {p && <Panel title="Stock History"><Table head={["When", "Size", "Change", "Why"]} empty="No stock movements yet.">{moves.map((m) => <tr key={m.id}><td className={mono}>{fmtDateTime(m.createdAt)}</td><td>{m.label}</td><td className={mono}>{m.delta > 0 ? "+" : ""}{m.delta}</td><td className="text-label-md">{m.reason.toLowerCase()}{m.reference?.startsWith("SSJ-") ? ` ${m.reference}` : ""}</td></tr>)}</Table></Panel>}
        </div>
      </div>
    </AdminPage>
  );
}
