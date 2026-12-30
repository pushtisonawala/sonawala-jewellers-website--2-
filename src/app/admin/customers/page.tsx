import { redirect } from "next/navigation";
import { ActionButton } from "@/components/api-form";
import { AdminPage, mono, Panel, small, Table } from "@/components/admin/parts";
import { RoleForm } from "@/components/admin/simple-forms";
import { btn, cx } from "@/components/ui";
import { can, getUser } from "@/server/auth";
import { db } from "@/server/db";
import { fmtDate, inr } from "@/lib/format";

export default async function Customers({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const user = await getUser();
  if (!can(user, "customers.view")) redirect("/admin");
  const q = String((await searchParams).q ?? "").trim().slice(0, 80);
  const like = { contains: q, mode: "insensitive" as const };
  const [rows, roles] = await Promise.all([
    db.user.findMany({ where: q ? { OR: [{ name: like }, { email: like }, { phone: like }] } : {}, orderBy: { createdAt: "desc" }, take: 100, include: { role: true, orders: { where: { paidAt: { not: null } }, select: { total: true } } } }),
    db.role.findMany(),
  ]);
  const team = can(user, "team.manage");
  return (
    <AdminPage title="Customers & Team" text="The 100 newest accounts. Search to find others.">
      <Panel>
        <form className="flex gap-1"><input name="q" defaultValue={q} aria-label="Search people" placeholder="Name, email or mobile" className="w-72 rounded-full border border-line bg-low px-4 py-1 text-body-md focus:border-primary focus:ring-0" /><button className={cx(btn.outline, small)}>Search</button></form>
        <Table head={["Name", "Contact", "Joined", "Paid orders", "Spent", "Role", ""]} empty="No one matches.">{rows.map((u) => <tr key={u.id}><td className="text-title-md">{u.name}{!u.isActive && <span className="ml-2 text-label-sm text-danger">Blocked</span>}</td><td>{u.email}<span className="block font-mono text-mono-sm text-muted">{u.phone}</span></td><td className={mono}>{fmtDate(u.createdAt)}</td><td className={mono}>{u.orders.length}</td><td className={mono}>{inr(u.orders.reduce((n, o) => n + o.total, 0))}</td><td>{team && u.id !== user!.id ? <RoleForm id={u.id} role={u.role.key} roles={roles} /> : u.role.name}</td><td>{team && u.id !== user!.id && <ActionButton url={`/api/admin/users/${u.id}`} method="PATCH" body={{ isActive: !u.isActive }} confirm={u.isActive ? `Block ${u.name} from signing in?` : `Allow ${u.name} to sign in again?`} className={cx(btn.quiet, small)}>{u.isActive ? "Block" : "Unblock"}</ActionButton>}</td></tr>)}</Table>
      </Panel>
    </AdminPage>
  );
}
