import { redirect } from "next/navigation";
import { AdminPage, mono, Panel, Pill, statusTone, Table } from "@/components/admin/parts";
import { can, getUser } from "@/server/auth";
import { db } from "@/server/db";
import { fmtDateTime } from "@/lib/format";

export default async function Activity() {
  if (!can(await getUser(), "team.manage")) redirect("/admin");
  const [logs, mail] = await Promise.all([db.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 100, include: { user: { select: { name: true } } } }), db.notification.findMany({ orderBy: { createdAt: "desc" }, take: 30 })]);
  const says = { QUEUED: "Waiting", SENT: "Sent", LOGGED: "Recorded, not sent", FAILED: "Failed" };
  return (
    <AdminPage title="Activity Log" text="Staff changes and customer emails">
      <Panel title="Staff Changes"><Table head={["When", "Who", "Action", "Details"]} empty="No changes yet.">{logs.map((l) => <tr key={l.id}><td className={mono}>{fmtDateTime(l.createdAt)}</td><td>{l.user?.name ?? "Removed user"}</td><td className={mono}>{l.action}</td><td className="max-w-md truncate font-mono text-mono-sm text-muted">{l.details ? JSON.stringify(l.details) : ""}</td></tr>)}</Table></Panel>
      <Panel title="Emails"><Table head={["When", "To", "Subject", "Status"]} empty="No emails yet.">{mail.map((m) => <tr key={m.id}><td className={mono}>{fmtDateTime(m.createdAt)}</td><td>{m.recipient}</td><td>{m.subject}</td><td><Pill tone={m.status === "SENT" ? "green" : statusTone(m.status)}>{says[m.status]}</Pill></td></tr>)}</Table></Panel>
    </AdminPage>
  );
}
