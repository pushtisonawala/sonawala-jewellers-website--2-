import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { ProductStatus } from "@prisma/client";
import { AdminPage, mono, Panel, Pill, small, Table } from "@/components/admin/parts";
import { Icon } from "@/components/icon";
import { btn, cx } from "@/components/ui";
import { can, getUser } from "@/server/auth";
import { db } from "@/server/db";
import { currentRates } from "@/server/services/rates";
import { grams, inr, METAL_SHORT } from "@/lib/format";
import { priceOf } from "@/lib/pricing";

const TABS = [["", "All"], ["PUBLISHED", "Published"], ["DRAFT", "Drafts"], ["ARCHIVED", "Archived"]] as const;

export default async function Products({ searchParams }: { searchParams: Promise<{ status?: string; q?: string }> }) {
  if (!can(await getUser(), "catalogue.manage")) redirect("/admin");
  const s = await searchParams;
  const status = TABS.find((t) => t[0] && t[0] === s.status)?.[0] as ProductStatus | undefined;
  const q = typeof s.q === "string" ? s.q.slice(0, 80) : "";
  const [rows, rates] = await Promise.all([
    db.product.findMany({ where: { status, ...(q && { OR: [{ name: { contains: q, mode: "insensitive" } }, { sku: { contains: q, mode: "insensitive" } }] }) }, orderBy: { featuredRank: "asc" }, include: { category: true, images: { take: 1, orderBy: { sortOrder: "asc" } }, variants: { where: { isActive: true }, orderBy: { sortOrder: "asc" } } } }), currentRates(),
  ]);
  return (
    <AdminPage title="Jewellery Catalogue" text="Create, price, stock and publish pieces" action={<Link href="/admin/products/new" className={cx(btn.accent, "gap-1 px-6 py-2 text-label-md")}><Icon name="add" /> Add New Piece</Link>}>
      <Panel>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1">{TABS.map(([v, l]) => <Link key={v} href={v ? `/admin/products?status=${v}` : "/admin/products"} className={cx("rounded-full border", small, (status ?? "") === v ? "border-primary bg-primary text-white" : "border-line bg-low")}>{l}</Link>)}</div>
          <form className="flex gap-1"><input name="q" defaultValue={q} aria-label="Search by name or SKU" placeholder="Name or SKU" className="rounded-full border border-line bg-low px-4 py-1 text-body-md focus:border-primary focus:ring-0" /><button className={cx(btn.outline, small)}>Search</button></form>
        </div>
        <Table head={["", "Piece", "Category", "Purity & Wt", "Live Price", "Stock", "Status"]} empty="No pieces match.">{rows.map((p) => {
          const stock = p.variants.reduce((n, v) => n + v.stock, 0), low = p.variants.some((v) => v.stock <= v.lowStock), v = p.variants[0];
          return <tr key={p.id}><td className="w-14">{p.images[0] ? <Image src={p.images[0].url} alt="" width={44} height={44} className="h-11 w-11 rounded-md object-cover" /> : <span className="block h-11 w-11 rounded-md bg-low" />}</td><td><Link href={`/admin/products/${p.id}`} className="text-title-md hover:text-primary">{p.name}</Link><span className="block font-mono text-mono-sm text-muted">{p.sku}</span></td><td>{p.category.name}</td><td className={mono}>{METAL_SHORT[p.metal]} • {v && grams(v.weightMg)}</td><td className={mono}>{v && inr(priceOf(p, v.weightMg, rates).price)}</td><td><Pill tone={!stock ? "red" : low ? "amber" : "teal"}>{!stock ? "Sold Out" : `${low ? "Low" : "In Stock"} (${stock})`}</Pill></td><td><Pill tone={p.status === "PUBLISHED" ? "green" : "amber"}>{p.status[0] + p.status.slice(1).toLowerCase()}</Pill></td></tr>;
        })}</Table>
      </Panel>
    </AdminPage>
  );
}
