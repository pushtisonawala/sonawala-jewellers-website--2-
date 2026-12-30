import { redirect } from "next/navigation";
import { ActionButton } from "@/components/api-form";
import { AdminPage, Panel, small } from "@/components/admin/parts";
import { CategoryForm, CollectionForm } from "@/components/admin/simple-forms";
import { btn, cx } from "@/components/ui";
import { can, getUser } from "@/server/auth";
import { db } from "@/server/db";

export default async function CollectionsAdmin() {
  if (!can(await getUser(), "catalogue.manage")) redirect("/admin");
  const count = { _count: { select: { products: true } } };
  const [cols, cats] = await Promise.all([db.collection.findMany({ orderBy: { sortOrder: "asc" }, include: count }), db.category.findMany({ orderBy: { sortOrder: "asc" }, include: count })]);
  const box = "rounded-md border border-line bg-low p-3", sum = "cursor-pointer text-title-md";
  return (
    <AdminPage title="Collections" text="Collections power the navigation and craft filters. Choose a piece's collections on its own page.">
      <Panel title="Collections">
        {cols.map((c) => <details key={c.id} className={box}><summary className={sum}>{c.name} <span className="text-label-sm text-muted">{c._count.products} pieces{!c.isActive && " • hidden"}{c.kind === "CRAFT" && " • craft filter"}</span></summary><div className="mt-3 flex flex-col gap-2"><CollectionForm row={c} />{c.kind === "CURATED" && <ActionButton url={`/api/admin/collections/${c.id}`} method="DELETE" confirm={`Delete ${c.name}? The pieces stay in the catalogue.`} className={cx(btn.danger, small)}>Delete</ActionButton>}</div></details>)}
        <details className={box}><summary className={sum}>Add a collection</summary><div className="mt-3"><CollectionForm /></div></details>
      </Panel>
      <Panel title="Categories">
        {cats.map((c) => <details key={c.id} className={box}><summary className={sum}>{c.name} <span className="text-label-sm text-muted">{c._count.products} pieces</span></summary><div className="mt-3 flex flex-col gap-2"><CategoryForm row={c} />{!c._count.products && <ActionButton url={`/api/admin/categories/${c.id}`} method="DELETE" confirm={`Delete ${c.name}?`} className={cx(btn.danger, small)}>Delete</ActionButton>}</div></details>)}
        <details className={box}><summary className={sum}>Add a category</summary><div className="mt-3"><CategoryForm /></div></details>
      </Panel>
    </AdminPage>
  );
}
